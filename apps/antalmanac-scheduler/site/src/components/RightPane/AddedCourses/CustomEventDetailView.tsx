import { deleteCustomEvent } from '$actions/AppStoreActions';
import { MapLink } from '$components/buttons/MapLink';
import { CustomEventDialog } from '$components/Calendar/Toolbar/CustomEventDialog/CustomEventDialog';
import { ColorPicker } from '$components/ColorPicker';
import analyticsEnum from '$lib/analytics/analytics';
import buildingCatalogue from '$lib/locations/buildingCatalogue';
import { useScheduleViewSource } from '$lib/schedule/ScheduleViewContext';
import { DEFAULT_CUSTOM_EVENT_COLOR } from '$src/globals';
import AppStore from '$stores/AppStore';
import { useFallbackStore } from '$stores/FallbackStore';
import { useTimeFormatStore } from '$stores/SettingsStore';
import { Delete } from '@mui/icons-material';
import { Card, CardActions, CardContent, CardHeader, IconButton, Skeleton, Tooltip, Typography } from '@mui/material';
import type { RepeatingCustomEvent } from '@packages/antalmanac-types';
import { format, isValid, set } from 'date-fns';

interface CustomEventDetailViewProps {
    customEvent: RepeatingCustomEvent;
    /**
     * Wraps the rendered card in MUI's children-aware Skeleton so the card
     * sizes to its real layout while displaying as a loading placeholder.
     */
    skeleton?: boolean;
}

export function CustomEventDetailView(props: CustomEventDetailViewProps) {
    const { customEvent, skeleton = false } = props;
    const isMilitaryTime = useTimeFormatStore((store) => store.isMilitaryTime);

    const { isReadonly } = useScheduleViewSource();
    const fallbackMode = useFallbackStore((state) => state.fallbackMode);
    const disableActions = fallbackMode || isReadonly;

    const readableDateAndTimeFormat = (start: string, end: string, days: boolean[]) => {
        const baseDate = new Date(2000, 0, 1);
        const startTime = set(baseDate, { hours: parseInt(start.slice(0, 2)), minutes: parseInt(start.slice(3, 5)) });
        const endTime = set(baseDate, { hours: parseInt(end.slice(0, 2)), minutes: parseInt(end.slice(3, 5)) });

        const tryFormatTime = (time: Date) => {
            if (!isValid(time)) {
                return undefined;
            }

            const timeFormat = isMilitaryTime ? 'HH:mm' : 'h:mm a';
            return format(time, timeFormat);
        };

        // Do not display time if the time fields can't be parsed (e.g. empty string in DB).
        const formatTimeString = (startTime: Date, endTime: Date) => {
            const formattedStartTime = tryFormatTime(startTime);
            const formattedEndTime = tryFormatTime(endTime);

            if (formattedStartTime && formattedEndTime) return `${formattedStartTime} — ${formattedEndTime}`;
            if (formattedStartTime) return `Starts ${formattedStartTime}`;
            if (formattedEndTime) return `Ends ${formattedEndTime}`;
            return '';
        };
        const timeString = formatTimeString(startTime, endTime);

        const dayAbbreviations = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const daysString = days.map((includeDate, index) => (includeDate ? dayAbbreviations[index] : '')).join(' ');

        return [timeString, daysString].filter(Boolean).join(' • ');
    };

    const card = (
        <Card>
            <CardHeader
                title={customEvent.title}
                slotProps={{
                    title: {
                        variant: 'subtitle1',
                    },
                }}
                subheader={readableDateAndTimeFormat(customEvent.start, customEvent.end, customEvent.days)}
                sx={{ padding: 1 }}
            />

            <CardContent sx={{ paddingX: 1, paddingY: 0 }}>
                <MapLink
                    buildingId={Number(customEvent.building) || 0}
                    room={(customEvent.building && buildingCatalogue[+customEvent.building]?.name) || ''}
                />
                {customEvent.notes && (
                    <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
                        {customEvent.notes}
                    </Typography>
                )}
            </CardContent>

            {!disableActions && (
                <CardActions disableSpacing={true}>
                    <ColorPicker
                        color={customEvent.color ?? DEFAULT_CUSTOM_EVENT_COLOR}
                        isCustomEvent={true}
                        customEventID={customEvent.customEventID}
                        analyticsCategory={analyticsEnum.addedClasses}
                    />

                    <CustomEventDialog customEvent={customEvent} />

                    <Tooltip title="Delete">
                        <IconButton
                            sx={{ padding: 0.5 }}
                            onClick={() => {
                                deleteCustomEvent(customEvent.customEventID, [AppStore.getCurrentScheduleIndex()]);
                            }}
                        >
                            <Delete fontSize="small" />
                        </IconButton>
                    </Tooltip>
                </CardActions>
            )}
        </Card>
    );

    return skeleton ? (
        <Skeleton variant="rounded" component="div" width="100%" sx={{ pointerEvents: 'none' }}>
            {card}
        </Skeleton>
    ) : (
        card
    );
}
