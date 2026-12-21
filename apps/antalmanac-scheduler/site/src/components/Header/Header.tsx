'use client';

import { AlertDialog } from '$components/AlertDialog';
import { AppSwitcher } from '$components/Header/AppSwitcher';
import { Import } from '$components/Header/Import/Import';
import { Save } from '$components/Header/Save';
import { Signin } from '$components/Header/Signin';
import { Signout } from '$components/Header/Signout';
import { BLUE } from '$src/globals';
import { useSessionStore } from '$stores/SessionStore';
import { AppBar, Box, Stack } from '@mui/material';
import { usePathname } from 'next/navigation';
import { useState } from 'react';

const DEFAULT_IMPORT_SAVE_PATHS = ['/calendar', '/added', '/map'];

interface HeaderProps {
    showImportSaveOnPaths?: readonly string[];
}

export function Header({ showImportSaveOnPaths = DEFAULT_IMPORT_SAVE_PATHS }: HeaderProps = {}) {
    const [openSignoutDialog, setOpenSignoutDialog] = useState(false);
    const sessionIsValid = useSessionStore((store) => store.sessionIsValid);
    const handleLogoutComplete = () => {
        setOpenSignoutDialog(true);
    };

    const handleCloseSignoutDialog = () => {
        setOpenSignoutDialog(false);
        window.location.reload();
    };

    const pathName = usePathname();
    const isSchedulerPage = showImportSaveOnPaths.includes(pathName);

    return (
        <Box
            sx={{
                backgroundColor: BLUE,
                paddingTop: 'env(safe-area-inset-top)',
                fontSize: '10.5px',
                '@media (min-width: 800px)': {
                    fontSize: '12.25px',
                },
            }}
        >
            <AppBar
                position="static"
                color="primary"
                sx={{
                    height: 52,
                    px: 1,
                    boxShadow: 'none',
                    backgroundColor: BLUE,
                }}
            >
                <Box
                    sx={{
                        display: 'flex',
                        height: '100%',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                    }}
                >
                    <Stack direction="row" alignItems="center" gap={1}>
                        <AppSwitcher />
                    </Stack>

                    <Stack direction="row" alignItems="center">
                        {isSchedulerPage && (
                            <>
                                <Import key="studylist" />
                                <Save />
                            </>
                        )}
                        {sessionIsValid ? <Signout onLogoutComplete={handleLogoutComplete} /> : <Signin />}
                    </Stack>

                    <AlertDialog
                        open={openSignoutDialog}
                        title="Signed out successfully"
                        severity="info"
                        onClose={handleCloseSignoutDialog}
                    >
                        You have successfully signed out. Close to continue browsing AntAlmanac.
                    </AlertDialog>
                </Box>
            </AppBar>
        </Box>
    );
}
