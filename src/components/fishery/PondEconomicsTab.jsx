import { useState } from 'react';
import { BarChart3, RefreshCw } from 'lucide-react';
import { useFisheryEconomics } from '@/hooks/useFisheryEconomics';
import { todayLocal } from '@/utils/dates';
import { Button } from '@/components/ui/button';
import EconomicsDateFilter from './EconomicsDateFilter';
import EconomicsSummary from './EconomicsSummary';

function defaultRange() {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    const from = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return { from, to: todayLocal() };
}

export default function PondEconomicsTab({ pondId, pondName }) {
    const [range, setRange] = useState(defaultRange);

    const { data, loading, error, refetch } = useFisheryEconomics(pondId, range.from, range.to);

    const invalidRange = !!(range.from && range.to && range.from > range.to);

    return (
        <div className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                    <h3 className="text-base font-semibold flex items-center gap-2">
                        <BarChart3 className="h-5 w-5 text-emerald-600 shrink-0" /> Economics
                    </h3>
                    <p className="text-sm text-muted-foreground mt-0.5">
                        Income, expenses, feed cost and profitability{pondName ? ` for ${pondName}` : ' for this pond'}.
                    </p>
                </div>
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => refetch?.()}
                    disabled={loading || invalidRange}
                    className="w-full sm:w-auto shrink-0"
                >
                    <RefreshCw className={`h-4 w-4 mr-1 ${loading ? 'animate-spin' : ''}`} />
                    Refresh
                </Button>
            </div>

            <EconomicsDateFilter
                from={range.from}
                to={range.to}
                onChange={setRange}
                disabled={loading}
            />

            {invalidRange && (
                <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                    Adjust the date range: <strong>From</strong> must be on or before <strong>To</strong>.
                </div>
            )}

            {!invalidRange && loading && !data && (
                <div className="rounded-xl border bg-white p-10 text-center text-muted-foreground">
                    Computing economics…
                </div>
            )}

            {!invalidRange && error && !loading && (
                <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                    {typeof error === 'string' ? error : 'Failed to compute economics.'}
                </div>
            )}

            {!invalidRange && data && <EconomicsSummary data={data} />}
        </div>
    );
}