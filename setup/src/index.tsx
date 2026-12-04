import { fileURLToPath } from 'node:url';

import { App } from '$src/App';
import { STEPS } from '$src/steps';
import { theme } from '$src/theme';
import { ThemeProvider } from '@inkjs/ui';
import { render, renderToString } from 'ink';
import type { ReactNode } from 'react';

// Steps use paths relative to the repository root, but pnpm starts this package in its own folder.
process.chdir(fileURLToPath(new URL('../..', import.meta.url)));

const isInteractive = process.stdout.isTTY === true;
let report: ReactNode;

// The alternate screen keeps the setup at the terminal's size, so it never scrolls the terminal while it redraws.
const instance = render(
    <ThemeProvider theme={theme}>
        <App steps={STEPS} onReport={(node) => (report = node)} />
    </ThemeProvider>,
    { interactive: isInteractive, alternateScreen: isInteractive }
);

/**
 * The alternate screen is discarded on exit, so the final result is printed to the normal screen instead.
 */
function printReport() {
    instance.unmount();

    if (isInteractive && report) {
        const output = renderToString(<ThemeProvider theme={theme}>{report}</ThemeProvider>, {
            columns: process.stdout.columns,
        });
        process.stdout.write(`${output}\n`);
    }
}

process.once('SIGINT', () => {
    printReport();
    process.exit(130);
});

await instance.waitUntilExit().catch(() => {
    process.exitCode = 1;
});

printReport();
