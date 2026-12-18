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
    const safeTotalPages = Number.isFinite(totalPages) ? Math.max(1, totalPages) : null;
    const safePageNumber = Math.max(1, Number(pageNumber) || 1);
    const showPageButtons =
        safeTotalPages > 1 &&
        typeof onPageNumberChange === 'function';
    const showItemCount = typeof itemCount === 'number' && Number.isFinite(itemCount);

    return (
        <div className="mt-auto flex w-full flex-col gap-3 border-t border-gray-100 bg-white/95 px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-4">
            <p className="text-center text-xs text-gray-500 sm:text-left sm:text-sm">
                Page <span className="font-semibold text-gray-900 tabular-nums">{safePageNumber}</span>
                {safeTotalPages !== null && (
                    <> of <span className="font-semibold text-gray-900 tabular-nums">{safeTotalPages}</span></>
                )}
                {showItemCount && (
                    <> <span className="mx-1 text-gray-300">·</span>
                        <span className="font-semibold text-gray-900 tabular-nums">{itemCount}</span>
                        {' '}{itemLabel}{itemCount === 1 ? '' : 's'}
                    </>
                )}
            </p>

            <div className="flex w-full items-center justify-center gap-1.5 sm:w-auto sm:justify-end">
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={onPrev}
                    disabled={!hasPrev || loading}
                    className="h-9 min-w-[5.5rem] rounded-lg border-gray-200 bg-white px-3 text-xs font-medium text-gray-700 shadow-sm hover:bg-gray-50 disabled:opacity-40"
                >
                    <ChevronLeft className="mr-1 h-4 w-4" /> Previous
                </Button>

                {showPageButtons && (
                    <div className="hidden items-center gap-1 sm:flex">
                        {pageRange(safePageNumber, safeTotalPages).map((num, i) =>
                            num === -1 ? (
                                <span key={`ellipsis-${i}`} className="flex h-9 w-8 items-center justify-center text-xs text-gray-400">…</span>
                            ) : (
                                <button
                                    key={num}
                                    type="button"
                                    onClick={() => onPageNumberChange(num)}
                                    disabled={loading || num === safePageNumber}
                                    aria-current={num === safePageNumber ? 'page' : undefined}
                                    aria-label={`Go to page ${num}`}
                                    className={cn(
                                        'h-9 w-9 rounded-lg border text-xs font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B4E2E] focus-visible:ring-offset-1',
                                        safePageNumber === num
                                            ? 'border-[#0B4E2E] bg-[#0B4E2E] text-white shadow-sm'
                                            : 'border-transparent bg-white text-gray-600 hover:border-gray-200 hover:bg-gray-50',
                                        loading && 'cursor-not-allowed opacity-50'
                                    )}
                                >
                                    {num}
                                </button>
                            )
                        )}
                    </div>
                )}

                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={onNext}
                    disabled={!hasNext || loading}
                    className="h-9 min-w-[5.5rem] rounded-lg border-gray-200 bg-white px-3 text-xs font-medium text-gray-700 shadow-sm hover:bg-gray-50 disabled:opacity-40"
                >
                    Next <ChevronRight className="ml-1 h-4 w-4" />
                </Button>
            </div>
        </div>
    );
}
