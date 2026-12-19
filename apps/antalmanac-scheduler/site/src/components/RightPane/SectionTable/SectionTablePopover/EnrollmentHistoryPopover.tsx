import { SectionTablePopoverSubheader } from '$components/RightPane/SectionTable/SectionTablePopover/SectionTablePopoverSubheader';
import { useIsMobile } from '$hooks/useIsMobile';
import { trpcReact } from '$lib/api/trpc';
import { parseAndSortEnrollmentHistory, sortOldestTermsFirst } from '$lib/enrollmentHistory';
import { getRenamedCoursesLabel } from '$lib/renames/utils';
import { ArrowBack, ArrowForward } from '@mui/icons-material';
import { Box, Card, CardContent, CardHeader, IconButton, Skeleton, Tooltip, Typography } from '@mui/material';
import type { AATerm } from '@packages/antalmanac-types';
import type { WebsocSectionType } from '@packages/anteater-api/types';
import dynamic from 'next/dynamic';
import { useMemo, useState } from 'react';

const EnrollmentHistoryPopoverChart = dynamic(
    () => import('./EnrollmentHistoryPopoverChart').then((m) => ({ default: m.EnrollmentHistoryPopoverChart })),
    {
        ssr: false,
        loading: () => <Skeleton variant="rectangular" animation="wave" height="100%" width="100%" />,
    }
);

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

    const { data: sortedTerms } = trpcReact.enrollHist.terms.useQuery(
        { department, courseNumber },
        { select: sortOldestTermsFirst }
    );

    const [selectedTerm, setSelectedTerm] = useState(term);

    const { data: enrollmentHistory, isLoading: loading } = trpcReact.enrollHist.get.useQuery(
        { department, courseNumber, sectionType, year: selectedTerm.year, quarter: selectedTerm.quarter },
        { select: parseAndSortEnrollmentHistory }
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
            : null;

    const terms = sortedTerms ?? [];
    const termIndex = terms.findIndex((t) => t.shortName === selectedTerm.shortName);
    const canGoBack = termIndex > 0;
    const canGoForward = termIndex >= 0 && termIndex < terms.length - 1;
    const handleBack = () => {
        if (canGoBack) setSelectedTerm(terms[termIndex - 1]);
    };

    const handleForward = () => {
        if (canGoForward) setSelectedTerm(terms[termIndex + 1]);
    };

    const headerAction = (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <Tooltip title="Older Graph">
                <span>
                    <IconButton size="small" onClick={handleBack} disabled={loading || !canGoBack}>
                        <ArrowBack />
                    </IconButton>
                </span>
            </Tooltip>
            <Tooltip title="Newer Graph">
                <span>
                    <IconButton size="small" onClick={handleForward} disabled={loading || !canGoForward}>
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
                            No enrollment data found for this course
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
