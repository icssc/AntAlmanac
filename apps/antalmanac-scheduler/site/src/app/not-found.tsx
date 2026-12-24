import { AuthInitializer } from '$components/AuthInitializer';
import { Header } from '$components/Header/Header';

import { NotFoundContent } from '../../../../antalmanac/src/components/NotFoundContent';

export default function NotFound() {
    return (
        <>
            <AuthInitializer />
            <Header hideImportSave />
            <NotFoundContent buttonText="Go to Schedule" buttonHref="/" />
        </>
    );
}
