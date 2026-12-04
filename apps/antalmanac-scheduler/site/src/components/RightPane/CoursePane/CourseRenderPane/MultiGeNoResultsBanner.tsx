import { BannerAlert } from '$components/RightPane/CoursePane/CourseRenderPane/BannerAlert';

interface MultiGeNoResultsBannerProps {
    ge: string[];
}

export function MultiGeNoResultsBanner({ ge }: MultiGeNoResultsBannerProps) {

    return (
        <BannerAlert>
            No courses fulfill all of the selected GEs ({ge.join(', ')}). Multi-GE search only shows courses that
            satisfy every selected category. Try removing a GE, or search each one separately.
        </BannerAlert>
    );
}
