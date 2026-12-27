import type { CalendarEvent, CourseEvent } from '$components/Calendar/types';
import type { Schedules } from '$stores/Schedules';
import type { RepeatingCustomEvent, Schedule } from '@packages/antalmanac-types';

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

    /** When true, UI must not mutate schedule data (delete, recolor, reorder, etc.). */
    readonly isReadonly: boolean;

    /** When false, all calendar events are shown regardless of the hidden-course map. */
    readonly appliesCourseVisibility: boolean;

    /** Full schedule data, for lookups the methods below don't cover. Don't mutate */
    readonly schedule: Schedules;

    getScheduleNames(): string[];
    getScheduleId(index: number): string;
    getCurrentScheduleIndex(): number;
    getCurrentScheduleId(): string;
    getEventsInCalendar(): CalendarEvent[];
    getFinalEventsInCalendar(): CourseEvent[];
    getCourseEventsInCalendar(): CourseEvent[];
    getCurrentScheduleNote(): string;
    getCurrentCustomEvents(): RepeatingCustomEvent[];
    getCurrentCourses(): Schedule['courses'];
    getAddedSectionCodes(): Set<string>;

    changeCurrentSchedule(index: number): void;

    /**
     * Subscribe to changes in this source. Returns an unsubscribe function.
     *
     * Pass `events` to avoid unneeded work.
     */
    subscribe(onChange: () => void, events?: readonly ScheduleViewEvent[]): () => void;
}
