import { stripVTControlCharacters } from 'node:util';

import { commandEvents } from '$src/helpers';
import { Box, Text } from 'ink';
import { useEffect, useState } from 'react';

const MAX_LINES = 100;

/**
 * Shows the command the current step is running and the last lines it printed.
 * The box shrinks to the space left on screen and keeps the newest lines visible.
 */
export function CommandOutput() {
    const [command, setCommand] = useState<string>();
    const [lines, setLines] = useState<string[]>([]);

    useEffect(() => {
        function handleCommand(command: string) {
            setCommand(command);
            setLines([]);
        }

        function handleOutput(output: string) {
            const newLines = stripVTControlCharacters(output)
                .split(/\r?\n|\r/)
                .filter((line) => line.trim());

            setLines((previous) => [...previous, ...newLines].slice(-MAX_LINES));
        }

        commandEvents.on('command', handleCommand);
        commandEvents.on('output', handleOutput);

        return () => {
            commandEvents.off('command', handleCommand);
            commandEvents.off('output', handleOutput);
        };
    }, []);

    if (!command) {
        return null;
    }

    return (
        <Box flexDirection="column" minHeight={3} overflow="hidden" borderStyle="round" borderDimColor paddingX={1}>
            <Box flexShrink={0}>
                <Text color="cyan" wrap="truncate">
                    $ {command}
                </Text>
            </Box>

            <Box flexDirection="column" justifyContent="flex-end" overflow="hidden">
                {lines.map((line, index) => (
                    <Box key={index} flexShrink={0}>
                        <Text dimColor wrap="truncate">
                            {line}
                        </Text>
                    </Box>
                ))}
            </Box>
        </Box>
    );
}
