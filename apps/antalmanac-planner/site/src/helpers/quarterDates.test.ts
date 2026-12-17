import { getTermMismatch, isPastAcademicYear, isUpcomingQuarter, quarterCalendarYear } from './quarterDates';

const nov2026 = new Date(2026, 10, 19);

it('treats academic years before the current one as past', () => {
    expect(isPastAcademicYear(2025, nov2026)).toBe(true);
    expect(isPastAcademicYear(2026, nov2026)).toBe(false);
    expect(isPastAcademicYear(2027, nov2026)).toBe(false);
    // The 2025-26 year is still in progress until September 2026
    expect(isPastAcademicYear(2025, new Date(2026, 7, 31))).toBe(false);
});

it('uses the academic year, so Winter 2027 belongs to the 2026-27 year', () => {
    expect(quarterCalendarYear(2026, 'Fall')).toBe(2026);
    expect(quarterCalendarYear(2026, 'Winter')).toBe(2027);
});

it('is upcoming only before the official first day of instruction', () => {
    expect(isUpcomingQuarter('2026-09-24', new Date(2026, 8, 23))).toBe(true);
    expect(isUpcomingQuarter('2026-09-24', new Date(2026, 8, 24))).toBe(false);
    expect(isUpcomingQuarter('2026-09-24', nov2026)).toBe(false);
});

it('is upcoming when the calendar is not published yet, and not while it is still loading', () => {
    expect(isUpcomingQuarter(null, nov2026)).toBe(true);
    expect(isUpcomingQuarter(undefined, nov2026)).toBe(false);
});

it('ignores a malformed date', () => {
    expect(isUpcomingQuarter('not a date', nov2026)).toBe(false);
});

describe('getTermMismatch', () => {
    it('is undefined when offered in this quarter within the last few years', () => {
        expect(getTermMismatch(['2025 Winter', '2024 Fall'], 'Winter', 2026, nov2026)).toBeUndefined();
    });

    it('names the quarter when offered recently, but not in this quarter', () => {
        expect(getTermMismatch(['2025 Fall', '2025 Spring'], 'Winter', 2026, nov2026)).toBe('Winter');
    });

    it('reports RecentYears when not offered in any recent year', () => {
        expect(getTermMismatch(['2018 Fall'], 'Winter', 2026, nov2026)).toBe('RecentYears');
    });
});
