import { getTermByShortName, getTermByYearAndQuarter, termData } from '$lib/term';
import type { AATerm } from '@packages/antalmanac-types';
import type { EnrollmentHistoryEntry } from '@packages/anteater-api/types';

const ENROLLMENT_HISTORY_START = new Date(2021, 6, 29);

export interface EnrollmentHistory {
    term: AATerm;
    department: EnrollmentHistoryEntry['department'];
    courseNumber: EnrollmentHistoryEntry['courseNumber'];
    sectionCode: EnrollmentHistoryEntry['sectionCode'];
    days: EnrollmentHistoryDay[];
    instructors: EnrollmentHistoryEntry['instructors'];
}

export interface EnrollmentHistoryDay {
    date: string;
    totalEnrolled: number;
    maxCapacity: number;
    waitlist: number | null;
}

const termShortNames = termData.map((term) => term.shortName);

export function parseAndSortEnrollmentHistory(res: EnrollmentHistoryEntry[]): EnrollmentHistory[] {
    const parsed: EnrollmentHistory[] = res.flatMap((entry) => {
        const term = getTermByYearAndQuarter(entry.year, entry.quarter);
        if (!term) {
            return [];
        }

        return {
            term,
            department: entry.department,
            courseNumber: entry.courseNumber,
            sectionCode: entry.sectionCode,
            instructors: entry.instructors,
            days: entry.dates.map((dateString, i) => ({
                date: new Date(dateString).toLocaleDateString(),
                totalEnrolled: Number(entry.totalEnrolledHistory[i]),
                maxCapacity: Number(entry.maxCapacityHistory[i]),
                waitlist: entry.waitlistHistory[i] === '-1' ? null : Number(entry.waitlistHistory[i]),
            })),
        };
    });

    return parsed.sort((a, b) => {
        return termShortNames.indexOf(b.term.shortName) - termShortNames.indexOf(a.term.shortName);
    });
}

export function sortOldestTermsFirst(shortNames: string[]): AATerm[] {
    return shortNames
        .map(getTermByShortName)
        .filter((t): t is AATerm => t !== undefined)
        .filter((t) => t.finalsEnd >= ENROLLMENT_HISTORY_START)
        .sort((a, b) => termShortNames.indexOf(b.shortName) - termShortNames.indexOf(a.shortName));
}
