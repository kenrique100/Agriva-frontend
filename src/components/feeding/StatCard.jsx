import { ArrowUpRight, ArrowDownRight } from 'lucide-react';

export default function StatCard({ label, value, sub, delta, deltaTone = 'up', hint }) {
    const up = deltaTone === 'up';
    return (
        <div className="rounded-xl border bg-white shadow-sm p-4">
            <p className="text-xs font-semibold text-muted-foreground">{label}</p>
            <p className="text-2xl font-extrabold tracking-tight mt-1">{value}</p>
            <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground flex-wrap">
                {delta != null && (
                    <span className={`inline-flex items-center gap-0.5 font-semibold ${up ? 'text-emerald-700' : 'text-red-600'}`}>
                        {up ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                        {delta}
                    </span>
                )}
                {sub && <span>{sub}</span>}
                {hint && <span className="ml-auto">{hint}</span>}
            </div>
        </div>
    );
}