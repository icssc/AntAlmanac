import { SectionTablePopoverSubheader } from '$components/RightPane/SectionTable/SectionTablePopover/SectionTablePopoverSubheader';
import { useIsMobile } from '$hooks/useIsMobile';
import { trpcReact } from '$lib/api/trpc';
import { parseAndSortEnrollmentHistory, sortOldestTermsFirst } from '$lib/enrollmentHistory';
import { getRenamedCoursesLabel } from '$lib/renames/utils';
import { canTermEnrollmentChange } from '$lib/termHelpers';
import { ArrowBack, ArrowForward } from '@mui/icons-material';
import { Box, Card, CardContent, CardHeader, IconButton, Skeleton, Tooltip, Typography } from '@mui/material';
import type { AATerm } from '@packages/antalmanac-types';
import type { WebsocSectionType } from '@packages/anteater-api/types';
import { useQuery } from '@tanstack/react-query';
import dynamic from 'next/dynamic';
import { useMemo, useState } from 'react';

const EnrollmentHistoryPopoverChart = dynamic(
    () => import('./EnrollmentHistoryPopoverChart').then((m) => ({ default: m.EnrollmentHistoryPopoverChart })),
    {
        ssr: false,
        loading: () => <Skeleton variant="rectangular" animation="wave" height="100%" width="100%" />,
    }
);

const TERMS_TO_LOAD_AHEAD = 3;

interface EnrollmentHistoryPopoverProps {
    sectionType: WebsocSectionType;
    department: string;
    courseNumber: string;
    term: AATerm;
    sectionCode: string;
}

