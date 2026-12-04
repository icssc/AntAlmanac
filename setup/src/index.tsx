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

process.once('SIGINT', () => {
    process.exitCode = 130;
    instance.unmount();
});

await instance.waitUntilExit().catch(() => {
    process.exitCode = 1;
});

if (isInteractive && report) {
    const output = renderToString(<ThemeProvider theme={theme}>{report}</ThemeProvider>, {
        columns: process.stdout.columns,
    });
    process.stdout.write(`${output}\n`);
}
