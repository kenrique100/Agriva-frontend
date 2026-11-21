import { Hammer, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button.jsx';

export default function ComingSoon({ title = 'Module', description }) {
    return (
        <div className="max-w-2xl mx-auto mt-10 p-4">
            <div className="rounded-2xl border bg-white shadow-sm p-8 sm:p-10 text-center">
                <div className="inline-flex items-center justify-center h-14 w-14 rounded-full bg-primary-50 mb-5">
                    <Hammer className="h-7 w-7 text-primary-800" />
                </div>
                <h1 className="text-2xl font-bold tracking-tight text-gray-900">{title}</h1>
                <p className="text-sm text-muted-foreground mt-2 max-w-md mx-auto leading-relaxed">
                    {description || 'This module is being built and will be available soon.'}
                </p>
                <Link to="/dashboard" className="inline-block mt-6">
                    <Button variant="outline">
                        <ArrowLeft className="h-4 w-4 mr-1" /> Back to Dashboard
                    </Button>
                </Link>
            </div>
        </div>
    );
}