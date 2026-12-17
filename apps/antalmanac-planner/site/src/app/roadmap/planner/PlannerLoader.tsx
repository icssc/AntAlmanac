'use client';
import { SavedPlannerData, SavedRoadmap } from '@peterportal/types';
import { FC, useCallback, useEffect, useRef, useState } from 'react';

import {
    collapseAllPlanners,
    expandAllPlanners,
    prefetchPlannerCourses,
    loadRoadmap,
    readLocalRoadmap,
    saveRoadmap,
    validatePlanner,
} from '../../../helpers/planner';
import { compareRoadmaps, restoreRevision } from '../../../helpers/roadmap';
import { readRoadmapSnapshot, writeRoadmapSnapshot } from '../../../helpers/roadmapSnapshot';
import {
    getNamesOfTransfers,
    loadTransferredAPs,
    loadTransferredCourses,
    loadTransferredGEs,
    loadTransferredOther,
} from '../../../helpers/transferCredits';
import { deepCopy } from '../../../helpers/util';
import { useIsLoggedIn } from '../../../hooks/isLoggedIn';
import { useTransferredCredits } from '../../../hooks/transferCredits';
import { useAppDispatch, useAppSelector } from '../../../store/hooks';
import { setCustomCourses } from '../../../store/slices/customCourseSlice';
import {
    selectCurrentPlan,
    selectYearPlans,
    setInitialPlannerData,
    setInvalidCourses,
    setRoadmapLoadFailed,
    setRoadmapLoading,
    setRoadmapReadOnly,
    setToastMsg,
    setToastSeverity,
    setShowToast,
    updateRoadmapCustomCourse,
    updateTempPlannerIds,
} from '../../../store/slices/roadmapSlice';
import { setDataLoadState } from '../../../store/slices/transferCreditsSlice';
import trpc from '../../../trpc';
import PlannerLoaderModal from './PlannerLoaderModal';

function useCheckUnsavedChanges() {
    const currentIndex = useAppSelector((state) => state.roadmap.currentRevisionIndex);
    const lastSavedIndex = useAppSelector((state) => state.roadmap.savedRevisionIndex);

    const planners = useAppSelector((state) => state.roadmap.plans);
    const revisions = useAppSelector((state) => state.roadmap.revisions);
    const currIdx = useAppSelector((state) => state.roadmap.currentRevisionIndex);
    const lastSaveIdx = useAppSelector((state) => state.roadmap.savedRevisionIndex);

    useEffect(() => {
        if (currentIndex === lastSavedIndex) return;
        const alertIfUnsaved = (event: BeforeUnloadEvent) => {
            const lastSavedRoadmapPlans = deepCopy(planners);
            restoreRevision(lastSavedRoadmapPlans, revisions, currIdx, lastSaveIdx);
            const collapsedPrevious = collapseAllPlanners(lastSavedRoadmapPlans);
            const collapsedCurrent = collapseAllPlanners(planners);
            const diffs = compareRoadmaps(collapsedPrevious, collapsedCurrent);

            const isDifferent = Object.values(diffs).some((val) => Array.isArray(val) && val.length > 0);
            if (isDifferent) event.preventDefault();
        };
        window.addEventListener('beforeunload', alertIfUnsaved);
        return () => window.removeEventListener('beforeunload', alertIfUnsaved);
    });
}

