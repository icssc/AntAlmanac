'use client';

import type { ScheduleViewSource } from '$lib/schedule/ScheduleViewSource';
import { type ReactNode, createContext, useContext } from 'react';

const ScheduleViewContext = createContext<ScheduleViewSource | null>(null);

export function ScheduleViewProvider({ source, children }: { source: ScheduleViewSource; children: ReactNode }) {
    return <ScheduleViewContext.Provider value={source}>{children}</ScheduleViewContext.Provider>;
}

export function useScheduleViewSource(): ScheduleViewSource {
    const source = useContext(ScheduleViewContext);
    if (!source) {
        throw new Error('useScheduleViewSource must be used within a ScheduleViewProvider');
    }
    return source;
}
