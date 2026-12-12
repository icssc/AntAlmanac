import { ClearScheduleButton } from '$components/buttons/Clear';
import { CopyScheduleButton } from '$components/buttons/Copy';
import { AddedCoursesList } from '$components/RightPane/AddedCourses/AddedCoursesList';
import { CustomEventsBox } from '$components/RightPane/AddedCourses/CustomEventsBox';
import { NotificationsDialog } from '$components/RightPane/AddedCourses/Notifications/NotificationsDialog';
import { ScheduleNoteBox } from '$components/RightPane/AddedCourses/ScheduleNoteBox';
import { ColumnToggleDropdown } from '$components/RightPane/CoursePane/CoursePaneButtonRow';
import analyticsEnum from '$lib/analytics/analytics';
import {
    removeLocalStorageAddedCoursesSkeletonBlueprint,
    setLocalStorageAddedCoursesSkeletonBlueprint,
} from '$lib/localStorage';
import { useScheduleViewSource } from '$lib/schedule/ScheduleViewContext';
import AppStore from '$stores/AppStore';
import { scheduleOfferingKey } from '$stores/scheduleHelpers';
import type { Schedules } from '$stores/Schedules';
import { Box, type SxProps, Typography } from '@mui/material';
import { type AACourseWithTerm, type RepeatingCustomEvent } from '@packages/antalmanac-types';
import { useCallback, useEffect, useMemo, useState } from 'react';

function getCurrentCourses(schedule: Schedules): AACourseWithTerm[] {
    return [...schedule.getCurrentCourses()];
}

const buttonSx: SxProps = {
    backgroundColor: 'rgba(236, 236, 236, 1)',
    marginRight: 1,
    padding: 1.5,
    boxShadow: '2',
    color: 'black',
    '&:hover': {
        backgroundColor: 'grey',
    },
    pointerEvents: 'auto',
};

/**
 * Save the rendered schedule (courses + custom events) as JSON so the
 * skeleton on the next load can render the previous shape via
 * `<SectionTable skeleton>` and `<CustomEventDetailView skeleton>`.
 *
 * For courses, `courseComment` and `prerequisiteLink` are dropped (kept as
 * empty strings so the parsed shape still satisfies AACourseWithTerm). They're
 * the heaviest fields and neither is read by the visible parts of the
 * skeleton — the prereq popover never opens during loading.
 */
function persistSkeletonBlueprint(courses: AACourseWithTerm[], customEvents: RepeatingCustomEvent[]) {
    if (courses.length === 0 && customEvents.length === 0) {
        removeLocalStorageAddedCoursesSkeletonBlueprint();
        return;
    }
    const slim = {
        courses: courses.map((course) => ({
            ...course,
            courseComment: '',
            prerequisiteLink: '',
        })),
        customEvents,
    };
    setLocalStorageAddedCoursesSkeletonBlueprint(JSON.stringify(slim));
}

function persistFromAppStore() {
    persistSkeletonBlueprint(getCurrentCourses(AppStore.schedule), AppStore.schedule.getCurrentCustomEvents());
}

export function AddedCourses() {
    const scheduleSource = useScheduleViewSource();
    const isReadonly = scheduleSource.readonly;
    const [courses, setCourses] = useState(() => getCurrentCourses(scheduleSource.schedule));
    const [scheduleNames, setScheduleNames] = useState(() => scheduleSource.getScheduleNames());
    const [scheduleIndex, setScheduleIndex] = useState(() => scheduleSource.getCurrentScheduleIndex());

    const handleCourseOrderChange = useCallback(
        (updatedCourses: AACourseWithTerm[], _activeIndex: number, overIndex: number) => {
            if (isReadonly) {
                return;
            }

            setCourses(updatedCourses);

            const movedCourse = updatedCourses[overIndex];
            const nextConsecutiveCourse =
                overIndex + 1 !== updatedCourses.length ? updatedCourses[overIndex + 1] : null;

            AppStore.reorderAddedCourses(
                AppStore.getCurrentScheduleIndex(),
                scheduleOfferingKey(movedCourse),
                nextConsecutiveCourse !== null ? scheduleOfferingKey(nextConsecutiveCourse) : null
            );
        },
        [isReadonly]
    );

    useEffect(() => {
        // The skeleton blueprint caches the user's own schedule, so it always reads from AppStore.
        //
        // Persist whatever's already in AppStore at mount, in case it was
        // populated before this component mounted and no change event fires
        // later. Skip when both lists are empty so a stale blueprint from a
        // previous session isn't cleared before loadSchedule has a chance to
        // populate AppStore.
        if (AppStore.schedule.getCurrentCourses().length > 0 || AppStore.schedule.getCurrentCustomEvents().length > 0) {
            persistFromAppStore();
        }

        return AppStore.subscribe(persistFromAppStore, [
            'addedCoursesChange',
            'customEventsChange',
            'currentScheduleIndexChange',
        ]);
    }, []);

    useEffect(() => {
        const syncFromSource = () => {
            setCourses(getCurrentCourses(scheduleSource.schedule));
            setScheduleNames(scheduleSource.getScheduleNames());
            setScheduleIndex(scheduleSource.getCurrentScheduleIndex());
        };

        syncFromSource();

        return scheduleSource.subscribe(syncFromSource, [
            'addedCoursesChange',
            'currentScheduleIndexChange',
            'scheduleNamesChange',
        ]);
    }, [scheduleSource]);

    const scheduleUnits = useMemo(() => {
        let result = 0;

        for (const course of courses) {
            for (const section of course.sections) {
                if (!isNaN(Number(section.units))) {
                    result += Number(section.units);
                }
            }
        }

        return result;
    }, [courses]);

    const scheduleName = useMemo(() => {
        return scheduleNames[scheduleIndex];
    }, [scheduleNames, scheduleIndex]);

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            <Box sx={{ display: 'flex', width: 'fit-content', position: 'absolute', zIndex: 2 }}>
                {!isReadonly && (
                    <>
                        <CopyScheduleButton index={scheduleIndex} buttonSx={buttonSx} />
                        <ClearScheduleButton buttonSx={buttonSx} analyticsCategory={analyticsEnum.addedClasses} />
                    </>
                )}
                <ColumnToggleDropdown />
                {!isReadonly && <NotificationsDialog buttonSx={buttonSx} />}
            </Box>
            <Box sx={{ marginTop: 7 }}>
                <Typography variant="h6">{`${scheduleName} (${scheduleUnits} Units)`}</Typography>
                {/*
                TODO (@KevinWu098) Looks too out of place. Will be added back in the calendar toolbar refactor work.
                {isMobile && <SelectSchedulePopover />} 
                */}
                <AddedCoursesList
                    courses={courses}
                    scheduleNames={scheduleNames}
                    onCourseOrderChange={handleCourseOrderChange}
                />
            </Box>

            <CustomEventsBox />

            <ScheduleNoteBox />
        </Box>
    );
}
