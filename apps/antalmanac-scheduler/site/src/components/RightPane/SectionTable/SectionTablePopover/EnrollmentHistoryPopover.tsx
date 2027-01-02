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
import dynamic from 'next/dynamic';
import { useEffect, useMemo, useState } from 'react';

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
    const [olderTerm, setOlderTerm] = useState<AATerm | null>();
    const [newerTerm, setNewerTerm] = useState<AATerm | null>();

    const canSearch = termIndex >= 0;
    const termsPending = isTermsLoading || canSearch;

    useEffect(() => {
        if (!sortedTerms || termIndex < 0) {
            return;
        }

        let cancelled = false;

        const findTermWithData = async (step: 1 | -1, setTerm: (t?: AATerm | null) => void) => {
            setTerm(undefined);
            let found = 0;

            for (let i = termIndex + step; i >= 0 && i < sortedTerms.length; i += step) {
                const t = sortedTerms[i];
                const data = await utils.enrollHist.get
                    .fetch({
                        department,
                        courseNumber,
                        sectionType,
                        year: t.year,
                        quarter: t.quarter,
                        sectionCode: t.shortName === term.shortName ? sectionCode : undefined,
                    })
                    .catch(() => undefined);

                if (cancelled) return;

                if (!data) {
                    if (found === 0) setTerm(t);
                    return;
                }

                if (data.length > 0) {
                    found++;
                    if (found === 1) setTerm(t);
                    if (found === TERMS_TO_LOAD_AHEAD) return;
                }
            }

            if (found === 0) setTerm(null);
        };

        void findTermWithData(-1, setOlderTerm);
        void findTermWithData(1, setNewerTerm);

        return () => {
            cancelled = true;
        };
    }, [sortedTerms, termIndex, utils, department, courseNumber, sectionType, term, sectionCode]);

    const handleBack = () => {
        if (olderTerm) setSelectedTerm(olderTerm);
    };

    const handleForward = () => {
        if (newerTerm) setSelectedTerm(newerTerm);
    };

    const headerAction = (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <Tooltip title="Older Graph">
                <span>
                    <IconButton
                        size="small"
                        onClick={handleBack}
                        loading={termsPending && olderTerm === undefined}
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
                        loading={termsPending && newerTerm === undefined}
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
