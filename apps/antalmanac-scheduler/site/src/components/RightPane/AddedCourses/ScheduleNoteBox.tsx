import { updateScheduleNote } from '$actions/AppStoreActions';
import { useScheduleViewSource } from '$lib/schedule/ScheduleViewContext';
import { useFallbackStore } from '$stores/FallbackStore';
import { Box, TextField, Typography } from '@mui/material';
import { SCHEDULE_NOTE_MAX_LENGTH } from '@packages/antalmanac-types';
import { useCallback, useEffect, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';

export function ScheduleNoteBox() {
    const { fallbackMode, getCurrentFallbackSchedule } = useFallbackStore(
        useShallow((store) => ({
            fallbackMode: store.fallbackMode,
            getCurrentFallbackSchedule: store.getCurrentFallbackSchedule,
        }))
    );
    const scheduleSource = useScheduleViewSource();
    const isReadonly = scheduleSource.readonly;
    const isDisabled = fallbackMode || isReadonly;
    const [scheduleNote, setScheduleNote] = useState(
        fallbackMode
            ? getCurrentFallbackSchedule(scheduleSource.getCurrentScheduleIndex()).scheduleNote
            : scheduleSource.getCurrentScheduleNote()
    );
    const [scheduleIndex, setScheduleIndex] = useState(() => scheduleSource.getCurrentScheduleIndex());

    const handleNoteChange = useCallback(
        (event: React.ChangeEvent<HTMLTextAreaElement>) => {
            if (isReadonly) {
                return;
            }
            setScheduleNote(event.target.value);
            updateScheduleNote(event.target.value, scheduleIndex);
        },
        [scheduleIndex, isReadonly]
    );

    useEffect(() => {
        const syncFromSource = () => {
            const { fallbackMode, getCurrentFallbackSchedule } = useFallbackStore.getState();
            const index = scheduleSource.getCurrentScheduleIndex();
            setScheduleIndex(index);
            setScheduleNote(
                fallbackMode ? getCurrentFallbackSchedule(index).scheduleNote : scheduleSource.getCurrentScheduleNote()
            );
        };

        syncFromSource();

        return scheduleSource.subscribe(syncFromSource, ['scheduleNotesChange', 'currentScheduleIndexChange']);
    }, [scheduleSource]);

    return (
        <Box>
            <Typography variant="h6">Schedule Notes</Typography>

            <TextField
                type="text"
                color="secondary"
                variant="filled"
                label={isReadonly ? undefined : 'Click here to start typing!'}
                onChange={handleNoteChange}
                value={scheduleNote}
                inputProps={{
                    maxLength: SCHEDULE_NOTE_MAX_LENGTH,
                    style: { cursor: isDisabled ? 'not-allowed' : 'text' },
                }}
                InputLabelProps={{
                    variant: 'filled',
                }}
                InputProps={{ disableUnderline: true }}
                fullWidth
                multiline
                disabled={isDisabled}
                sx={{
                    '& .MuiInputBase-root': {
                        cursor: isDisabled ? 'not-allowed' : 'text',
                    },
                }}
            />
        </Box>
    );
}
