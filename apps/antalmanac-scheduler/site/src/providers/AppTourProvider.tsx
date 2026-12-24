import { removeSampleClasses } from '$lib/tourExampleGeneration';
import { TourProvider } from '@reactour/tour';

interface Props {
    children?: React.ReactNode;
}

export function AppTourProvider({ children }: Props) {
    return (
        <TourProvider
            steps={[] /** Will be populated by Tutorial component */}
            padding={5}
            beforeClose={() => {
                removeSampleClasses();
            }}
            styles={{
                maskArea: (base) => ({
                    ...base,
                    rx: 5,
                }),
                maskWrapper: (base) => ({
                    ...base,
                    color: 'rgba(0, 0, 0, 0.3)',
                }),
                popover: (base) => ({
                    ...base,
                    background: 'var(--mui-palette-common-white)',
                    color: 'var(--mui-palette-common-black)',
                    borderRadius: 5,
                    boxShadow: '0 0 10px var(--mui-palette-common-black)',
                    padding: 20,
                    paddingTop: 40,
                    margin: '4px 20px 20px 20px',
                }),
            }}
        >
            <div id="tour-no-highlight-anchor" aria-hidden style={{ position: 'absolute', width: 0, height: 0 }} />
            {children}
        </TourProvider>
    );
}
