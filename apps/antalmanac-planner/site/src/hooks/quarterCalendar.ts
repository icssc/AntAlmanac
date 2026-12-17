import { useEffect, useState } from 'react';

import { quarterCalendarYear } from '../helpers/quarterDates';
import trpc from '../trpc';

// Instruction start dates are fixed once published, so each term is only ever fetched once per page load
const instructionStarts = new Map<string, Promise<string | null | undefined>>();

/** The term's first day of instruction, null if its calendar isn't published, or undefined if the request failed */
function loadInstructionStart(year: string, quarter: string): Promise<string | null | undefined> {
    const key = `${year} ${quarter}`;
    let pending = instructionStarts.get(key);
    if (!pending) {
        pending = trpc.schedule.quarterCalendar
            .query({ year, quarter })
            .then((res) => res?.instructionStart ?? null)
            .catch(() => {
                // Only a published (or confirmed unpublished) calendar is cached; a failed request can be retried
                instructionStarts.delete(key);
                return undefined;
            });
        instructionStarts.set(key, pending);
    }
    return pending;
}

/**
 * The official first day of instruction (YYYY-MM-DD) for a quarter of the academic year starting in `startYear`.
 * Only requested while `enabled`. Undefined until loaded or if the request failed, null if the calendar isn't published.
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