export function EnrollmentHistoryPopover({
    sectionType,
    department,
    courseNumber,
    term,
    sectionCode,
}: EnrollmentHistoryPopoverProps) {
    const predecessorLabel = getRenamedCoursesLabel(department, courseNumber);

    const { data: sortedTerms, isPlaceholderData: isTermsLoading } = trpcReact.enrollHist.terms.useQuery(
        { department, courseNumber },
        { select: sortOldestTermsFirst, placeholderData: [] }
    );

    const [selectedTerm, setSelectedTerm] = useState(term);

    const isClickedTerm = selectedTerm.shortName === term.shortName;
    const {
        data: enrollmentHistory,
        isLoading: loading,
        isError,
    } = trpcReact.enrollHist.get.useQuery(
        {
            department,
            courseNumber,
            sectionType,
            year: selectedTerm.year,
            quarter: selectedTerm.quarter,
            sectionCode: isClickedTerm ? sectionCode : undefined,
        },
        {
            select: parseAndSortEnrollmentHistory,
            staleTime: canTermEnrollmentChange(selectedTerm) ? undefined : Infinity,
        }
    );

    const isMobile = useIsMobile();

    const width = isMobile ? 280 : 400;
    const height = isMobile ? 180 : 240;

    const activeGraphIndex = useMemo(() => {
        const i = enrollmentHistory?.findIndex((e) => e.sectionCode === sectionCode) ?? -1;
        return i >= 0 ? i : 0;
    }, [enrollmentHistory, sectionCode]);

    const title = `${department} ${courseNumber}`;
    const currEnrollmentHistory = enrollmentHistory?.at(activeGraphIndex);
    const subheader =
        currEnrollmentHistory != null
            ? `${currEnrollmentHistory.term.shortName} | ${sectionType} | ${currEnrollmentHistory.sectionCode}`
            : `${selectedTerm.shortName} | ${sectionType}`;

    const termIndex = sortedTerms?.findIndex((t) => t.shortName === selectedTerm.shortName) ?? -1;

    const utils = trpcReact.useUtils();

    const findTermWithData = async (
        from: number,
        step: 1 | -1,
        signal: AbortSignal,
        loadAhead = TERMS_TO_LOAD_AHEAD
    ): Promise<AATerm | null> => {
        const terms = sortedTerms ?? [];

        for (let i = from + step; i >= 0 && i < terms.length; i += step) {
            signal.throwIfAborted();

            const t = terms[i];
            const data = await utils.enrollHist.get
                .fetch(
                    {
                        department,
                        courseNumber,
                        sectionType,
                        year: t.year,
                        quarter: t.quarter,
                        sectionCode: t.shortName === term.shortName ? sectionCode : undefined,
                    },
                    { staleTime: canTermEnrollmentChange(t) ? 60_000 : Infinity }
                )
                .catch(() => undefined);

            signal.throwIfAborted();

            if (!data) {
                return t;
            }

            if (data.length > 0) {
                if (loadAhead > 0) {
                    void findTermWithData(i, step, signal, loadAhead - 1).catch(() => {});
                }
                return t;
            }
        }

        return null;
    };

    const neighborKey = [department, courseNumber, sectionType, selectedTerm.shortName, term.shortName, sectionCode];

    const { data: olderTerm, isLoading: isOlderLoading } = useQuery({
        queryKey: ['enrollmentHistoryNeighbor', 'older', ...neighborKey],
        queryFn: ({ signal }) => findTermWithData(termIndex, -1, signal),
        enabled: termIndex >= 0,
    });

    const { data: newerTerm, isLoading: isNewerLoading } = useQuery({
        queryKey: ['enrollmentHistoryNeighbor', 'newer', ...neighborKey],
        queryFn: ({ signal }) => findTermWithData(termIndex, 1, signal),
        enabled: termIndex >= 0,
    });

    const handleBack = () => {
        if (olderTerm) {
            setSelectedTerm(olderTerm);
        }
    };

    const handleForward = () => {
        if (newerTerm) {
            setSelectedTerm(newerTerm);
        }
    };

    const headerAction = (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <Tooltip title="Older Graph">
                <span>
                    <IconButton
                        size="small"
                        onClick={handleBack}
                        loading={isTermsLoading || isOlderLoading}
                        disabled={!olderTerm}
                    >
                        <ArrowBack />
                    </IconButton>
                </span>
            </Tooltip>
            <Tooltip title="Newer Graph">
                <span>
                    <IconButton
                        size="small"
                        onClick={handleForward}
                        loading={isTermsLoading || isNewerLoading}
                        disabled={!newerTerm}
                    >
                        <ArrowForward />
                    </IconButton>
                </span>
            </Tooltip>
        </Box>
    );

    return (
        <Card>
            <CardHeader
                title={title}
                subheader={<SectionTablePopoverSubheader subheader={subheader} predecessorLabel={predecessorLabel} />}
                action={headerAction}
                slotProps={{
                    title: { sx: { fontWeight: 500 }, variant: 'subtitle1' },
                    action: { sx: { alignSelf: 'flex-start', margin: 0 } },
                }}
            />

            <CardContent sx={{ display: 'flex', flexDirection: 'column', minWidth: width, paddingTop: 0 }}>
                {loading ? (
                    <Box sx={{ width, height }}>
                        <Skeleton variant="rectangular" animation="wave" height="100%" width="100%" />
                    </Box>
                ) : isError ? (
                    <Box sx={{ width, height }}>
                        <Typography variant="body1" sx={{ color: (theme) => theme.vars.palette.text.secondary }}>
                            Couldn't load enrollment history. Please try again.
                        </Typography>
                    </Box>
                ) : enrollmentHistory == null || !enrollmentHistory.length ? (
                    <Box
                        sx={{
                            width,
                            height,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            textAlign: 'center',
                            px: 1,
                        }}
                    >
                        <Typography variant="body1" sx={{ color: (theme) => theme.vars.palette.text.secondary }}>
                            No enrollment data found for this term
                        </Typography>
                    </Box>
                ) : (
                    <Box sx={{ display: 'flex', height, width }}>
                        <EnrollmentHistoryPopoverChart days={enrollmentHistory[activeGraphIndex].days} />
                    </Box>
                )}
            </CardContent>
        </Card>
    );
}
