import { addCustomEvent, editCustomEvent } from '$actions/AppStoreActions';
import { DaySelector } from '$components/Calendar/Toolbar/CustomEventDialog/DaySelector';
import { ScheduleSelector } from '$components/Calendar/Toolbar/CustomEventDialog/ScheduleSelector';
import { BuildingSelect, type ExtendedBuilding } from '$components/inputs/BuildingSelect';
import analyticsEnum, { logAnalytics } from '$lib/analytics/analytics';
import { DEFAULT_CUSTOM_EVENT_COLOR } from '$src/globals';
import AppStore from '$stores/AppStore';
import { useFallbackStore } from '$stores/FallbackStore';
import { normalizeCustomEventNotes } from '$stores/scheduleHelpers';
import { Add, Edit } from '@mui/icons-material';
import {
    Button,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    FormControl,
    IconButton,
    TextField,
    Tooltip,
    Typography,
} from '@mui/material';
import { CUSTOM_EVENT_NOTES_MAX_LENGTH, type RepeatingCustomEvent } from '@packages/antalmanac-types';
import { createId } from '@paralleldrive/cuid2';
import { usePostHog } from 'posthog-js/react';
import { useCallback, useEffect, useState } from 'react';

interface CustomEventDialogProps {
    customEvent?: RepeatingCustomEvent;
}

const defaultCustomEventValues = {
    start: '10:30',
    end: '15:30',
    title: '',
    color: DEFAULT_CUSTOM_EVENT_COLOR,
    days: [false, false, false, false, false, false, false],
    building: undefined,
    notes: '',
} satisfies Omit<RepeatingCustomEvent, 'customEventID'>;

