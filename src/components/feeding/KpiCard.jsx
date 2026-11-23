import { TrendingUp, TrendingDown } from 'lucide-react';

export default function KpiCard({ label, value, sub, delta, deltaTone = 'up', tone }) {
    const up = deltaTone === 'up';
    return (
        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
            <p className="text-sm font-medium text-gray-500 mb-1">{label}</p>
            <h3 className="text-2xl font-bold text-gray-900">{value}</h3>
            <div className="flex flex-wrap items-center gap-1.5 mt-1 text-xs text-gray-500">
                {delta != null && (
                    <span className={`inline-flex items-center gap-0.5 font-medium ${tone || (up ? 'text-emerald-600' : 'text-red-500')}`}>
                        {up ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                        {delta}
                    </span>
                )}
                {sub && <span>{sub}</span>}
            </div>
        </div>
    );
}