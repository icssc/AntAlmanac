import { NotFoundContent } from '../../../../../antalmanac/src/components/NotFoundContent';

interface ErrorProps {
    message?: string;
}

export default function Error({ message }: ErrorProps) {
    return <NotFoundContent message={message} buttonText="Go to Roadmap" buttonHref="/planner" />;
}
