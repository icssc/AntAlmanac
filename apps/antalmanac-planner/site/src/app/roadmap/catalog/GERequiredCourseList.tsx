import { Select, MenuItem, Divider } from '@mui/material';
import { FC, useEffect, useState } from 'react';

import LoadingSpinner from '../../../component/LoadingSpinner/LoadingSpinner';
import { normalizeTitleLabels } from '../../../helpers/substitutions';
import { useAppDispatch, useAppSelector } from '../../../store/hooks';
import { setGERequirements, setCHCRequirements } from '../../../store/slices/courseRequirementsSlice';
import { setCHCSelection } from '../../../store/slices/roadmapSlice';
import trpc from '../../../trpc';
import ProgramRequirementsList from './ProgramRequirementsList';

type UgradRequirementId = 'GE' | 'CHC4' | 'UC' | 'CHC2';

async function fetchUgradRequirements(id: UgradRequirementId) {
    const fetchedRequirements = await trpc.programs.getRequiredCoursesUgrad.query({ id });
    normalizeTitleLabels(fetchedRequirements);

    return fetchedRequirements;
}

type ChcTrackSelection = '' | 'CHC4' | 'CHC2';

const CHCRequirements: FC = () => {
    const dispatch = useAppDispatch();
    const plans = useAppSelector((state) => state.roadmap.plans);
    const planIndex = useAppSelector((state) => state.roadmap.currentPlanIndex);
    const currentPlan = plans[planIndex];
    const selection = currentPlan.chc || '';
    const requirements = useAppSelector((state) => state.courseRequirements.chcRequirements);
    const roadmapReadOnly = useAppSelector((state) => state.roadmap.roadmapReadOnly);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (requirements.length) return;

        if (selection === '') {
            dispatch(setCHCRequirements([]));
            setLoading(false);
            return;
        }

        setLoading(true);
        fetchUgradRequirements(selection).then((chcReqs) => {
            const formattedReqs = [];
            for (const req of chcReqs) {
                if (req.requirementType === 'Group' && req.requirementCount === req.requirements.length) {
                    formattedReqs.push(...req.requirements);
                } else {
                    formattedReqs.push(req);
                }
            }
            dispatch(setCHCRequirements(formattedReqs));
            setLoading(false);
        });
    }, [dispatch, selection, requirements.length]);

    const handleSelectionChange = (newSelection: ChcTrackSelection) => {
        if (roadmapReadOnly) return;
        dispatch(setCHCSelection({ plannerId: currentPlan.id, chc: newSelection }));
        if (currentPlan.id > 0) {
            trpc.programs.saveCHCSelection.mutate({ plannerId: currentPlan.id, chc: newSelection });
        }
        dispatch(setCHCRequirements([]));
    };

    const storeKeyPrefix = selection ? selection.toLowerCase() : 'chc';

    return (
        <div>
            <Select
                fullWidth
                displayEmpty
                disabled={roadmapReadOnly}
                value={selection}
                onChange={(event) => handleSelectionChange(event.target.value as ChcTrackSelection)}
                sx={{ marginBottom: '12px' }}
            >
                <MenuItem key="" value="">
                    Not Enrolled in Campuswide Honors
                </MenuItem>
                <MenuItem key="CHC4" value="CHC4">
                    4-Year CHC Student
                </MenuItem>
                <MenuItem key="CHC2" value="CHC2">
                    2-Year CHC Student
                </MenuItem>
            </Select>
            {loading && <LoadingSpinner />}
            {!loading && requirements.length > 0 && (
                <ProgramRequirementsList requirements={requirements} storeKeyPrefix={storeKeyPrefix} />
            )}
        </div>
    );
};

const GERequiredCourseList: FC = () => {
    const requirements = useAppSelector((state) => state.courseRequirements.geRequirements);

    const [resultsLoading, setResultsLoading] = useState(false);

    const dispatch = useAppDispatch();

    // Initially fetch requirements
    useEffect(() => {
        if (requirements.length) return;

        setResultsLoading(true);
        fetchUgradRequirements('GE').then((geReqs) => {
            dispatch(setGERequirements(geReqs));
            setResultsLoading(false);
        });
    }, [dispatch, requirements]);

    if (resultsLoading) return <LoadingSpinner />;

    return (
        <div className="program-requirements">
            <ProgramRequirementsList requirements={requirements} storeKeyPrefix="ge" />
            <Divider />
            <CHCRequirements />
        </div>
    );
};

export default GERequiredCourseList;
