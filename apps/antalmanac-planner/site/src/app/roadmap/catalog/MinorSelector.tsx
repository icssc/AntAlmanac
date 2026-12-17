import { Autocomplete, FilterOptionsState, TextField } from '@mui/material';
import { MinorProgram, SavedMinorProgram } from '@peterportal/types';
import { FC, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { normalizeMajorName } from '../../../helpers/courseRequirements';
import { cachedProgramQuery } from '../../../helpers/programCache';
import { filterOptionsWithAbbreviations, mapAbbreviations } from '../../../helpers/selector';
import { readUserSnapshot, writeUserSnapshot } from '../../../helpers/userSnapshot';
import { useIsLoggedIn } from '../../../hooks/isLoggedIn';
import { useAppDispatch, useAppSelector } from '../../../store/hooks';
import {
    addMinor,
    removeMinor,
    setMinorList,
    MinorRequirements,
    setMinorCatalogYear,
    setMinorFallbackCatalogYear,
    setMinorRequirements,
} from '../../../store/slices/courseRequirementsSlice';
import trpc from '../../../trpc';
import MinorCourseList from './MinorCourseList';

const minorsSnapshotName = 'selected-minors';

interface MinorsSnapshot {
    minors: MinorProgram[];
    saved: SavedMinorProgram[];
}

function updateSelectedMinors(minors: SavedMinorProgram[]) {
    trpc.programs.saveSelectedMinor.mutate({
        minors: minors.map((m) => ({
            minorId: m.id,
            catalogYear: m.catalogYear,
        })),
    });
}

interface MinorOption {
    value: MinorProgram;
    label: string;
}

const MinorSelector: FC = () => {
    const isLoggedIn = useIsLoggedIn();
    const minors = useAppSelector((state) => state.courseRequirements.minorList);
    const selectedMinors = useAppSelector((state) => state.courseRequirements.selectedMinors);
    const userKey = useAppSelector((state) => state.user.user?.email);
    const hasFetchedSelectedMinors = useRef(false);
    const hydratedFromSnapshot = useRef(false);
    // Catalog year of each minor shown from the snapshot, to compare against the server's
    const snapshotMinorYears = useRef(new Map<string, string | null>());

    const [minorsLoading, setMinorsLoading] = useState(false);
    // Saving replaces the whole selection, so editing a snapshot could drop minors added elsewhere
    const [savedSelectionLoaded, setSavedSelectionLoaded] = useState(false);
    const selectionPending = isLoggedIn && !savedSelectionLoaded;

    const dispatch = useAppDispatch();

    // Initial Load Helpers
    const saveInitialMinorList = useCallback(
        (minors: MinorProgram[]) => {
            for (const m of minors) m.name = normalizeMajorName(m);
            minors.sort((a, b) => a.name.localeCompare(b.name));
            setMinorsLoading(false);
            dispatch(setMinorList(minors));
        },
        [dispatch]
    );

    // Initial Load, fetch minors
    useEffect(() => {
        if (minors.length) return;
        cachedProgramQuery('minors', () => trpc.programs.getMinors.query()).then(saveInitialMinorList);
    }, [dispatch, minors.length, saveInitialMinorList]);

    const saveMinors = useCallback(
        (minorsToSave: MinorRequirements[]) => {
            if (!isLoggedIn) return;
            const minors: SavedMinorProgram[] = minorsToSave.map((m) => ({
                id: m.minor.id,
                name: m.minor.name,
                catalogYear: m.catalogYear ?? undefined,
            }));
            updateSelectedMinors(minors);
            if (userKey) {
                writeUserSnapshot<MinorsSnapshot>(minorsSnapshotName, userKey, {
                    minors: minorsToSave.map((m) => m.minor),
                    saved: minors,
                });
            }
        },
        [isLoggedIn, userKey]
    );

    const handleMinorChange = useCallback(
        (_event: unknown, selections: MinorOption[] | null) => {
            const newMinors = selections?.map((s) => s.value) || [];
            const currentMinorIds = selectedMinors.map((m) => m.minor.id);

            currentMinorIds.forEach((id) => {
                if (!newMinors.find((m) => m.id === id)) dispatch(removeMinor(id));
            });
            newMinors.forEach((minor) => {
                if (!currentMinorIds.includes(minor.id)) dispatch(addMinor(minor));
            });

            const updatedMinors = newMinors.map((minor) => ({
                minor,
                requirements: selectedMinors.find((m) => m.minor.id === minor.id)?.requirements || [],
                catalogYear: selectedMinors.find((m) => m.minor.id === minor.id)?.catalogYear || null,
                fallbackCatalogYear: selectedMinors.find((m) => m.minor.id === minor.id)?.fallbackCatalogYear || null,
            }));
            saveMinors(updatedMinors);
        },
        [dispatch, saveMinors, selectedMinors]
    );

    const handleCatalogYearChange = useCallback(
        (minorId: string, catalogYear: string | null) => {
            const updatedMinors = selectedMinors.map((m) => (m.minor.id === minorId ? { ...m, catalogYear } : m));
            saveMinors(updatedMinors);
        },
        [saveMinors, selectedMinors]
    );

    // Show the last-seen selection until the server's copy below replaces it
    useEffect(() => {
        if (!isLoggedIn || !userKey || hydratedFromSnapshot.current) return;
        hydratedFromSnapshot.current = true;
        const snapshot = readUserSnapshot<MinorsSnapshot>(minorsSnapshotName, userKey, ['minors', 'saved']);
        if (!snapshot) return;
        for (const minor of snapshot.minors) {
            dispatch(addMinor(minor));
            const catalogYear = snapshot.saved.find((s) => s.id === minor.id)?.catalogYear ?? null;
            dispatch(setMinorCatalogYear({ minorId: minor.id, catalogYear }));
            snapshotMinorYears.current.set(minor.id, catalogYear);
        }
    }, [dispatch, isLoggedIn, userKey]);

    useEffect(() => {
        if (!minors.length || !isLoggedIn) return;
        if (hasFetchedSelectedMinors.current) return;
        hasFetchedSelectedMinors.current = true;

        setMinorsLoading(true);

        trpc.programs.getSavedMinors
            .query()
            .then((savedMinors) => {
                const serverMinors: MinorProgram[] = [];
                for (const savedMinor of savedMinors) {
                    const foundMinor = minors.find((m) => m.id === savedMinor.id);
                    if (!foundMinor) continue;
                    serverMinors.push(foundMinor);
                    const minorId = foundMinor.id;
                    const catalogYear = savedMinor.catalogYear ?? null;
                    const snapshotYear = snapshotMinorYears.current.get(minorId);
                    if (snapshotYear !== undefined && snapshotYear !== catalogYear) {
                        // The snapshot's requirements are for another year; reload them
                        dispatch(setMinorRequirements({ minorId, requirements: [] }));
                        dispatch(setMinorFallbackCatalogYear({ minorId, fallbackCatalogYear: null }));
                    }
                    dispatch(addMinor(foundMinor));
                    dispatch(setMinorCatalogYear({ minorId, catalogYear }));
                }
                // Drop snapshot minors the server no longer has
                for (const id of snapshotMinorYears.current.keys()) {
                    if (!serverMinors.some((m) => m.id === id)) dispatch(removeMinor(id));
                }
                snapshotMinorYears.current.clear();
                if (userKey) {
                    writeUserSnapshot<MinorsSnapshot>(minorsSnapshotName, userKey, {
                        minors: serverMinors,
                        saved: savedMinors,
                    });
                }
            })
            .finally(() => {
                setMinorsLoading(false);
                setSavedSelectionLoaded(true);
            });
    }, [dispatch, minors, isLoggedIn, userKey]);

    const minorSelectOptions: MinorOption[] = minors.map((m) => ({
        value: m,
        label: `${m.name}`,
    }));

    const minorAbbreviations = useMemo(() => mapAbbreviations(minors), [minors]);

    const filterMinorOptions = (options: MinorOption[], state: FilterOptionsState<MinorOption>) =>
        filterOptionsWithAbbreviations(options, state, minorAbbreviations);

    return (
        <>
            <Autocomplete
                multiple
                options={minorSelectOptions}
                value={selectedMinors
                    .map((m) => minorSelectOptions.find((o) => o.value.id === m.minor.id)!)
                    .filter(Boolean)}
                onChange={handleMinorChange}
                getOptionLabel={(option) => option.label}
                getOptionKey={(option) => option.value.id}
                isOptionEqualToValue={(option, value) => option.value.id === value.value.id}
                filterOptions={filterMinorOptions}
                loading={minorsLoading || selectionPending}
                disabled={minorsLoading || selectionPending}
                disableClearable
                className="minor-select"
                renderInput={(params) => (
                    <TextField
                        {...params}
                        variant="outlined"
                        size="small"
                        placeholder={selectedMinors.length === 0 ? 'Select minors...' : undefined}
                    />
                )}
            />
            {selectedMinors.map((data) => (
                <MinorCourseList
                    key={data.minor.id}
                    minorReqs={data}
                    onCatalogYearChange={handleCatalogYearChange}
                    disabled={selectionPending}
                />
            ))}
        </>
    );
};

export default MinorSelector;
