import { AlertTriangle, Sparkles } from 'lucide-react';
import { formatNumber } from '@/utils/formatters';

const SUM_TOLERANCE = 0.5;

export default function AiForecastProposal({ lines, ingredientsMap }) {
    if (!lines || lines.length === 0) {
        return (
            <div className="rounded-xl border bg-white p-8 flex flex-col items-center gap-2 text-center">
                <Sparkles className="h-10 w-10 text-muted-foreground opacity-40" />
                <p className="text-sm text-muted-foreground">No proposal lines returned.</p>
            </div>
        );
    }

    const getIng = (id) => ingredientsMap?.get(id);

    const totalPercent = lines.reduce((sum, l) => sum + Number(l.inclusionPercent || 0), 0);
    const offTarget = Math.abs(totalPercent - 100) > SUM_TOLERANCE;
    const totalKg = lines.reduce((sum, l) => sum + Number(l.calculatedQuantityKg || 0), 0);

    const cpSum = lines.reduce((sum, l) => {
        const ing = getIng(l.ingredientId);
        const cp = l.crudeProteinPct != null
            ? Number(l.crudeProteinPct)
            : (ing && typeof ing === 'object' ? Number(ing.crudeProteinPct) : 0);
        return sum + (Number.isFinite(cp) ? cp * Number(l.inclusionPercent || 0) : 0);
    }, 0);
    const computedCp = totalPercent > 0 ? cpSum / totalPercent : null;

    return (
        <div className="space-y-3">
            <div className="rounded-xl border bg-white shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead className="bg-muted/30 border-b">
                        <tr className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                            <th className="text-left px-4 py-2.5">Ingredient</th>
                            <th className="text-right px-4 py-2.5">CP %</th>
                            <th className="text-right px-4 py-2.5">Inclusion %</th>
                            <th className="text-right px-4 py-2.5">Quantity (kg)</th>
                            <th className="text-left px-4 py-2.5 hidden md:table-cell">AI explanation</th>
                        </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                        {lines.map((l) => {
                            const ing = getIng(l.ingredientId);
                            const name = l.ingredientName
                                || (typeof ing === 'string' ? ing : ing?.name)
                                || `Ingredient ${String(l.ingredientId).slice(0, 8)}…`;
                            const cp = l.crudeProteinPct != null
                                ? l.crudeProteinPct
                                : (ing && typeof ing === 'object' ? ing.crudeProteinPct : null);
                            return (
                                <tr key={l.ingredientId}>
                                    <td className="px-4 py-3 align-top">
                                        <div className="font-medium text-gray-900 break-words">{name}</div>
                                    </td>
                                    <td className="px-4 py-3 text-right font-mono whitespace-nowrap align-top">
                                        {cp != null ? `${formatNumber(cp, { maximumFractionDigits: 2 })}%` : '—'}
                                    </td>
                                    <td className="px-4 py-3 text-right font-mono whitespace-nowrap align-top">
                                        {formatNumber(l.inclusionPercent, { maximumFractionDigits: 2 })}%
                                    </td>
                                    <td className="px-4 py-3 text-right font-mono whitespace-nowrap align-top">
                                        {formatNumber(l.calculatedQuantityKg, { maximumFractionDigits: 2 })}
                                    </td>
                                    <td className="px-4 py-3 hidden md:table-cell text-xs text-muted-foreground break-words">
                                        {l.aiExplanation || '—'}
                                    </td>
                                </tr>
                            );
                        })}
                        </tbody>
                        <tfoot className="bg-muted/20 border-t">
                        <tr className="text-xs font-semibold text-gray-700">
                            <td className="px-4 py-2.5 text-left">
                                Total
                                {computedCp != null && (
                                    <span className="ml-2 text-emerald-700">
                                        · CP {formatNumber(computedCp, { maximumFractionDigits: 2 })}%
                                    </span>
                                )}
                            </td>
                            <td />
                            <td className={`px-4 py-2.5 text-right font-mono ${offTarget ? 'text-amber-700' : 'text-emerald-700'}`}>
                                {formatNumber(totalPercent, { maximumFractionDigits: 2 })}%
                            </td>
                            <td className="px-4 py-2.5 text-right font-mono">
                                {formatNumber(totalKg, { maximumFractionDigits: 2 })}
                            </td>
                            <td className="hidden md:table-cell" />
                        </tr>
                        </tfoot>
                    </table>
                </div>
            </div>

            {offTarget && (
                <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
                    <span>
                        AI proposal sums to {formatNumber(totalPercent, { maximumFractionDigits: 2 })}%, not 100%.
                        Review carefully before approving.
                    </span>
                </div>
            )}
        </div>
    );
}