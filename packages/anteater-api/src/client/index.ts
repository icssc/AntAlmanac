import type {
    AggregateGrades,
    AggregateGradesByOffering,
    CalendarAllAPIResult,
    Course,
    CourseGradeDistribution,
    CoursesBatchAPIResult,
    CoursesFilteredAPIResult,
    EnrollmentHistory,
    WebsocAPIDepartmentsResponse,
    WebsocAPIResponse,
    WebsocSyllabiResponse,
    WebsocTerm,
} from '@packages/anteater-api/types';

import {
    type AggregateGradesByCourseData,
    type AggregateGradesByOfferingData,
    type AggregateGradesData,
    type CoursesByFiltersData,
    type EnrollmentHistoryData,
    type WebsocData,
    type WebsocDepartmentsData,
    type WebsocSyllabiData,
    aggregateGrades,
    aggregateGradesByCourse,
    aggregateGradesByOffering,
    allCalendarTerms,
    batchCourses,
    courseById,
    coursesByFilters,
    enrollmentHistory,
    websoc,
    websocDepartments,
    websocSyllabi,
    websocTerms,
} from '../types/generated/anteater-api-types';
import { createConfig } from '../types/generated/anteater-api-types/client';
import { createClient as createApiClient } from '../types/generated/anteater-api-types/client/client.gen';

export class AAPIError extends Error {
    constructor(
        message: string,
        public readonly status?: number
    ) {
        super(message);
        this.name = 'AAPIError';
    }
}

const DEFAULT_BASE_URL = 'https://anteaterapi.com';
const ORIGIN = 'https://antalmanac.com';

export interface AAPIClientOptions {
    apiKey?: string;
}

function getAapiError(error: { message: string } | undefined, response: Response | undefined) {
    return new AAPIError(error ? JSON.stringify(error) : 'Received empty response', response?.status);
}

export function createClient({ apiKey }: AAPIClientOptions = {}) {
    const baseUrl = process.env.ANTEATER_API_URL || DEFAULT_BASE_URL;
    const config = createConfig({
        baseUrl: baseUrl,
    });
    config.headers = { ...config.headers, Origin: ORIGIN, ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}) };
    const client = createApiClient(config);

    const getApiParams = <T>(params: T) => {
        return {
            client,
            ...params,
        };
    };

    return {
        websoc: {
            async query(params: WebsocData['query']): Promise<WebsocAPIResponse> {
                const { data, error, response } = await websoc(getApiParams({ query: params }));
                if (error || !data) {
                    throw getAapiError(error, response);
                }
                return data.data;
            },

            async getSyllabi(params: WebsocSyllabiData['query']): Promise<WebsocSyllabiResponse> {
                const { data, error, response } = await websocSyllabi(getApiParams({ query: params }));
                if (error || !data) {
                    throw getAapiError(error, response);
                }
                return data.data;
            },

            async getTerms(): Promise<WebsocTerm[]> {
                const { data, error, response } = await websocTerms(getApiParams({}));
                if (error || !data) {
                    throw getAapiError(error, response);
                }
                return data.data;
            },

            async getDepartments(params?: WebsocDepartmentsData['query']): Promise<WebsocAPIDepartmentsResponse> {
                const { data, error, response } = await websocDepartments(getApiParams({ query: params }));
                if (error || !data) {
                    throw getAapiError(error, response);
                }
                return data.data;
            },
        },

        courses: {
            async get(id: string): Promise<Course> {
                const { data, error, response } = await courseById(getApiParams({ path: { id } }));
                if (error || !data) {
                    throw getAapiError(error, response);
                }
                return data.data;
            },

            async getBatch(ids: string[]): Promise<CoursesBatchAPIResult['data']> {
                const { data, error, response } = await batchCourses(getApiParams({ query: { ids: ids.join(',') } }));
                if (error || !data) {
                    throw getAapiError(error, response);
                }
                return data.data;
            },

            async list(params: NonNullable<CoursesByFiltersData['query']>): Promise<CoursesFilteredAPIResult['data']> {
                const { data, error, response } = await coursesByFilters(getApiParams({ query: params }));
                if (error || !data) {
                    throw getAapiError(error, response);
                }
                return data.data;
            },
        },

        grades: {
            async aggregate(params: AggregateGradesData['query']): Promise<AggregateGrades> {
                const { data, error, response } = await aggregateGrades(getApiParams({ query: params }));
                if (error || !data) {
                    throw getAapiError(error, response);
                }
                return data.data;
            },

            async aggregateByOffering(
                params: AggregateGradesByOfferingData['query']
            ): Promise<AggregateGradesByOffering> {
                const { data, error, response } = await aggregateGradesByOffering(getApiParams({ query: params }));
                if (error || !data) {
                    throw getAapiError(error, response);
                }
                return data.data;
            },

            async aggregateBySingleCourse(
                params: AggregateGradesByCourseData['query']
            ): Promise<CourseGradeDistribution | null> {
                const { data, error, response } = await aggregateGradesByCourse(
                    getApiParams({
                        query: params,
                    })
                );
                if (error || !data) {
                    throw getAapiError(error, response);
                }
                return data.data[0] ?? null;
            },
        },

        enrollmentHistory: {
            async get(params: EnrollmentHistoryData['query']): Promise<EnrollmentHistory> {
                const { data, error, response } = await enrollmentHistory(getApiParams({ query: params }));
                if (error || !data) {
                    throw getAapiError(error, response);
                }
                return data.data;
            },
        },

        calendar: {
            async all(): Promise<CalendarAllAPIResult['data']> {
                const { data, error, response } = await allCalendarTerms(getApiParams({}));
                if (error || !data) {
                    throw getAapiError(error, response);
                }
                return data.data;
            },
        },

        // GraphQL is not in the OpenAPI spec; implemented with raw fetch
        async graphql<T>(query: string): Promise<T> {
            const res = await fetch(`${baseUrl}/v2/graphql`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    Origin: ORIGIN,
                    ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
                },
                body: JSON.stringify({ query }),
            });

            if (!res.ok) {
                const text = await res.text();
                throw new AAPIError(`GraphQL request failed: ${text}`, res.status);
            }

            return (await res.json()) as T;
        },
    };
}

export type AAPIClient = ReturnType<typeof createClient>;
