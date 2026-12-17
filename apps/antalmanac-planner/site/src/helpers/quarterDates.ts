import type { QuarterName } from '@peterportal/types';

/** The calendar year a quarter of the academic year starting in `startYear` falls in */
export const quarterCalendarYear = (startYear: number, quarterName: string) =>
    quarterName === 'Fall' ? startYear : startYear + 1;

/** The start year of the academic year in progress (academic years start in September) */
const currentAcademicStartYear = (now: Date) => (now.getMonth() >= 8 ? now.getFullYear() : now.getFullYear() - 1);

/** Whether every quarter of the academic year starting in `startYear` has already ended */
export const isPastAcademicYear = (startYear: number, now: Date = new Date()) =>
    startYear < currentAcademicStartYear(now);

/** Parses a YYYY-MM-DD date as the start of that day in local time */
function parseDay(day: string): Date | null {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
    return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : null;
}

/**
 * Whether a quarter has not started yet, given its official first day of instruction (YYYY-MM-DD): undefined while
 * that is loading or if it couldn't be loaded (treated as not upcoming), or null when its calendar isn't published
 * yet (so it's upcoming).
 */
export function isUpcomingQuarter(instructionStart: string | null | undefined, now: Date = new Date()): boolean {
    if (instructionStart === undefined) return false;
    if (instructionStart === null) return true;
    const start = parseDay(instructionStart);
    return !!start && now < start;
}

const searchPrevYears = 2;

/**
 * Whether a course was not offered in this quarter during the last few years: 'RecentYears' if it hasn't been offered
 * in any quarter recently, the quarter name if it just wasn't offered in this one, or undefined if it was.
 */
export function getTermMismatch(
    terms: string[],
    quarterName: QuarterName,
    startYear: number,
    now: Date = new Date()
): QuarterName | 'RecentYears' | undefined {
    const useYear = Math.min(currentAcademicStartYear(now), startYear);
    const termYear = quarterName === 'Fall' ? useYear : useYear + 1;
    for (let i = 0; i <= searchPrevYears; i++) {
        if (terms.includes(`${termYear - i} ${quarterName}`)) return undefined;
    }
    const offeredRecently = terms.some((term) => {
        for (let i = 0; i <= searchPrevYears; i++) {
            if (term.startsWith(`${termYear - i} `)) return true;
        }
        return false;
    });
    return offeredRecently ? quarterName : 'RecentYears';
}
