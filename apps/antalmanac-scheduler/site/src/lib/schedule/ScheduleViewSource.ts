import type { CalendarEvent, CourseEvent, CustomEvent } from '$components/Calendar/types';
import type { Schedules } from '$stores/Schedules';
import type { RepeatingCustomEvent } from '@packages/antalmanac-types';

export type ScheduleViewScope = 'home' | 'friend';

export const SCHEDULE_VIEW_EVENTS = [
    'addedCoursesChange',
    'customEventsChange',
    'colorChange',
    'currentScheduleIndexChange',
    'scheduleNamesChange',
    'scheduleNotesChange',
] as const;

export type ScheduleViewEvent = (typeof SCHEDULE_VIEW_EVENTS)[number];

/**
 * The schedule data that schedule UI reads from.
 * AppStore implements this for the user's own schedules; a read-only friend source is planned.
 */
export interface ScheduleViewSource {
    readonly scope: ScheduleViewScope;

    /** When true, UI must not mutate schedule data or call home-only actions (quick search, delete, etc.). */
    readonly readonly: boolean;

    /** When false, all calendar events are shown regardless of the hidden-course map. */
    readonly appliesCourseVisibility: boolean;

    readonly schedule: Schedules;

    getScheduleNames(): string[];
    getCurrentScheduleIndex(): number;
    getCurrentScheduleId(): string;
    getEventsInCalendar(): CalendarEvent[];
    getFinalEventsInCalendar(): CourseEvent[];
    getCourseEventsInCalendar(): CourseEvent[];
    getCustomEventsInCalendar(): CustomEvent[];
    getCurrentScheduleNote(): string;
    getCurrentCustomEvents(): RepeatingCustomEvent[];

    changeCurrentSchedule(index: number): void;

    /**
     * Subscribe to changes in this source. Returns an unsubscribe function.
     *
     * Pass `events` to avoid unneeded work: e.g. `scheduleNotesChange` fires on every keystroke in the notes box.
     */
    subscribe(onChange: () => void, events?: readonly ScheduleViewEvent[]): () => void;
}
