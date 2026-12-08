import StatCard from '@/components/feeding/StatCard';
import { formatNumber } from '@/utils/formatters';

export default function FisheryStatCards({ summary, loading }) {
    const w = (v) => (v == null ? '—' : `${formatNumber(v, { maximumFractionDigits: 1 })}`);

    const fishValue = loading ? '…' : formatNumber(summary?.totalFish ?? '—');
    const biomassValue = loading
        ? '…'
        : (summary?.totalBiomassKg != null ? `${w(summary.totalBiomassKg)} kg` : '—');
    const mortalityValue = loading ? '…' : formatNumber(summary?.mortality30d ?? '—');
    const avgWeightValue = loading
        ? '…'
        : (summary?.avgWeightG != null ? `${w(summary.avgWeightG)} g` : '—');

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
                title="Fish in stock"
                value={fishValue}
                trend="Across all ponds"
            />
            <StatCard
                title="Biomass"
                value={biomassValue}
                trend="Estimated"
            />
            <StatCard
                title="Mortality (30 d)"
                value={mortalityValue}
                trend={
                    summary?.mortalityRate30dPct != null
                        ? `${summary.mortalityRate30dPct}% rate`
                        : ''
                }
            />
            <StatCard
                title="Avg weight"
                value={avgWeightValue}
                trend="Weighted"
            />
        </div>
    );
}