import { BannerAlert } from './BannerAlert';

interface MultiGeBannerProps {
    ge: string[];
}

export function MultiGeBanner({ ge }: MultiGeBannerProps) {
    if (ge.length < 2) {
        return null;
    }

    return (
        <BannerAlert>
            No courses fulfill all of the selected GEs ({ge.join(', ')}). Multi-GE search only shows courses that
            satisfy every selected category. Try removing a GE, or search each one separately.
        </BannerAlert>
    );
}