export function CustomEventDialog(props: CustomEventDialogProps) {
    const fallbackMode = useFallbackStore((state) => state.fallbackMode);
    const [scheduleNames, setScheduleNames] = useState(() => AppStore.getScheduleNames());

    useEffect(() => {
        const handleScheduleNamesChange = () => setScheduleNames(AppStore.getScheduleNames());

        AppStore.on('scheduleNamesChange', handleScheduleNamesChange);

        return () => {
            AppStore.off('scheduleNamesChange', handleScheduleNamesChange);
        };
    }, []);

    const [open, setOpen] = useState(false);
    const [scheduleIndices, setScheduleIndices] = useState<number[]>([]);
    const [start, setStart] = useState(props.customEvent?.start ?? defaultCustomEventValues.start);
    const [end, setEnd] = useState(props.customEvent?.end ?? defaultCustomEventValues.end);
    const [title, setTitle] = useState(props.customEvent?.title ?? defaultCustomEventValues.title);
    const [days, setDays] = useState(props.customEvent?.days ?? defaultCustomEventValues.days);
    const [building, setBuilding] = useState<string | undefined>(
        props.customEvent?.building ?? defaultCustomEventValues.building
    );
    const [notes, setNotes] = useState(props.customEvent?.notes ?? defaultCustomEventValues.notes);
    const [notesFocused, setNotesFocused] = useState(false);

    const postHog = usePostHog();

    const isMissingScheduleOrDay = !(scheduleIndices.length && days.includes(true));
    // Missing start/end times are allowed on purpose (see #1971): users
    // can save events without time slots, and will be in the Added panel.
    const isTimeRangeInvalid = start !== '' && end !== '' && start >= end;
    const disabled = isMissingScheduleOrDay || isTimeRangeInvalid;

    const handleSubmit = () => {
        handleClose();
        handleAddToCalendar();

        logAnalytics(postHog, {
            category: analyticsEnum.calendar,
            action: analyticsEnum.calendar.actions.ADD_CUSTOM_EVENT,
        });
    };

    const handleOpen = useCallback(() => {
        if (props.customEvent) {
            setStart(props.customEvent.start);
            setEnd(props.customEvent.end);
            setTitle(props.customEvent.title);
            setDays(props.customEvent.days);
            setBuilding(props.customEvent.building);
            setNotes(props.customEvent.notes ?? defaultCustomEventValues.notes);
            setScheduleIndices(AppStore.schedule.getIndexesOfCustomEvent(props.customEvent.customEventID));
        } else {
            setStart(defaultCustomEventValues.start);
            setEnd(defaultCustomEventValues.end);
            setTitle(defaultCustomEventValues.title);
            setDays(defaultCustomEventValues.days);
            setBuilding(defaultCustomEventValues.building);
            setNotes(defaultCustomEventValues.notes);
            setScheduleIndices([AppStore.getCurrentScheduleIndex()]);
        }
        setOpen(true);

        logAnalytics(postHog, {
            category: analyticsEnum.calendar,
            action: analyticsEnum.calendar.actions.CLICK_CUSTOM_EVENT,
        });
    }, [props.customEvent, postHog]);

    const handleClose = useCallback(() => {
        setOpen(false);
    }, []);

    const handleEventNameChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
        setTitle(event.target.value);
    }, []);

    const handleStartTimeChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
        setStart(event.target.value);
    }, []);

    const handleEndTimeChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
        setEnd(event.target.value);
    }, []);

    const handleDayChange = useCallback((days: boolean[]) => {
        setDays(days);
    }, []);

    const handleSelectScheduleIndices = useCallback((scheduleIndices: number[]) => {
        setScheduleIndices(scheduleIndices);
    }, []);

    const handleBuildingChange = (building?: ExtendedBuilding | null) => {
        setBuilding(building?.id);
    };

    const handleNotesChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
        setNotes(event.target.value);
    }, []);

    const handleAddToCalendar = () => {
        if (!days.some((day) => day) || scheduleIndices.length === 0) return;

        const newCustomEvent: RepeatingCustomEvent = {
            color: props.customEvent?.color ?? DEFAULT_CUSTOM_EVENT_COLOR,
            title: title,
            days: days,
            start: start,
            end: end,
            customEventID: props.customEvent?.customEventID ?? createId(),
            building: building,
            notes: normalizeCustomEventNotes(notes),
        };

        if (props.customEvent) {
            editCustomEvent(newCustomEvent, scheduleIndices);
        } else {
            addCustomEvent(newCustomEvent, scheduleIndices);
        }
    };

    return (
        <>
            {props.customEvent ? (
                <Tooltip title="Edit">
                    <IconButton sx={{ padding: 0.5 }} onClick={handleOpen}>
                        <Edit fontSize="small" />
                    </IconButton>
                </Tooltip>
            ) : (
                <Tooltip title="Add custom events">
                    <IconButton onClick={handleOpen} size="medium" disabled={fallbackMode}>
                        <Add fontSize="small" />
                    </IconButton>
                </Tooltip>
            )}
            <Dialog open={open} onClose={handleClose} maxWidth={'xs'}>
                <DialogTitle id="form-dialog-title">
                    {props.customEvent ? 'Edit a Custom Event' : 'Add a Custom Event'}
                </DialogTitle>
                <DialogContent
                    sx={(theme) => ({
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '12px',
                        paddingTop: '12px',
                        minWidth: { sm: theme.breakpoints.values.xxs },
                    })}
                >
                    <FormControl fullWidth>
                        <TextField
                            label="Event Name"
                            fullWidth
                            value={title}
                            margin="dense"
                            onChange={handleEventNameChange}
                            variant="outlined"
                            color="secondary"
                            slotProps={{ inputLabel: { variant: 'outlined' } }}
                        />
                    </FormControl>
                    <FormControl fullWidth sx={{ display: 'flex', flexDirection: 'row', gap: '12px' }}>
                        <TextField
                            onChange={handleStartTimeChange}
                            label="Start Time"
                            type="time"
                            defaultValue={start}
                            fullWidth
                            variant="outlined"
                            slotProps={{ inputLabel: { variant: 'outlined', shrink: true } }}
                            color="secondary"
                        />
                        <TextField
                            onChange={handleEndTimeChange}
                            label="End Time"
                            type="time"
                            defaultValue={end}
                            error={isTimeRangeInvalid}
                            helperText={isTimeRangeInvalid ? 'End time must be after start time' : undefined}
                            fullWidth
                            variant="outlined"
                            slotProps={{ inputLabel: { variant: 'outlined', shrink: true } }}
                            color="secondary"
                        />
                    </FormControl>
                    <DaySelector onSelectDay={handleDayChange} days={days} />
                    <BuildingSelect value={building} onChange={handleBuildingChange} variant="outlined" />
                    <FormControl fullWidth>
                        <TextField
                            label="Notes"
                            fullWidth
                            multiline
                            value={notes}
                            onChange={handleNotesChange}
                            variant="outlined"
                            color="secondary"
                            onFocus={() => setNotesFocused(true)}
                            onBlur={() => setNotesFocused(false)}
                            slotProps={{
                                inputLabel: { variant: 'outlined' },
                                htmlInput: { maxLength: CUSTOM_EVENT_NOTES_MAX_LENGTH },
                                input: {
                                    // Constant padding keeps the field height stable when the counter toggles on focus.
                                    sx: { paddingBottom: 2.5 },
                                    endAdornment: notesFocused ? (
                                        <Typography
                                            variant="caption"
                                            color="text.secondary"
                                            sx={{ position: 'absolute', right: 14, bottom: 6, pointerEvents: 'none' }}
                                        >
                                            {notes.length}/{CUSTOM_EVENT_NOTES_MAX_LENGTH}
                                        </Typography>
                                    ) : null,
                                },
                            }}
                        />
                    </FormControl>
                    <ScheduleSelector
                        scheduleIndices={scheduleIndices}
                        onSelectScheduleIndices={handleSelectScheduleIndices}
                        scheduleNames={scheduleNames}
                    />
                </DialogContent>

                <DialogActions>
                    <Button onClick={handleClose} color="inherit">
                        Cancel
                    </Button>
                    <Button onClick={handleSubmit} variant="contained" color="primary" disabled={disabled}>
                        {isMissingScheduleOrDay
                            ? 'Specify schedule and day'
                            : props.customEvent
                              ? 'Save Changes'
                              : 'Add Event'}
                    </Button>
                </DialogActions>
            </Dialog>
        </>
    );
}
