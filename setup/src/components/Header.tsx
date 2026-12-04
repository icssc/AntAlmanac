import { Box, Text, useWindowSize } from 'ink';

const LOGO = [
    '      ⢀⣠⣴⣾⣿⣿⣷⣤⡴⣢⣶⣶⣽⢿⣶⣶⣶⣤⣤⣤⣤⣤⣤⣄',
    '    ⢠⣶⣿⣿⣿⣿⣿⣿⣿⣷⣧⣿⣿⣿⡿⣹⣿⣿⣿⣿⣿⣿⣿⠿⠛⠋   ⢀                                                  ⡀    ⢀⡀',
    '  ⢰⣿⣶⣾⣯⣭⣽⢿⣿⣿⣿⣿⣿⣿⣷⣶⣿⣿⣿⣿⠿⠛⠉⠁      ⢀⡾⣆  ⢸⣷⣄ ⢸⡇⠈⠉⣿⡏⠉    ⢠⣿⡄  ⣿    ⣿⣄  ⣠⣾  ⢠⡿⣆  ⣿⣦⣄ ⢸⡇  ⣼⣷⡀ ⣴⠟⠋⠉⠋',
    '⢀⡾⠿⢿⣶⣾⣿⣽⢿⣾⣿⣿⣿⣿⣿⣿⣿⣿⡿⠟⠋          ⢀⡾⠥⢽⣆ ⢸⡇⠙⠳⣼⡇  ⣿⡇    ⢠⡿⠤⢿⡄ ⣿    ⣿⠙⢷⡼⠋⣿ ⢀⡾⠥⢿⣆ ⣿⡇⠙⢷⣼⡇ ⣼⠧⠼⣷⡀⢿⡄',
    '⠿⠿⢿⣿⣷⣶⣾⢟⣿⣿⣿⣿⣿⣿⣿⣿⠟⠋             ⠚⠁  ⠙⠂⠘⠃  ⠈⠃  ⠛⠁    ⠛  ⠈⠛ ⠛⠛⠛⠛ ⠛    ⠛ ⠚⠁  ⠛ ⠙⠁  ⠈⠃⠘⠋  ⠘⠃ ⠙⠛⠛⠋',
    '     ⠈⠙⠿⠿⠛⠈⠻⣿⣿⠟⠁',
];

const LOGO_SMALL = [
    '     ⣠⣴⣶⣿⣿⣷⣶⣢⣶⣶⣝⣿⣶⣶⣶⣤⣤⣶⣶⡄',
    '  ⣀⣰⡾⢿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣫⣿⣿⣿⣿⡿⠿⠛⠉⠁  ⢠⡀  ⣄  ⢠ ⣤⣤⣤⡄   ⢀⡄  ⣤   ⣀   ⢀  ⢀⡄  ⣄  ⢠⡄  ⣄  ⢀⣠⣤⣄',
    ' ⣤⣿⣟⣻⣿⣿⣟⣿⣿⣿⣿⣿⣿⣿⣿⡿⠟⠋⠁      ⢠⣟⣷⡀ ⡟⠳⣄⢸  ⢸    ⢀⣾⣻⡄ ⣿   ⣿⢷⣀⣴⢻ ⢀⣾⣻⡄ ⣿⠳⣤⣸⡇ ⣼⣻⣆ ⣟',
    '⣶⣾⣿⣭⣽⣿⣿⣿⣿⣿⣿⣿⣿⡿⠟⠁         ⠠⠟⠉⠉⠷ ⠇ ⠈⠻  ⠸    ⠾⠉⠉⠻⠄⠿⠶⠶⠄⠻ ⠙⠁⠸ ⠾⠉⠉⠻⠄⠿ ⠈⠙⠇⠸⠋⠉⠹⠆⠙⠶⠴⠶',
    '   ⠉⠉⠻⠯⠟⠉⢿⣿⡿⠋',
];

const LOGO_MIN_COLUMNS = 80;
const LOGO_MIN_ROWS = 32;

/**
 * The logo is drawn in the terminal's default text color so it stays readable on both light and dark themes.
 * It is hidden in small terminals so the steps and command output still fit on screen.
 */
export function Header() {
    const { columns, rows } = useWindowSize();
    const logo = columns >= 100 ? LOGO : LOGO_SMALL;
    const showLogo = columns >= LOGO_MIN_COLUMNS && rows >= LOGO_MIN_ROWS;

    return (
        <Box flexDirection="column" gap={1}>
            {showLogo && (
                <Box flexDirection="column">
                    {logo.map((line) => (
                        <Text key={line} wrap="truncate">
                            {line}
                        </Text>
                    ))}
                </Box>
            )}

            <Text>Made with 🩷 by ICSSC Projects</Text>
        </Box>
    );
}
