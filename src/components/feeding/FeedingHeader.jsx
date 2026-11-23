import FeedingTabs from './FeedingTabs';

export default function FeedingHeader({ active, subtitle, actions }) {
    return (
        <div className="space-y-1">
            <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Feeding</h1>
                    <p className="text-sm text-gray-500 mt-1">{subtitle}</p>
                </div>
                <div className="flex flex-wrap items-center gap-3 w-full xl:w-auto">{actions}</div>
            </div>
            <FeedingTabs active={active} />
        </div>
    );
}