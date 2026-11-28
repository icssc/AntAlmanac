import {
    COURSE_RENAMES_BY_CURRENT,
    COURSE_RENAMES_BY_PREVIOUS,
    type CourseRename,
    type CourseRenameKey,
} from '$lib/renames/renames';
import type { AggregateGrades } from '@packages/anteater-api/types';
import { buildCourseId } from '@packages/anteater-api/utils';
import type { CourseGradeDistribution } from '@packages/anteater-api/types';

export function getCourseRenameByCurrentId(deptCode: string, courseNumber: string): CourseRename | undefined {
    return COURSE_RENAMES_BY_CURRENT.get(buildCourseId(deptCode, courseNumber));
}

export function getCourseRenameByPreviousId(deptCode: string, courseNumber: string): CourseRename | undefined {
    return COURSE_RENAMES_BY_PREVIOUS.get(buildCourseId(deptCode, courseNumber));
}

function* iterateRenameChain(deptCode: string, courseNumber: string): Generator<CourseRename> {
    let current: CourseRenameKey = {
        deptCode,
        courseNumber,
        courseId: buildCourseId(deptCode, courseNumber),
    };

    let entry = COURSE_RENAMES_BY_CURRENT.get(current.courseId);
    const seenCourseIds = new Set<string>();

    while (entry && !seenCourseIds.has(current.courseId)) {
        seenCourseIds.add(current.courseId);
        yield entry;
        current = entry.previously;
        entry = COURSE_RENAMES_BY_CURRENT.get(current.courseId);
    }
}

export function getRenamedCoursesIdentifiers(deptCode: string, courseNumber: string): CourseRenameKey[] {
    const identifiers: CourseRenameKey[] = [
        { deptCode, courseNumber, courseId: buildCourseId(deptCode, courseNumber) },
    ];

    for (const entry of iterateRenameChain(deptCode, courseNumber)) {
        identifiers.push(entry.previously);
    }

    return identifiers;
}

export function getRenamedCoursesLabel(deptCode: string, courseNumber: string): string | null {
    const parts: string[] = [];

    for (const entry of iterateRenameChain(deptCode, courseNumber)) {
        parts.push(`${entry.previously.deptCode} ${entry.previously.courseNumber} (before ${entry.effectiveYear})`);
    }

    return parts.length > 0 ? `Previously ${parts.join(', ')}` : null;
}

export function getLatestRenamedCourseIdentifier(deptCode: string, courseNumber: string): CourseRenameKey {
    let current = {
        deptCode,
        courseNumber,
        courseId: buildCourseId(deptCode, courseNumber),
    };

    let entry = COURSE_RENAMES_BY_PREVIOUS.get(current.courseId);
    const seenCourseIds = new Set<string>();

    while (entry && !seenCourseIds.has(current.courseId)) {
        seenCourseIds.add(current.courseId);
        current = entry.current;
        entry = COURSE_RENAMES_BY_PREVIOUS.get(current.courseId);
    }

    return current;
}

type GradeCountKey = Exclude<keyof Distribution, 'averageGPA' | 'department' | 'courseNumber'>;

export function isGradeDistributionKeyCount(key: string): key is GradeCountKey {
    return key !== 'averageGPA' && key !== 'department' && key !== 'courseNumber';
}

export function mergeAggregateGrades(
    results: [NonNullable<CourseGradeDistribution>, ...NonNullable<CourseGradeDistribution>[]]
): NonNullable<CourseGradeDistribution> {
    if (results.length === 1) return results[0];

    const countKeys = Object.keys(results[0]).filter(isGradeDistributionKeyCount);

    const { averageGPA: _firstAverageGpa, ...mergedCounts } = results[0];
    for (const key of countKeys) {
        mergedCounts[key] = results.reduce((sum, r) => sum + r[key], 0);
    }

    let weightedGpaSum = 0;
    let weightedGpaCount = 0;
    for (const r of results) {
        const gpa = r.averageGPA;
        if (gpa == null) continue;
        const count = countKeys.reduce((sum, key) => sum + r[key], 0);
        weightedGpaSum += gpa * count;
        weightedGpaCount += count;
    }

    const averageGPA = weightedGpaCount > 0 ? weightedGpaSum / weightedGpaCount : null;

    return {
        ...mergedCounts,
        averageGPA,
    };
}
