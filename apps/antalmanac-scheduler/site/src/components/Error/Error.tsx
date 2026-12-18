import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import Image from 'next/image';

import './Error.scss';

export function Error() {
    return (
        <div className="error">
            <Image src="/no-results-crop.webp" width={334} height={164} alt="no results" preload />
            <Typography variant="h5" component="h1" gutterBottom>
                404 PAGE NOT FOUND
            </Typography>
            <Button variant="contained" href="/">
                Back to Schedule
            </Button>
        </div>
    );
}
