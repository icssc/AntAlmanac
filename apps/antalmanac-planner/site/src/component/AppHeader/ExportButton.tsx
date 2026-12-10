import { IosShare } from '@mui/icons-material';
import { Button, IconButton } from '@mui/material';
import { useState } from 'react';

import { useIsMobile } from '../../helpers/util';
import ExportDialog from './Export';

const ExportButton = () => {
    const isMobile = useIsMobile();
    const [showModal, setShowModal] = useState(false);

    return (
        <>
            {isMobile ? (
                <IconButton
                    onClick={() => setShowModal(true)}
                    color="inherit"
                    className="header-button"
                    aria-label="Export"
                >
                    <IosShare />
                </IconButton>
            ) : (
                <Button
                    className="header-button"
                    variant="text"
                    size="medium"
                    color="inherit"
                    startIcon={<IosShare />}
                    onClick={() => setShowModal(true)}
                >
                    Export
                </Button>
            )}
            <ExportDialog showModal={showModal} setShowModal={setShowModal} />
        </>
    );
};

export default ExportButton;
