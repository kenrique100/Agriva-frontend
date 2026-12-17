import { Outlet } from 'react-router-dom';
import FeedingTabs from '@/components/feeding/FeedingTabs';

export default function FeedingLayout() {
    return (
        <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
            <FeedingTabs />
            <Outlet />
        </div>
    );
}