const PlannerLoader: FC = () => {
    const [showSyncModal, setShowSyncModal] = useState(false);
    const userTransfersLoaded = useAppSelector((state) => state.transferCredits.dataLoadState === 'done');
    const transferred = useTransferredCredits();
    const currentPlanData = useAppSelector(selectYearPlans);
    const isCHC = Boolean(useAppSelector(selectCurrentPlan)?.chc);
    const isRoadmapLoading = useAppSelector((state) => state.roadmap.roadmapLoading);
    const roadmapLoadAttempt = useAppSelector((state) => state.roadmap.roadmapLoadAttempt);
    const isLoggedIn = useIsLoggedIn();
    const userKey = useAppSelector((state) => state.user.user?.email);
    useCheckUnsavedChanges();

    const serverRoadmapReceived = useRef(false);
    const paintedSnapshot = useRef<SavedRoadmap | null>(null);
    const [roadmapLoaded, setRoadmapLoaded] = useState(false);
    const [initialLocalRoadmap, setInitialLocalRoadmap] = useState<SavedRoadmap | null>(null);
    const [initialAccountRoadmap, setInitialAccountRoadmap] = useState<SavedRoadmap | null>(null);

    const dispatch = useAppDispatch();

    const getPlanIndexFromQuery = useCallback((plans: { id: number }[]): number | undefined => {
        if (typeof window === 'undefined') return undefined;
        const planParam = new URLSearchParams(window.location.search).get('plan');
        if (!planParam) return undefined;
        const planId = Number(planParam);
        if (!Number.isFinite(planId)) return undefined;
        const planIndex = plans.findIndex((plan) => plan.id === planId);
        return planIndex >= 0 ? planIndex : undefined;
    }, []);

    const loadLocalTransfers = async () => {
        const courses = await loadTransferredCourses(false);
        const ap = await loadTransferredAPs(false);
        const ge = await loadTransferredGEs(false);
        const other = await loadTransferredOther(false);
        return { courses, ap, ge, other };
    };

    // Defaults to account if it exists because local can override it in a different helper
    const populateExistingRoadmap = useCallback(
        async (roadmap: SavedRoadmap) => {
            const plans = await expandAllPlanners(roadmap.planners);
            const snapshot = paintedSnapshot.current;
            paintedSnapshot.current = null;
            const snapshotAccurate =
                !!snapshot &&
                JSON.stringify(snapshot.planners) === JSON.stringify(roadmap.planners) &&
                snapshot.currentPlanIndex === roadmap.currentPlanIndex;
            if (snapshotAccurate) {
                dispatch(setRoadmapLoading(false));
                return;
            }
            const timestamp = new Date(roadmap.timestamp ?? Date.now()).getTime();
            dispatch(
                setInitialPlannerData({
                    plans,
                    timestamp,
                    currentPlanIndex: getPlanIndexFromQuery(plans) ?? roadmap.currentPlanIndex ?? 0,
                })
            );
            dispatch(setRoadmapLoading(false));
        },
        [dispatch, getPlanIndexFromQuery]
    );

    // save function will update localStorage (thus comparisons above will work) and account roadmap
    const saveRoadmapAndUpsertTransfers = useCallback(
        async (
            collapsedLocalPlans: SavedPlannerData[],
            collapsedAccountPlans: SavedPlannerData[] | null,
            currentPlanIndex?: number,
            { skipTransfersIfSaveFails = false } = {}
        ) => {
            // Cannot be called before format is upgraded from single to multi-planner
            const result = await saveRoadmap(isLoggedIn, collapsedAccountPlans, collapsedLocalPlans, currentPlanIndex);

            if (result.success && isLoggedIn) {
                dispatch(setToastMsg('Roadmap saved to your account!'));
                dispatch(setToastSeverity('success'));
                dispatch(setShowToast(true));
            } else if (result.success && !isLoggedIn) {
                setToastMsg('Roadmap saved locally! Log in to save it to your account');
                dispatch(setToastSeverity('success'));
                dispatch(setShowToast(true));
            } else if (!result.success) {
                setToastMsg('Unable to save roadmap to your account');
                setToastSeverity('error');
                setShowToast(true);
            }

            if (result.success && result.plannerIdLookup) {
                dispatch(updateTempPlannerIds(result.plannerIdLookup));
            }

            // When the account roadmap stays on screen after a failed save, keep its transfers to match
            if (!result.success && skipTransfersIfSaveFails) return false;

            // upsert transfers
            const { courses, ap, ge, other } = await loadLocalTransfers();
            await trpc.transferCredits.overrideAllTransfers.mutate({ courses, ap, ge, other });

            // the user data in redux is not correct and is thus "not loaded yet"
            // force-setting this is ok because it's equivalent to not having data loaded yet
            dispatch(setDataLoadState('loading'));
            return result.success;
        },
        [dispatch, isLoggedIn]
    );

    useEffect(() => {
        dispatch(setRoadmapLoading(true));
    }, [dispatch]);

    const fetchRoadmap = useCallback(() => {
        loadRoadmap(isLoggedIn)
            .then(({ accountRoadmap, localRoadmap }) => {
                serverRoadmapReceived.current = true;
                if (accountRoadmap && userKey) writeRoadmapSnapshot(userKey, accountRoadmap);
                const roadmap = accountRoadmap ?? localRoadmap;
                if (roadmap) prefetchPlannerCourses(roadmap.planners);
                setInitialAccountRoadmap(accountRoadmap);
                setInitialLocalRoadmap(localRoadmap);
                // Guest transfers live in localStorage, which loadRoadmap may have been upgrading
                if (!isLoggedIn) dispatch(setDataLoadState('loading'));
            })
            .catch(() => dispatch(setRoadmapLoadFailed(true)));
    }, [dispatch, isLoggedIn, userKey]);

    // Read & upgrade the local roadmap, then trigger loading transfers
    useEffect(() => {
        // must wait for setRoadmapLoading(true) since that change will only trigger this useEffect once
        // This is to avoid issues with loadRoadmap() being called twice.
        if (!isRoadmapLoading || initialAccountRoadmap || initialLocalRoadmap) return;

        if (isLoggedIn) dispatch(setDataLoadState('loading'));

        // Show the last-seen account roadmap (read-only) until the server copy arrives
        const snapshot = isLoggedIn && userKey ? readRoadmapSnapshot(userKey) : null;
        if (snapshot) {
            prefetchPlannerCourses(snapshot.planners);
            expandAllPlanners(snapshot.planners)
                .then((plans) => {
                    if (serverRoadmapReceived.current) return;
                    const timestamp = new Date(snapshot.timestamp ?? Date.now()).getTime();
                    const currentPlanIndex = getPlanIndexFromQuery(plans) ?? snapshot.currentPlanIndex ?? 0;
                    paintedSnapshot.current = snapshot;
                    dispatch(setInitialPlannerData({ plans, timestamp, currentPlanIndex }));
                    dispatch(setRoadmapLoading(false));
                })
                // The snapshot is only a head start; the server copy still loads without it
                .catch(() => undefined);
        }

        fetchRoadmap();
    }, [
        dispatch,
        isRoadmapLoading,
        initialAccountRoadmap,
        initialLocalRoadmap,
        isLoggedIn,
        userKey,
        getPlanIndexFromQuery,
        fetchRoadmap,
    ]);

    const showRoadmap = useCallback(() => {
        if (!initialLocalRoadmap) return;
        populateExistingRoadmap(initialAccountRoadmap ?? initialLocalRoadmap)
            .then(() => {
                setRoadmapLoaded(true);
                // Guests have nothing to sync, so they can edit right away
                if (!isLoggedIn) dispatch(setRoadmapReadOnly(false));
            })
            .catch(() => dispatch(setRoadmapLoadFailed(true)));
    }, [dispatch, populateExistingRoadmap, initialAccountRoadmap, initialLocalRoadmap, isLoggedIn]);

    // Retry whichever step failed when the user asks to
    const handledLoadAttempt = useRef(0);
    useEffect(() => {
        if (roadmapLoadAttempt === handledLoadAttempt.current) return;
        handledLoadAttempt.current = roadmapLoadAttempt;
        if (!serverRoadmapReceived.current) fetchRoadmap();
        else if (!roadmapLoaded) showRoadmap();
    }, [roadmapLoadAttempt, fetchRoadmap, showRoadmap, roadmapLoaded]);

    // Transfers only affect validation, so don't wait for them to render the roadmap
    const roadmapShown = useRef(false);
    useEffect(() => {
        if (!initialLocalRoadmap || roadmapShown.current) return;
        roadmapShown.current = true;
        showRoadmap();
    }, [initialLocalRoadmap, showRoadmap]);

    // Logged-in users can edit once the local and account roadmaps have been reconciled
    const finishSync = useCallback(() => {
        dispatch(setRoadmapReadOnly(false));
    }, [dispatch]);

    // After roadmap and transfers loaded, do roadmap conflict resolution
    const conflictChecked = useRef(false);
    useEffect(() => {
        if (!userTransfersLoaded || !roadmapLoaded || !initialLocalRoadmap || conflictChecked.current) return;
        conflictChecked.current = true;
        {
            if (!isLoggedIn) return;

            trpc.customCourses.getCustomCards.query().then((cards) => {
                const customCourses = cards.map((c) => ({
                    id: c.id,
                    courseName: c.name,
                    units: c.units,
                    description: c.description,
                }));
                dispatch(setCustomCourses(customCourses));
                customCourses.forEach((course) => dispatch(updateRoadmapCustomCourse(course)));
            });

            const isLocalNewer =
                new Date(initialLocalRoadmap.timestamp ?? 0) > new Date(initialAccountRoadmap?.timestamp ?? 0);

            // ignore local changes if account is newer
            if (!isLocalNewer) {
                finishSync();
                return;
            }

            // Logged in + roadmap does exist but is older => prompt
            if (initialAccountRoadmap) return setShowSyncModal(true);

            // Logged in + doesn't exist => update everything
            saveRoadmapAndUpsertTransfers(
                initialLocalRoadmap.planners,
                null,
                initialLocalRoadmap.currentPlanIndex
            ).finally(finishSync);
        }
    }, [
        saveRoadmapAndUpsertTransfers,
        finishSync,
        isLoggedIn,
        userTransfersLoaded,
        initialAccountRoadmap,
        initialLocalRoadmap,
        roadmapLoaded,
        dispatch,
    ]);

    // Validate courses on change, once the server roadmap and transfers have both loaded
    useEffect(() => {
        if (!roadmapLoaded || !userTransfersLoaded) return;
        const transferNames = getNamesOfTransfers(transferred.courses, transferred.ap, transferred.apInfo);
        const { invalidCourses } = validatePlanner(transferNames, currentPlanData, { isCHC });
        dispatch(setInvalidCourses(invalidCourses));
    }, [dispatch, currentPlanData, isCHC, transferred, roadmapLoaded, userTransfersLoaded]);

    const [overrideLoading, setOverrideLoading] = useState(false);

    const showSyncError = () => {
        dispatch(setToastMsg("Couldn't load this device's roadmap. Please try again."));
        dispatch(setToastSeverity('error'));
        dispatch(setShowToast(true));
    };

    const overrideAccountRoadmap = async () => {
        setOverrideLoading(true);
        try {
            const localRoadmap = readLocalRoadmap<SavedRoadmap>();

            // Update the account roadmap using local data
            const saved = await saveRoadmapAndUpsertTransfers(
                localRoadmap.planners,
                initialAccountRoadmap?.planners ?? null,
                localRoadmap.currentPlanIndex,
                { skipTransfersIfSaveFails: true }
            );
            if (!saved) throw new Error('Saving the device roadmap failed');
            const roadmapWithIds = await loadRoadmap(true).then((res) => res.accountRoadmap!);

            // Update frontend state to show local data
            await populateExistingRoadmap(roadmapWithIds);
        } catch {
            // The roadmap on screen may no longer match the account, so keep it read-only and let the user retry
            setOverrideLoading(false);
            showSyncError();
            return;
        }
        setShowSyncModal(false);
        finishSync();
    };

    const [accountLoading, setAccountLoading] = useState(false);

    const syncAccount = async () => {
        setAccountLoading(true);
        if (!initialAccountRoadmap || !initialLocalRoadmap) return;
        await saveRoadmap(isLoggedIn, initialAccountRoadmap?.planners ?? null, initialAccountRoadmap?.planners ?? null);
        setShowSyncModal(false);
        finishSync();
    };

    // Dismissing the dialog keeps the account roadmap that is already showing
    const closeSyncModal = (open: boolean) => {
        if (!open && (overrideLoading || accountLoading)) return;
        setShowSyncModal(open);
        if (!open) finishSync();
    };

    return (
        <PlannerLoaderModal
            open={showSyncModal}
            onClose={closeSyncModal}
            overrideLoading={overrideLoading}
            accountLoading={accountLoading}
            initialAccountRoadmap={initialAccountRoadmap}
            initialLocalRoadmap={initialLocalRoadmap}
            overrideAccountRoadmap={overrideAccountRoadmap}
            syncAccount={syncAccount}
        />
    );
};

export default PlannerLoader;
