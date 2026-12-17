import { SavedRoadmap } from '@peterportal/types';

const snapshotKey = 'planner-account-roadmap-snapshot-v1';

// The last account roadmap from the server, shown until the server responds. Cleared on save.
export function readRoadmapSnapshot(userKey: string): SavedRoadmap | null {
    try {
        const snapshot = JSON.parse(localStorage.getItem(snapshotKey) ?? 'null');
        if (snapshot?.userKey === userKey && Array.isArray(snapshot.roadmap?.planners)) return snapshot.roadmap;
    } catch {
        // Ignore unavailable or corrupt storage
    }
    return null;
}

export function writeRoadmapSnapshot(userKey: string, roadmap: SavedRoadmap) {
    try {
        localStorage.setItem(snapshotKey, JSON.stringify({ userKey, roadmap }));
    } catch {
        // Storage may be full or disabled
    }
}

export function clearRoadmapSnapshot() {
    try {
        localStorage.removeItem(snapshotKey);
    } catch {
        // ignore
    }
}
