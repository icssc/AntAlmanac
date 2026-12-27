import { AppRouterCacheProvider } from '@mui/material-nextjs/v15-appRouter';

import '../globals.scss';
import '../App.scss';
import type { Metadata } from 'next';
import { Roboto } from 'next/font/google';
import { cookies, headers } from 'next/headers';
import Script from 'next/script';
import { userAgent } from 'next/server';

import AppHeader from '../component/AppHeader/AppHeader';
// Import Global Store
import AppProvider from '../component/AppProvider/AppProvider';
import ChangelogModal from '../component/ChangelogModal/ChangelogModal';
import { createServerSideTrpcCaller } from '../trpc';
import { ANTALMANAC_PLANNER_TITLE, ANTALMANAC_PLANNER_DESCRIPTION } from './seo-constants';

const roboto = Roboto({
    subsets: ['latin'],
    variable: '--font-roboto',
    style: ['normal', 'italic'],
    display: 'swap',
});

export const metadata: Metadata = {
    title: ANTALMANAC_PLANNER_TITLE,
    description: ANTALMANAC_PLANNER_DESCRIPTION,
    metadataBase: new URL('https://antalmanac.com'),
    openGraph: {
        title: ANTALMANAC_PLANNER_TITLE,
        description: ANTALMANAC_PLANNER_DESCRIPTION,
        siteName: 'AntAlmanac',
        type: 'website',
        images: '/og-image.png',
    },
    twitter: {
        card: 'summary_large_image',
        title: ANTALMANAC_PLANNER_TITLE,
        description: ANTALMANAC_PLANNER_DESCRIPTION,
        images: '/og-image.png',
    },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
    const headerList = await headers();
    const reqHeaders = Object.fromEntries(headerList.entries());
    const deviceType = userAgent({ headers: headerList }).device.type;
    const savedViewportWidth = Number((await cookies()).get('viewportWidth')?.value);
    const viewportWidth = savedViewportWidth || (deviceType === 'mobile' ? 390 : deviceType === 'tablet' ? 768 : 1280);
    const serverTrpc = createServerSideTrpcCaller(reqHeaders);
    const user = await serverTrpc.users.get.query().catch(() => null);

    return (
        <html lang="en" data-theme={user?.theme} className={roboto.variable} suppressHydrationWarning>
            <head>
                <meta name="color-scheme" content="dark light" />
                <link rel="icon" type="image/png" href="/favicon-96x96.png" sizes="96x96" />
                <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
                <link rel="shortcut icon" href="/favicon.ico" />
                <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
                <meta name="apple-mobile-web-app-title" content="AntAlmanac Planner" />
                <link rel="manifest" href="/planner-files/site.webmanifest" />
                <meta name="theme-color" content="#121212" media="(prefers-color-scheme: dark)" />
                <meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)" />
                {/* oxlint-disable-next-line nextjs/no-sync-scripts */}
                <script src="/planner-files/theme-script.js"></script>
                {/* This script must run and apply styles to the root HTML element before the
        <body> tag opens to avoid an unstyled body tag causing a white flash in dark mode */}
            </head>
            <body>
                <AppRouterCacheProvider>
                    <AppProvider user={user} viewportWidth={viewportWidth}>
                        <div id="root">
                            <AppHeader />
                            <div className="app-body">
                                <div className="app-content">{children}</div>
                                <ChangelogModal />
                            </div>
                        </div>
                    </AppProvider>
                </AppRouterCacheProvider>
            </body>
            <Script id="console-promo-msg">
                {`console.log(
                    '%cInterested in improving AntAlmanac?\\n - Check out the project on GitHub: https://github.com/icssc/antalmanac\\n - Join our Discord: https://discord.gg/GzF76D7UhY\\n - Leave feedback: https://antalmanac.com/feedback',
                    'color: #305db7; font-size: 15px'
                );`}
            </Script>
        </html>
    );
}
