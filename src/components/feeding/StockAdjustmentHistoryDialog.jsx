import { useIngredientStockAdjustments } from '@/hooks/useIngredients';
import { formatDateTime, fmtKg } from '@/utils/formatters';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { History } from 'lucide-react';

export default function StockAdjustmentHistoryDialog({ open, ingredient, onClose }) {
    const { data: res, loading, error } = useIngredientStockAdjustments(
        ingredient?.id, 0, 50, open && !!ingredient
    );
    if (!ingredient) return null;
    const rows = res?.content || [];

    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="sm:max-w-[720px] max-h-[85vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <History className="h-5 w-5 text-primary-600" />
                        Stock Adjustment History — {ingredient.name}
                    </DialogTitle>
                </DialogHeader>

                {loading && <p className="text-sm text-muted-foreground py-4">Loading…</p>}
                {error && <p className="text-sm text-red-600 py-4">{error}</p>}

                {!loading && !error && rows.length === 0 && (
                    <p className="text-sm text-muted-foreground py-8 text-center">
                        No adjustments recorded yet.
                    </p>
                )}

                {!loading && !error && rows.length > 0 && (
                    <div className="border rounded-md overflow-hidden">
                        <table className="w-full text-sm">
                            <thead className="bg-muted/30 border-b text-xs uppercase text-muted-foreground">
                            <tr>
                                <th className="text-left px-3 py-2">When</th>
                                <th className="text-right px-3 py-2">Previous</th>
                                <th className="text-right px-3 py-2">New</th>
                                <th className="text-right px-3 py-2">Delta</th>
                                <th className="text-left px-3 py-2">Type</th>
                                <th className="text-left px-3 py-2">Reason</th>
                            </tr>
                            </thead>
                            <tbody className="divide-y">
                            {rows.map((a) => (
                                <tr key={a.id}>
                                    <td className="px-3 py-2 whitespace-nowrap text-xs">
                                        {formatDateTime(a.performedAt)}
                                    </td>
                                    <td className="px-3 py-2 text-right">{fmtKg(a.previousQuantity)}</td>
                                    <td className="px-3 py-2 text-right">{fmtKg(a.newQuantity)}</td>
                                    <td className={`px-3 py-2 text-right font-medium ${
                                        Number(a.delta) >= 0 ? 'text-emerald-600' : 'text-red-600'
                                    }`}>
                                        {Number(a.delta) > 0 ? '+' : ''}{fmtKg(a.delta)}
                                    </td>
                                    <td className="px-3 py-2 text-xs">{a.adjustmentType}</td>
                                    <td className="px-3 py-2 text-xs text-muted-foreground max-w-[220px] truncate">
                                        {a.reason || '—'}
                                    </td>
                                </tr>
                            ))}
                            </tbody>
                        </table>
                    </div>
                )}

                <DialogFooter>
                    <Button variant="outline" onClick={onClose}>Close</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}