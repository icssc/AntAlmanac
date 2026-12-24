import { Box } from '@mui/material';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import Image from 'next/image';

import noResultsImage from '../assets/no-results-crop.webp';

import './NotFoundContent.scss';

interface NotFoundContentProps {
    buttonText: string;
    buttonHref: string;
    message?: string;
}

export function NotFoundContent({ buttonText, buttonHref, message }: NotFoundContentProps) {
    return (
        <Box className="not-found-content">
            <Image src={noResultsImage} width={334} height={164} alt="no results" preload />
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
