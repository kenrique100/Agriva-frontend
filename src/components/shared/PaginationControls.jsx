import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

function pageRange(current, total) {
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
    if (current <= 3) return [1, 2, 3, 4, -1, total];
    if (current >= total - 2) return [1, -1, total - 3, total - 2, total - 1, total];
    return [1, -1, current - 1, current, current + 1, -1, total];
}

export default function PaginationControls({
                                               pageNumber = 1,
                                               totalPages,
                                               hasNext = false,
                                               hasPrev = false,
                                               onPrev,
                                               onNext,
                                               onPageNumberChange,
                                               loading = false,
                                               itemCount,
                                               itemLabel = 'record',
                                           }) {
    const showPageButtons =
        typeof totalPages === 'number' &&
        totalPages > 1 &&
        typeof onPageNumberChange === 'function';

    const showItemCount = typeof itemCount === 'number' && itemCount > 0;

    return (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-6 py-2">
            <p className="text-sm text-gray-500">
                Page <span className="font-semibold text-gray-900">{pageNumber}</span>
                {typeof totalPages === 'number' && totalPages > 0 && (
                    <>
                        {' of '}
                        <span className="font-semibold text-gray-900">{totalPages}</span>
                    </>
                )}
                {showItemCount && (
                    <>
                        {' · '}
                        <span className="font-semibold text-gray-900">{itemCount}</span>
                        {' '}
                        {itemLabel}
                        {itemCount === 1 ? '' : 's'}
                    </>
                )}
            </p>

            <div className="flex items-center gap-2">
                <Button
                    variant="outline"
                    size="sm"
                    onClick={onPrev}
                    disabled={!hasPrev || loading}
                    className="h-8 px-3 text-xs bg-white"
                >
                    <ChevronLeft className="h-4 w-4 mr-1" /> Previous
                </Button>

                {showPageButtons && (
                    <div className="hidden sm:flex items-center gap-1">
                        {pageRange(pageNumber, totalPages).map((num, i) =>
                            num === -1 ? (
                                <span
                                    key={`ellipsis-${i}`}
                                    className="h-8 w-8 flex items-center justify-center text-xs text-gray-400"
                                >
                                    …
                                </span>
                            ) : (
                                <button
                                    key={num}
                                    type="button"
                                    onClick={() => onPageNumberChange(num)}
                                    disabled={loading || num === pageNumber}
                                    className={cn(
                                        'h-8 w-8 rounded-md text-xs font-medium transition-colors',
                                        pageNumber === num
                                            ? 'bg-[#0B4E2E] text-white'
                                            : 'text-gray-500 hover:bg-gray-100',
                                        loading && num !== pageNumber && 'opacity-50 cursor-not-allowed'
                                    )}
                                >
                                    {num}
                                </button>
                            )
                        )}
                    </div>
                )}

                <Button
                    variant="outline"
                    size="sm"
                    onClick={onNext}
                    disabled={!hasNext || loading}
                    className="h-8 px-3 text-xs bg-white"
                >
                    Next <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
            </div>
        </div>
    );
}