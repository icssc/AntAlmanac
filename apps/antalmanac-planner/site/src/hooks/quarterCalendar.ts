import { useEffect, useState } from 'react';

import { quarterCalendarYear } from '../helpers/quarterDates';
import trpc from '../trpc';

// Start dates don't change once published, so fetch each term once
const instructionStarts = new Map<string, Promise<string | null | undefined>>();

/** Null if the term's calendar isn't published, undefined if the request failed */
function loadInstructionStart(year: string, quarter: string): Promise<string | null | undefined> {
    const key = `${year} ${quarter}`;
    let pending = instructionStarts.get(key);
    if (!pending) {
        pending = trpc.schedule.quarterCalendar
            .query({ year, quarter })
            .then((res) => res?.instructionStart ?? null)
            .catch(() => {
                // Allow retrying
                instructionStarts.delete(key);
                return undefined;
            });
        instructionStarts.set(key, pending);
    }
    return pending;
}

/**
 * First day of instruction (YYYY-MM-DD) for a quarter, requested only while `enabled`. Undefined while loading or if the
 * request failed, null if the calendar isn't published.
 */
export function useInstructionStart(startYear: number, quarterName: string, enabled: boolean) {
    const [result, setResult] = useState<{ key: string; start: string | null | undefined } | null>(null);
    const year = String(quarterCalendarYear(startYear, quarterName));
    const key = `${year} ${quarterName}`;

    useEffect(() => {
        if (!enabled) return;
        let cancelled = false;
        loadInstructionStart(year, quarterName).then((start) => {
            if (!cancelled) setResult({ key, start });
        });
        return () => {
            cancelled = true;
        };
    }, [enabled, year, quarterName, key]);

    return result?.key === key ? result.start : undefined;
}
