import {
    type SkeletonBlueprint,
    skeletonBlueprintVariations,
} from '$components/Calendar/Skeleton/skeletonBlueprintVariations';
import type { SkeletonEvent } from '$components/Calendar/types';
import { getLocalStorageSkeletonBlueprint } from '$lib/localStorage';
import { CALENDAR_BASE_DATE } from '$stores/calendarizeHelpers';

function blueprintToSkeletonEvent(blueprint: SkeletonBlueprint, color: string): SkeletonEvent {
    const start = new Date(CALENDAR_BASE_DATE);
    start.setDate(start.getDate() + blueprint.dayOffset);
    start.setHours(blueprint.startHour, blueprint.startMinute, 0, 0);

    const end = new Date(start);
    end.setHours(blueprint.endHour, blueprint.endMinute, 0, 0);

    return {
        color,
        start,
        end,
        title: '',
        eventKind: 'skeleton',
    };
}

export function createSkeletonEvents(color: string): SkeletonEvent[] {
    const savedDataString = getLocalStorageSkeletonBlueprint();

    let skeletonBlueprints: SkeletonBlueprint[] | null = null;

    if (savedDataString) {
        const parsedData = JSON.parse(savedDataString);
        if (Array.isArray(parsedData) && parsedData.length > 0) {
            skeletonBlueprints = parsedData;
        }
    }

    if (skeletonBlueprints) {
        return skeletonBlueprints.map((blueprint) => blueprintToSkeletonEvent(blueprint, color));
    }

    const randomIndex = Math.floor(Math.random() * skeletonBlueprintVariations.length);
    const fallbackBlueprints = skeletonBlueprintVariations[randomIndex];

    return fallbackBlueprints.map((blueprint) => blueprintToSkeletonEvent(blueprint, color));
}
