import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

export default function NotFound() {
    return (
        <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center px-6">
            <h1 className="text-2xl font-bold text-gray-900">Page not found</h1>
            <p className="text-sm text-muted-foreground max-w-md">
                The page you're looking for doesn't exist or has moved.
            </p>
            <Link to="/dashboard">
                <Button variant="outline">Back to Dashboard</Button>
            </Link>
        </div>
    );
}