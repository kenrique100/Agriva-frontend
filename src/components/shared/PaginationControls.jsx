import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

/**
 * Cursor / offset pagination footer. Renders "< Page N · showing X records"
 * on the left and Previous/Next buttons on the right.
 *
 * @param {number}   pageNumber       1-based current page
 * @param {number}   itemCount        rows on the current page
 * @param {boolean}  hasNext          whether Next is enabled
 * @param {boolean}  hasPrev          whether Previous is enabled
 * @param {Function} onPrev
 * @param {Function} onNext
 * @param {boolean}  loading          disables both buttons while true
 * @param {string}   itemLabel        "record" (default) — pluralized automatically
 */
export default function PaginationControls({
                                               pageNumber = 1,
                                               itemCount = 0,
                                               hasNext = false,
                                               hasPrev = false,
                                               onPrev,
                                               onNext,
                                               loading = false,
                                               itemLabel = 'record',
                                           }) {
    const plural = itemCount === 1 ? itemLabel : `${itemLabel}s`;

    return (
        <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
                Page <span className="font-semibold text-foreground">{pageNumber}</span>
                {itemCount > 0 && (
                    <>
                        {' '}· showing{' '}
                        <span className="font-semibold text-foreground">{itemCount}</span> {plural}
                    </>
                )}
            </p>
            <div className="flex items-center gap-2">
                <Button
                    variant="outline"
                    size="sm"
                    onClick={onPrev}
                    disabled={!hasPrev || loading}
                >
                    <ChevronLeft className="h-4 w-4 mr-1" /> Previous
                </Button>
                <Button
                    variant="outline"
                    size="sm"
                    onClick={onNext}
                    disabled={!hasNext || loading}
                >
                    Next <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
            </div>
        </div>
    );
}