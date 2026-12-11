import Button from '@mui/material/Button';

import './Error.scss';
import Typography from '@mui/material/Typography';
import Image from 'next/image';
import { FC } from 'react';

interface ErrorProps {
    message?: string;
}

const Error: FC<ErrorProps> = (props) => {
    const { message } = props;

    return (
        <div className="error">
            <Image src="/no-results-crop.webp" width={334} height={164} alt="no results" preload />
            <Typography variant="h5" component="h1" gutterBottom>
                404 PAGE NOT FOUND
            </Typography>
            {message && (
                <Typography variant="subtitle2" component="h2" color="textSecondary">
                    {message}
                </Typography>
            )}
            <Button variant="contained" href={'/planner'}>
                {'Go to Roadmap'}
            </Button>
        </div>
    );
};

export default Error;
