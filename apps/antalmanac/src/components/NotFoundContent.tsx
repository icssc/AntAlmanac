import { Box } from '@mui/material';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import Image from 'next/image';

interface NotFoundContentProps {
    buttonText: string;
    buttonHref: string;
    message?: string;
}

export function NotFoundContent({ buttonText, buttonHref, message }: NotFoundContentProps) {
    return (
        <Box
            sx={{
                width: '100%',
                height: 'calc(100dvh - 52px - env(safe-area-inset-top))',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                alignItems: 'center',
                fontSize: 16,
                '& h1': {
                    fontSize: '3em',
                    textAlign: 'center',
                },
                '& .MuiButton-root': {
                    fontSize: 14,
                },
                '@media (max-width: 600px)': {
                    '& h1': {
                        fontSize: '2em',
                    },
                    '& img': {
                        width: '80%',
                        height: 'auto',
                    },
                },
            }}
        >
            <Image src="/no-results-crop.webp" width={334} height={164} alt="no results" preload />
            <Typography variant="h5" component="h1" gutterBottom>
                404 PAGE NOT FOUND
            </Typography>
            {message && (
                <Typography variant="subtitle2" component="h2" color="textSecondary">
                    {message}
                </Typography>
            )}
            <Button variant="contained" href={buttonHref}>
                {buttonText}
            </Button>
        </Box>
    );
}
