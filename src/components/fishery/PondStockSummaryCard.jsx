import { Fish, Waves, Scale, TrendingUp } from 'lucide-react';

const fmtNum = (v) => (v == null ? '—' : Number(v).toLocaleString());
const fmtWeight = (v) =>
    v == null ? '—' : `${Number(v).toLocaleString(undefined, { maximumFractionDigits: 2 })} g`;

/**
 * Compact four-tile summary derived from the pond detail's `stock` field.
 * Renders neutrally when the pond has no stock yet.
 */
export default function PondStockSummaryCard({ stock }) {
    if (!stock || (stock.totalQuantity === 0 && (stock.species?.length ?? 0) === 0)) {
        return (
            <div className="rounded-2xl border border-dashed bg-muted/30 p-6 text-center">
                <Fish className="h-8 w-8 mx-auto mb-2 text-muted-foreground opacity-40" />
                <p className="text-sm font-medium text-muted-foreground">No stock in this pond</p>
                <p className="text-xs text-muted-foreground mt-1">
                    Add stock from the Stock tab to make the pond a feedable consumer.
                </p>
            </div>
        );
    }

    return (
        <div className="rounded-2xl border shadow-sm bg-white p-5 grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="flex items-start gap-3">
                <div className="h-10 w-10 rounded-lg bg-blue-50 flex items-center justify-center shrink-0">
                    <Fish className="h-5 w-5 text-blue-600" />
                </div>
                <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Total Headcount
                    </p>
                    <p className="text-xl font-extrabold tracking-tight mt-0.5">
                        {fmtNum(stock.totalQuantity)}
                    </p>
                </div>
            </div>

            <div className="flex items-start gap-3">
                <div className="h-10 w-10 rounded-lg bg-emerald-50 flex items-center justify-center shrink-0">
                    <Waves className="h-5 w-5 text-emerald-600" />
                </div>
                <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Species
                    </p>
                    <p className="text-sm font-medium mt-0.5 truncate" title={stock.species?.join(', ')}>
                        {stock.species?.length
                            ? stock.species.join(', ')
                            : <span className="text-muted-foreground">—</span>}
                    </p>
                </div>
            </div>

            <div className="flex items-start gap-3">
                <div className="h-10 w-10 rounded-lg bg-amber-50 flex items-center justify-center shrink-0">
                    <Scale className="h-5 w-5 text-amber-600" />
                </div>
                <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Avg Weight
                    </p>
                    <p className="text-sm font-medium mt-0.5">
                        {fmtWeight(stock.averageWeightG)}
                    </p>
                </div>
            </div>

            <div className="flex items-start gap-3">
                <div className="h-10 w-10 rounded-lg bg-violet-50 flex items-center justify-center shrink-0">
                    <TrendingUp className="h-5 w-5 text-violet-600" />
                </div>
                <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Dominant Stage
                    </p>
                    <p className="text-sm font-medium mt-0.5">
                        {stock.dominantStage || <span className="text-muted-foreground">—</span>}
                    </p>
                </div>
            </div>
        </div>
    );
}