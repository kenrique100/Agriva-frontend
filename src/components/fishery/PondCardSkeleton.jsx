export default function PondCardSkeleton() {
    return (
        <div className="rounded-xl border bg-white shadow-sm overflow-hidden animate-pulse">
            <div className="h-1 w-full bg-gray-200" />
            <div className="p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 space-y-2">
                        <div className="h-4 w-32 bg-gray-200 rounded" />
                        <div className="h-3 w-48 bg-gray-100 rounded" />
                        <div className="h-4 w-20 bg-blue-50 rounded-full" />
                    </div>
                    <div className="h-6 w-20 bg-gray-200 rounded-full" />
                </div>
                <div className="grid grid-cols-3 gap-2">
                    <div className="h-8 bg-gray-100 rounded" />
                    <div className="h-8 bg-gray-100 rounded" />
                    <div className="h-8 bg-gray-100 rounded" />
                </div>
                <div className="h-10 bg-gray-100 rounded" />
            </div>
            <div className="h-10 border-t border-gray-100 bg-gray-50" />
        </div>
    );
}