import { aapiClient, aapiProcedure } from '$backend/lib/aapi';
import { router } from '$backend/trpc';
import { getRenamedCoursesIdentifiers } from '$lib/renames/utils';
import { QuarterSchema, WebsocSectionTypeSchema } from '@packages/antalmanac-types';
import { AAPIError } from '@packages/anteater-api/client';
import type { EnrollmentHistoryEntry, WebsocSectionType } from '@packages/anteater-api/types';
import { z } from 'zod';

async function findFirstSectionCode(
    department: string,
    courseNumber: string,
    sectionType: WebsocSectionType,
    year: string,
    quarter: z.infer<typeof QuarterSchema>
): Promise<string | undefined> {
    const res = await aapiClient.websoc.query({ year, quarter, department, courseNumber, sectionType });
    const sections = res.schools
        .flatMap((school) => school.departments)
        .flatMap((dept) => dept.courses)
        .flatMap((course) => course.sections);
    return sections.find((s) => !s.isCancelled)?.sectionCode;
}

const enrollHistRouter = router({
    get: aapiProcedure
        .input(
            z.object({
                department: z.string(),
                courseNumber: z.string(),
                sectionType: WebsocSectionTypeSchema,
                year: z.string(),
                quarter: QuarterSchema,
                sectionCode: z.string().optional(),
            })
        )
        .query(async ({ input }): Promise<EnrollmentHistoryEntry[]> => {
            const { department, courseNumber, sectionType, year, quarter, sectionCode } = input;
            const identifiers = getRenamedCoursesIdentifiers(department, courseNumber);

            for (const ci of identifiers) {
                const code =
                    sectionCode ??
                    (await findFirstSectionCode(ci.deptCode, ci.courseNumber, sectionType, year, quarter));
                if (!code) {
                    continue;
                }

                const results = await aapiClient.enrollmentHistory.get({
                    department: ci.deptCode,
                    courseNumber: ci.courseNumber,
                    sectionType,
                    year,
                    quarter,
                    sectionCode: code,
                });

                // FIXME: remove this filter once the API stops returning entries with empty date arrays
                const withDates = results.filter((x: EnrollmentHistoryEntry) => x.dates.length);
                if (withDates.length) {
                    return withDates;
                }
            }

            return [];
        }),

    terms: aapiProcedure
        .input(
            z.object({
                department: z.string(),
                courseNumber: z.string(),
            })
        )
        .query(async ({ input }): Promise<string[]> => {
            const { department, courseNumber } = input;
            const identifiers = getRenamedCoursesIdentifiers(department, courseNumber);
            const terms = await Promise.all(
                identifiers.map(({ courseId }) =>
                    aapiClient.courses.get(courseId).then(
                        (c) => c.terms,
                        (e) => {
                            if (e instanceof AAPIError && e.status === 404) return [];
                            throw e;
                        }
                    )
                )
            );
            return [...new Set(terms.flat())];
        }),
});

export default enrollHistRouter;
