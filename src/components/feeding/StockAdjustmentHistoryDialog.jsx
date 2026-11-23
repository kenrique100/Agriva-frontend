import { useState } from 'react';
import { useIngredientStockAdjustments } from '@/hooks/useIngredients';
import { formatDateTime, fmtNum } from '@/utils/formatters';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import PaginationControls from '@/components/shared/PaginationControls';
import { History } from 'lucide-react';

const PAGE_SIZE = 10;

const TYPE_COLORS = {
    ABSOLUTE_SET: 'bg-blue-50 text-blue-700 border-blue-200',
    WRITEOFF:     'bg-red-50 text-red-700 border-red-200',
    DELTA:        'bg-amber-50 text-amber-700 border-amber-200',
};

export default function StockAdjustmentHistoryDialog({ open, ingredient, onClose }) {
    const [page, setPage] = useState(0);
    const { data, loading } = useIngredientStockAdjustments(
        ingredient?.id, page, PAGE_SIZE, open);
    const items = data?.content || [];
    const totalPages = data?.totalPages ?? 1;
    const hasNext = data?.hasNext === true;
    const hasPrev = data?.hasPrevious === true;

    if (!ingredient) return null;

    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="sm:max-w-[720px]">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <History className="h-5 w-5 text-primary-600" />
                        Stock Adjustment History — {ingredient.name}
                    </DialogTitle>
                </DialogHeader>

                <div className="space-y-3">
                    {loading && items.length === 0 && (
                        <div className="text-sm text-gray-500 py-6 text-center">Loading…</div>
                    )}
                    {!loading && items.length === 0 && (
                        <div className="text-sm text-gray-500 py-6 text-center">
                            No adjustments recorded yet.
                        </div>
                    )}
                    {items.map((a) => {
                        const delta = Number(a.delta ?? 0);
                        return (
                            <div key={a.id} className="rounded-lg border border-gray-100 bg-white p-3">
                                <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                        <div className="flex items-center gap-2">
                                            <span className={`text-[10px] uppercase font-semibold px-2 py-0.5 rounded border ${TYPE_COLORS[a.adjustmentType] || 'bg-gray-50 text-gray-700 border-gray-200'}`}>
                                                {a.adjustmentType}
                                            </span>
                                            <span className="text-xs text-gray-500">
                                                {formatDateTime(a.performedAt)}
                                            </span>
                                        </div>
                                        <p className="text-sm text-gray-800 mt-1.5">
                                            {fmtNum(a.previousQuantity)} → <span className="font-semibold">{fmtNum(a.newQuantity)}</span> {a.unit}
                                        </p>
                                        <p className="text-xs text-gray-500 mt-1 italic">"{a.reason}"</p>
                                    </div>
                                    <span className={`text-sm font-bold whitespace-nowrap ${delta > 0 ? 'text-emerald-600' : delta < 0 ? 'text-red-600' : 'text-gray-600'}`}>
                                        {delta > 0 ? '+' : ''}{fmtNum(delta)}
                                    </span>
                                </div>
                            </div>
                        );
                    })}
                </div>

                {(items.length > 0 || page > 0) && (
                    <PaginationControls
                        pageNumber={page + 1}
                        totalPages={totalPages}
                        hasNext={hasNext}
                        hasPrev={hasPrev}
                        onNext={() => setPage((p) => p + 1)}
                        onPrev={() => setPage((p) => Math.max(0, p - 1))}
                        onPageNumberChange={(n) => setPage(n - 1)}
                        loading={loading}
                        itemCount={items.length}
                        itemLabel="adjustment"
                    />
                )}
            </DialogContent>
        </Dialog>
    );
}