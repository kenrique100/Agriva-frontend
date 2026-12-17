import { ArrowUpRight, ArrowDownRight } from 'lucide-react';

export default function StatCard({
                                     // New API
                                     label,
                                     value,
                                     sub,
                                     delta,
                                     deltaTone = 'up',
                                     hint,
                                     // Legacy API
                                     title,
                                     trend,
                                     trendUp,
                                 }) {
    const finalLabel = label ?? title ?? '';
    const looksLikeDelta = (s) =>
        typeof s === 'string' && /^[+-]?\d/.test(s.trim());
    const legacyAsDelta = trendUp !== undefined && looksLikeDelta(trend);

    const finalDelta = delta ?? (legacyAsDelta ? trend : null);
    const finalSub = sub ?? (legacyAsDelta ? null : trend);
    const finalTone = deltaTone ?? (trendUp === false ? 'down' : 'up');
    const up = finalTone === 'up';

    return (
        <div className="rounded-xl border bg-white shadow-sm p-4">
            <p className="text-xs font-semibold text-muted-foreground">{finalLabel}</p>
            <p className="text-2xl font-extrabold tracking-tight mt-1">{value}</p>
            <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground flex-wrap">
                {finalDelta != null && (
                    <span className={`inline-flex items-center gap-0.5 font-semibold ${up ? 'text-emerald-700' : 'text-red-600'}`}>
                        {up ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                        {finalDelta}
                    </span>
                )}
                {finalSub && <span>{finalSub}</span>}
                {hint && <span className="ml-auto">{hint}</span>}
            </div>
        </div>
    );
}