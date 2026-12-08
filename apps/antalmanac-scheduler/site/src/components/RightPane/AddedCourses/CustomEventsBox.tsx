import { CustomEventDetailView } from '$components/RightPane/AddedCourses/CustomEventDetailView';
import { useScheduleViewSource } from '$lib/schedule/ScheduleViewContext';
import { useFallbackStore } from '$stores/FallbackStore';
import { Box, Typography } from '@mui/material';
import type { RepeatingCustomEvent } from '@packages/antalmanac-types';
import { useEffect, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';

export function CustomEventsBox() {
    const { fallbackMode, getCurrentFallbackSchedule } = useFallbackStore(
        useShallow((store) => ({
            fallbackMode: store.fallbackMode,
            getCurrentFallbackSchedule: store.getCurrentFallbackSchedule,
        }))
    );
    const scheduleSource = useScheduleViewSource();
    const currentScheduleIndex = scheduleSource.getCurrentScheduleIndex();

    const [customEvents, setCustomEvents] = useState<RepeatingCustomEvent[]>(
        fallbackMode
            ? getCurrentFallbackSchedule(currentScheduleIndex).customEvents
            : scheduleSource.getCurrentCustomEvents()
    );

    useEffect(() => {
        const syncFromSource = () => {
            const { fallbackMode, getCurrentFallbackSchedule } = useFallbackStore.getState();
            if (fallbackMode) {
                const idx = scheduleSource.getCurrentScheduleIndex();
                setCustomEvents([...getCurrentFallbackSchedule(idx).customEvents]);
            } else {
                setCustomEvents([...scheduleSource.getCurrentCustomEvents()]);
            }
        };

        syncFromSource();

        return scheduleSource.subscribe(syncFromSource, ['customEventsChange', 'currentScheduleIndexChange']);
    }, [scheduleSource]);

    if (customEvents.length <= 0) {
        return null;
    }

    return (
        <>
            <Typography variant="h6">Custom Events</Typography>
            <Box display="flex" flexDirection="column" gap={1}>
                {customEvents.map((customEvent) => {
                    return (
                        <Box key={customEvent.customEventID}>
                            <CustomEventDetailView customEvent={customEvent} />
                        </Box>
                    );
                })}
            </Box>
        </>
    );
}
