import { Badge } from '@/components/ui/badge';

/**
 * Color-coded stock-on-hand chip for an ingredient row.
 *
 * Thresholds (aligned with `IngredientRepository` convention):
 *   < 100  → red    (low — replenish soon)
 *   < 500  → amber  (getting low)
 *   ≥ 500  → green  (healthy)
 *
 * A null `currentStock` means "no replenishment has ever happened" — the
 * IngredientStock row simply doesn't exist yet (backend semantics), so we
 * show a muted "Not stocked" label instead of "0 KG".
 */
export default function IngredientStockBadge({ currentStock, unit = 'KG' }) {
    if (!currentStock) {
        return <span className="text-xs text-muted-foreground italic">Not stocked</span>;
    }

    const qty = Number(currentStock.quantityOnHand ?? 0);
    const stockUnit = currentStock.unit || unit;

    let tone = 'bg-emerald-100 text-emerald-700 border-emerald-200';
    if (qty < 100) {
        tone = 'bg-red-100 text-red-700 border-red-200';
    } else if (qty < 500) {
        tone = 'bg-amber-100 text-amber-700 border-amber-200';
    }

    return (
        <Badge variant="outline" className={`text-xs font-semibold border ${tone}`}>
            {qty.toLocaleString()} {stockUnit}
        </Badge>
    );
}