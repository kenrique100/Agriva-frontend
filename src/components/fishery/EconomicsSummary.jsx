import {
    AlertTriangle, TrendingUp, TrendingDown, Wallet, Package,
    CircleDollarSign, Scale, Wheat, Egg, Info,
} from 'lucide-react';
import { formatCurrency, formatNumber } from '@/utils/formatters';

const fmtAmt = (v, currency) => {
    if (v == null) return '—';
    return formatCurrency(v, currency || 'XAF');
};

const fmtNum = (v, suffix = '') => {
    if (v == null) return '—';
    return `${formatNumber(v, { maximumFractionDigits: 2 })}${suffix}`;
};

const fmtPct = (v) => (v == null ? '—' : `${formatNumber(v, { maximumFractionDigits: 2 })}%`);

/**
 * Try to pull the two conflicting currencies out of the backend's note,
 * which has the format: "... different currencies (XAF vs USD). ...".
 * Falls back to nulls if the format ever changes.
 */
function parseMixedCurrencies(note) {
    if (!note) return { income: null, expense: null };
    const m = String(note).match(/\(([A-Z]{3})\s+vs\s+([A-Z]{3})\)/);
    if (m) return { income: m[1], expense: m[2] };
    return { income: null, expense: null };
}

export default function EconomicsSummary({ data }) {
    if (!data) return null;

    const currency = data.currency || 'XAF';
    const mixed = data.mixedCurrency === true;
    const mixedCur = mixed ? parseMixedCurrencies(data.note) : { income: null, expense: null };

    const incomeCurrency  = mixed ? (mixedCur.income  || currency) : currency;
    const expenseCurrency = mixed ? (mixedCur.expense || null)     : currency;
    const feedCurrency    = mixed ? null                           : currency;

    const profitPositive = !mixed && data.profit != null && Number(data.profit) >= 0;

    return (
        <div className="space-y-4">
            {mixed && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
                    <div className="min-w-0">
                        <p className="font-medium">Mixed currencies in range</p>
                        <p className="text-xs mt-0.5 break-words">
                            {data.note || 'Income and expenses are recorded in different currencies. Combined profit and cost-per-kg are not computed.'}
                        </p>
                        {mixedCur.income && mixedCur.expense && (
                            <p className="text-xs mt-1 font-mono">
                                Income: <strong>{mixedCur.income}</strong> · Expenses: <strong>{mixedCur.expense}</strong>
                            </p>
                        )}
                    </div>
                </div>
            )}

            {/* Primary financials */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <Card
                    icon={TrendingUp}
                    label="Income"
                    value={fmtAmt(data.incomeTotal, incomeCurrency)}
                    sub={`${formatNumber(data.incomeRecords ?? 0)} record${(data.incomeRecords ?? 0) === 1 ? '' : 's'}`}
                    tone="emerald"
                />
                <Card
                    icon={TrendingDown}
                    label="Expenses"
                    value={fmtAmt(data.expenseTotal, expenseCurrency)}
                    sub={
                        mixed
                            ? `${formatNumber(data.expenseRecords ?? 0)} records · mixed currency`
                            : `${formatNumber(data.expenseRecords ?? 0)} record${(data.expenseRecords ?? 0) === 1 ? '' : 's'}`
                    }
                    tone="red"
                />
                <Card
                    icon={Wheat}
                    label="Feed cost"
                    value={fmtAmt(data.feedCost, feedCurrency)}
                    sub={data.feedKg != null ? `${formatNumber(data.feedKg, { maximumFractionDigits: 1 })} kg fed` : '—'}
                    tone="amber"
                />
                <Card
                    icon={Wallet}
                    label="Total cost"
                    value={mixed ? '—' : fmtAmt(data.totalCost, currency)}
                    sub={mixed ? 'Not combined (mixed currencies)' : 'Expenses + feed'}
                    tone="blue"
                />
            </div>

            {/* Profit + per-kg metrics */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <Card
                    icon={CircleDollarSign}
                    label="Profit"
                    value={mixed ? '—' : fmtAmt(data.profit, currency)}
                    sub={mixed ? 'Not computed (mixed currencies)' : ''}
                    tone={mixed ? 'gray' : (profitPositive ? 'emerald' : 'red')}
                />
                <Card
                    icon={Scale}
                    label="Cost / kg harvested"
                    value={mixed ? '—' : (data.costPerKgHarvested != null ? formatCurrency(data.costPerKgHarvested, currency) : '—')}
                    sub={mixed ? 'Not computed (mixed currencies)' : ''}
                    tone="blue"
                />
                <Card
                    icon={Package}
                    label="Harvested"
                    value={fmtNum(data.harvestedKg, ' kg')}
                    sub={`${formatNumber(data.harvestedCount ?? 0)} head`}
                    tone="emerald"
                />
                <Card
                    icon={Egg}
                    label="Feed used"
                    value={fmtNum(data.feedKg, ' kg')}
                    sub=""
                    tone="amber"
                />
            </div>

            {/* Optional nested blocks (rendered only when backend populates them) */}
            {data.revenue && (
                <Section title="Revenue breakdown">
                    <Row label="Sales"            value={fmtAmt(data.revenue.sales, currency)} />
                    <Row label="Received"         value={fmtAmt(data.revenue.received, currency)} />
                    <Row label="Receivable"       value={fmtAmt(data.revenue.receivable, currency)} />
                    <Row label="Harvest kg"       value={fmtNum(data.revenue.harvestKg, ' kg')} />
                    <Row label="Avg. price / kg"  value={data.revenue.avgPricePerKg != null ? formatCurrency(data.revenue.avgPricePerKg, currency) : '—'} />
                </Section>
            )}

            {data.costs && (
                <Section title="Cost breakdown">
                    {data.costs.booked && (
                        <Row label="Booked costs" value={fmtAmt(data.costs.booked.total, currency)} />
                    )}
                    {data.costs.allocated && (
                        <Row label="Allocated (feed)" value={fmtAmt(data.costs.allocated.feed, currency)} />
                    )}
                    {data.costs.estimated && (
                        <>
                            <Row label="Estimated energy" value={fmtAmt(data.costs.estimated.energy, currency)} />
                            <Row label="Estimated depreciation" value={fmtAmt(data.costs.estimated.depreciation, currency)} />
                        </>
                    )}
                    {data.costs.unbooked && (
                        <Row
                            label={`Unbooked (${formatNumber(data.costs.unbooked.count ?? 0)})`}
                            value={fmtAmt(data.costs.unbooked.amount, currency)}
                        />
                    )}
                </Section>
            )}

            {data.production && (
                <Section title="Production">
                    <Row label="Harvested kg"    value={fmtNum(data.production.harvestedKg, ' kg')} />
                    <Row label="Harvested count" value={fmtNum(data.production.harvestedCount)} />
                    <Row label="FCR"             value={data.production.fcr != null ? formatNumber(data.production.fcr, { maximumFractionDigits: 2 }) : '—'} />
                </Section>
            )}

            {data.metrics && (
                <Section title="Metrics">
                    <Row label="Gross margin"         value={fmtAmt(data.metrics.grossMargin, currency)} />
                    <Row label="Gross margin %"       value={fmtPct(data.metrics.grossMarginPct)} />
                    <Row label="Cost per kg produced" value={data.metrics.costPerKgProduced != null ? formatCurrency(data.metrics.costPerKgProduced, currency) : '—'} />
                    <Row label="Break-even price / kg" value={data.metrics.breakEvenPricePerKg != null ? formatCurrency(data.metrics.breakEvenPricePerKg, currency) : '—'} />
                </Section>
            )}

            {data.note && !mixed && (
                <div className="rounded-md border bg-muted/40 p-3 text-xs text-muted-foreground flex items-start gap-2">
                    <Info className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                    <span className="break-words">{data.note}</span>
                </div>
            )}
        </div>
    );
}

function Card({ icon: Icon, label, value, sub, tone = 'gray' }) {
    const toneCls = {
        emerald: 'bg-emerald-50 text-emerald-700',
        red:     'bg-red-50 text-red-700',
        amber:   'bg-amber-50 text-amber-800',
        blue:    'bg-blue-50 text-blue-700',
        gray:    'bg-gray-100 text-gray-700',
    }[tone] || 'bg-gray-100 text-gray-700';

    return (
        <div className="rounded-xl border bg-white p-3 sm:p-4 shadow-sm">
            <div className="flex items-center gap-2 mb-2">
                <div className={`h-7 w-7 rounded-md flex items-center justify-center shrink-0 ${toneCls}`}>
                    <Icon className="h-3.5 w-3.5" />
                </div>
                <p className="text-xs font-medium text-muted-foreground truncate">{label}</p>
            </div>
            <p className="text-base sm:text-lg font-bold text-gray-900 tabular-nums break-words">{value}</p>
            {sub && <p className="text-[11px] text-muted-foreground mt-0.5 break-words">{sub}</p>}
        </div>
    );
}

function Section({ title, children }) {
    return (
        <div className="rounded-xl border bg-white p-4 shadow-sm">
            <h4 className="text-sm font-semibold text-gray-900 mb-3">{title}</h4>
            <div className="space-y-2">{children}</div>
        </div>
    );
}

function Row({ label, value }) {
    return (
        <div className="flex items-center justify-between text-sm gap-3">
            <span className="text-muted-foreground">{label}</span>
            <span className="font-medium tabular-nums text-right break-words">{value}</span>
        </div>
    );
}