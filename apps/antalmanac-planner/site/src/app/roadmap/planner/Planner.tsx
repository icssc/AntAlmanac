'use client';
import { Alert, Button } from '@mui/material';
import { FC } from 'react';

import './Planner.scss';
import LoadingSpinner from '../../../component/LoadingSpinner/LoadingSpinner';
import { calculateTotalUnits } from '../../../helpers/planner';
import { getTotalUnitsFromTransfers } from '../../../helpers/transferCredits';
import { useTransferredCredits } from '../../../hooks/transferCredits';
import Footer from '../../../shared-components/Footer';
import { useAppDispatch, useAppSelector } from '../../../store/hooks';
import { retryRoadmapLoad, selectYearPlans } from '../../../store/slices/roadmapSlice';
import { PlannerQuarterCourse } from '../../../types/types';
import Disclaimer from '../Disclaimer/Disclaimer';
import QuarterInfo from '../QuarterInfo/QuarterInfo';
import Header from '../toolbar/Header';
import Year from './Year';

const Planner: FC = () => {
    const currentPlanData = useAppSelector(selectYearPlans);
    const roadmapLoading = useAppSelector((state) => state.roadmap.roadmapLoading);
    const roadmapReadOnly = useAppSelector((state) => state.roadmap.roadmapReadOnly);
    const roadmapLoadFailed = useAppSelector((state) => state.roadmap.roadmapLoadFailed);
    const dispatch = useAppDispatch();
    const transferred = useTransferredCredits();

    const calculatePlannerOverviewStats = () => {
        // sum up all courses
        const courses: PlannerQuarterCourse[] = currentPlanData
            .flatMap((year) => year.quarters)
            .flatMap((q) => q.courses);

        let { unitCount, courseCount } = calculateTotalUnits(courses);

        // add in transfer courses
        courseCount += transferred.courses.length;
        unitCount += getTotalUnitsFromTransfers(transferred.courses, transferred.ap, transferred.ge, transferred.other);
        return { unitCount, courseCount };
    };

    const { unitCount, courseCount } = calculatePlannerOverviewStats();

    const quarterCounts = currentPlanData.map((years) => years.quarters.length);
    const maxQuarterCount = Math.max(...quarterCounts);

    return (
        <div className="planner">
            <Header courseCount={courseCount} unitCount={unitCount} missingPrerequisites={new Set()} />
            {roadmapLoadFailed && (
                <Alert
                    severity="error"
                    action={
                        <Button color="inherit" size="small" onClick={() => dispatch(retryRoadmapLoad())}>
                            Retry
                        </Button>
                    }
                >
                    {!roadmapLoading
                        ? "Couldn't load your roadmap, so this saved copy is read-only."
                        : "Couldn't load your roadmap."}
                </Alert>
            )}
            {roadmapLoading ? (
                <LoadingSpinner />
            ) : (
                <section
                    className="years"
                    data-max-quarter-count={maxQuarterCount}
                    aria-busy={roadmapReadOnly}
                    style={roadmapReadOnly ? { pointerEvents: 'none' } : undefined}
                >
                    {currentPlanData.map((year, yearIndex) => {
                        return <Year key={yearIndex} yearIndex={yearIndex} data={year} />;
                    })}
                </section>
            )}

            <div className="app-footer">
                <Footer />
                <QuarterInfo />
                <Disclaimer />
            </div>
        </div>
    );
};

export default Planner;
