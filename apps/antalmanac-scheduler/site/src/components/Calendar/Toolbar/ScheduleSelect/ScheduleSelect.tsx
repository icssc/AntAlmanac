import { CopyScheduleButton } from '$components/buttons/Copy';
import { AddScheduleButton } from '$components/Calendar/Toolbar/ScheduleSelect/schedule-select-buttons/AddScheduleButton';
import { DeleteScheduleButton } from '$components/Calendar/Toolbar/ScheduleSelect/schedule-select-buttons/DeleteScheduleButton';
import { RenameScheduleButton } from '$components/Calendar/Toolbar/ScheduleSelect/schedule-select-buttons/RenameScheduleButton';
import { SortableList } from '$components/drag-and-drop/SortableList';
import analyticsEnum, { logAnalytics } from '$lib/analytics/analytics';
import { useScheduleViewSource } from '$lib/schedule/ScheduleViewContext';
import type { ScheduleViewSource } from '$lib/schedule/ScheduleViewSource';
import AppStore from '$stores/AppStore';
import { useFallbackStore } from '$stores/FallbackStore';
import { ArrowDropDown as ArrowDropDownIcon } from '@mui/icons-material';
import { Box, Button, Popover, Tooltip, Typography, useTheme } from '@mui/material';
import { usePostHog } from 'posthog-js/react';
import { type MouseEvent, useCallback, useEffect, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';

// TODO: maybe these widths should be dynamic based on i.e. the viewport width?
const scheduleSelectButtonMinWidth = 100;
const scheduleSelectButtonMaxWidth = 150;

type ScheduleItem = {
    id: string;
    name: string;
};

const getScheduleItemId = (item: ScheduleItem) => item.id;

/**
 * Ids follow the schedule (not its index) so dnd-kit's drop animation and focus land on the moved item.
 */
function getScheduleItems(scheduleSource: ScheduleViewSource): ScheduleItem[] {
    return scheduleSource.getScheduleNames().map((name, index) => ({
        id: scheduleSource.schedule.getScheduleId(index) ?? String(index),
        name,
    }));
}

function getFallbackScheduleItems(scheduleNames: string[]): ScheduleItem[] {
    return scheduleNames.map((name, index) => ({ id: `fallback-${index}`, name }));
}

/**
 * Simulates an HTML select element using a popover.
 *
 * Can select a schedule, and also control schedule settings with buttons.
 */
export function SelectSchedulePopover() {
    const theme = useTheme();
    const [anchorEl, setAnchorEl] = useState<HTMLButtonElement | null>(null);
    const scheduleSource = useScheduleViewSource();
    const { isReadonly } = scheduleSource;
    const [currentScheduleIndex, setCurrentScheduleIndex] = useState(() => scheduleSource.getCurrentScheduleIndex());
    const [scheduleMapping, setScheduleMapping] = useState(() => getScheduleItems(scheduleSource));
    const { fallbackMode, getFallbackScheduleNames } = useFallbackStore(
        useShallow((store) => ({
            fallbackMode: store.fallbackMode,
            getFallbackScheduleNames: store.getFallbackScheduleNames,
        }))
    );
    const fallbackScheduleMapping = getFallbackScheduleItems(getFallbackScheduleNames());

    const postHog = usePostHog();

    const handleClick = useCallback((event: MouseEvent<HTMLButtonElement>) => {
        setAnchorEl(event.currentTarget);
    }, []);

    const handleClose = useCallback(() => {
        setAnchorEl(null);
    }, []);

    const handleChangeSchedule = (index: number) => {
        logAnalytics(postHog, {
            category: analyticsEnum.calendar,
            action: analyticsEnum.calendar.actions.CHANGE_SCHEDULE,
        });
        scheduleSource.changeCurrentSchedule(index);
    };

    const handleSortableListChange = (_schedules: ScheduleItem[], activeIndex: number, overIndex: number) => {
        if (isReadonly) {
            return;
        }
        AppStore.reorderSchedule(activeIndex, overIndex);
    };

    useEffect(() => {
        const syncScheduleIndex = () => {
            setCurrentScheduleIndex(scheduleSource.getCurrentScheduleIndex());
        };

        syncScheduleIndex();

        return scheduleSource.subscribe(syncScheduleIndex, ['currentScheduleIndexChange']);
    }, [scheduleSource]);

    useEffect(() => {
        const syncScheduleNames = () => {
            setScheduleMapping(getScheduleItems(scheduleSource));
        };

        syncScheduleNames();

        return scheduleSource.subscribe(syncScheduleNames, ['scheduleNamesChange']);
    }, [scheduleSource]);

    const scheduleMappingToUse = fallbackMode ? fallbackScheduleMapping : scheduleMapping;

    return (
        <Box>
            <Tooltip
                title={scheduleMappingToUse[currentScheduleIndex]?.name}
                enterDelay={200}
                slotProps={{
                    popper: {
                        modifiers: [
                            {
                                name: 'offset',
                                options: {
                                    offset: [-2, -10],
                                },
                            },
                        ],
                    },
                }}
                placement="bottom-start"
                disableInteractive
            >
                <Button
                    size="small"
                    color="inherit"
                    variant="outlined"
                    onClick={handleClick}
                    sx={{
                        minWidth: scheduleSelectButtonMinWidth,
                        maxWidth: scheduleSelectButtonMaxWidth,
                        justifyContent: 'space-between',
                    }}
                >
                    <Typography whiteSpace="nowrap" textOverflow="ellipsis" overflow="hidden" textTransform="none">
                        {scheduleMappingToUse[currentScheduleIndex]?.name || null}
                    </Typography>
                    <ArrowDropDownIcon />
                </Button>
            </Tooltip>

            <Popover
                open={anchorEl !== null}
                anchorEl={anchorEl}
                onClose={handleClose}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
            >
                <Box padding={1}>
                    <SortableList
                        items={scheduleMappingToUse}
                        getItemId={getScheduleItemId}
                        onChange={handleSortableListChange}
                        renderItem={(item, index) => {
                            return (
                                <SortableList.Item id={item.id}>
                                    <Box
                                        sx={{
                                            display: 'flex',
                                            gap: 1,
                                            justifyContent: 'space-between',
                                            alignItems: 'center',
                                            flexGrow: 1,
                                        }}
                                    >
                                        <SortableList.DragHandle disabled={fallbackMode || isReadonly} />
                                        <Box flexGrow={1}>
                                            <Tooltip
                                                title={item.name}
                                                enterDelay={200}
                                                slotProps={{
                                                    popper: {
                                                        modifiers: [
                                                            {
                                                                name: 'offset',
                                                                options: {
                                                                    offset: [-2, -10],
                                                                },
                                                            },
                                                        ],
                                                    },
                                                }}
                                                placement="bottom-start"
                                                disableInteractive
                                            >
                                                <Button
                                                    color="inherit"
                                                    sx={{
                                                        minWidth: scheduleSelectButtonMinWidth,
                                                        maxWidth: scheduleSelectButtonMaxWidth,
                                                        width: '100%',
                                                        display: 'flex',
                                                        justifyContent: 'flex-start',
                                                        background:
                                                            index === currentScheduleIndex
                                                                ? theme.vars.palette.action.selected
                                                                : undefined,
                                                    }}
                                                    onClick={() => handleChangeSchedule(index)}
                                                >
                                                    <Typography
                                                        overflow="hidden"
                                                        whiteSpace="nowrap"
                                                        textTransform="none"
                                                        textOverflow="ellipsis"
                                                    >
                                                        {item.name}
                                                    </Typography>
                                                </Button>
                                            </Tooltip>
                                        </Box>

                                        {!isReadonly && (
                                            <Box display="flex" alignItems="center" gap={0.5}>
                                                <CopyScheduleButton index={index} />
                                                <RenameScheduleButton index={index} />
                                                <DeleteScheduleButton index={index} />
                                            </Box>
                                        )}
                                    </Box>
                                </SortableList.Item>
                            );
                        }}
                    />
                    {!isReadonly && (
                        <>
                            <Box marginY={1} />
                            <AddScheduleButton />
                        </>
                    )}
                </Box>
            </Popover>
        </Box>
    );
}
