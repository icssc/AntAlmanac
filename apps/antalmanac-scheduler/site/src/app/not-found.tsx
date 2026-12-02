import { AuthInitializer } from '$components/AuthInitializer';
import { Error } from '$components/Error/Error';
import { Header } from '$components/Header/Header';

export default function NotFound() {
    return (
        <>
            <AuthInitializer />
            <Header />
            <Error />
        </>
    );
}
