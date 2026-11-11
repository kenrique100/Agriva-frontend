import {
    Percent, AlertTriangle, Info, RefreshCw, TrendingUp, Scale,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { formatDate } from '@/utils/formatters';

const fmtNum = (v) =>
    v == null ? '—' : Number(v).toLocaleString(undefined, { maximumFractionDigits: 2 });
const fmtKg = (v) =>
    v == null ? '—' : `${Number(v).toLocaleString(undefined, { maximumFractionDigits: 4 })} kg`;
const fmtFcr = (v) =>
    v == null ? '—' : Number(v).toFixed(4);

/**
 * Feed Conversion Ratio summary. Handles both the happy path (fcr computed)
 * and the not-computable path (fcr null + note explaining why).
 */
export default function FcrCard({ data, loading, error, onRefresh }) {
    if (error) {
        return (
            <Card className="border-0 shadow-sm">
                <CardContent className="p-6 text-sm text-red-600">
                    Could not load FCR: {error}
                </CardContent>
            </Card>
        );
    }

    if (loading) {
        return (
            <Card className="border-0 shadow-sm">
                <CardContent className="p-6 text-sm text-muted-foreground">
                    Computing FCR…
                </CardContent>
            </Card>
        );
    }

    if (!data) return null;

    const notComputable = data.fcr == null;

    return (
        <div className="space-y-4">
            {/* Big FCR tile */}
            <Card className={`border shadow-sm ${
                notComputable
                    ? 'bg-gradient-to-br from-amber-50 to-amber-100/40 border-amber-200'
                    : 'bg-gradient-to-br from-emerald-50 to-emerald-100/40 border-emerald-200'
            }`}>
                <CardContent className="p-6">
                    <div className="flex items-start justify-between gap-4">
                        <div className="flex items-start gap-4">
                            <div className={`h-14 w-14 rounded-xl flex items-center justify-center shrink-0 ${
                                notComputable ? 'bg-amber-100' : 'bg-emerald-100'
                            }`}>
                                {notComputable
                                    ? <AlertTriangle className="h-7 w-7 text-amber-600" />
                                    : <Percent className="h-7 w-7 text-emerald-600" />}
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                    Feed Conversion Ratio
                                </p>
                                <p className={`text-4xl font-extrabold tracking-tight mt-1 ${
                                    notComputable ? 'text-amber-700' : 'text-emerald-700'
                                }`}>
                                    {notComputable ? '—' : fmtFcr(data.fcr)}
                                </p>
                                {notComputable ? (
                                    <p className="text-sm text-amber-900 mt-1 max-w-md">
                                        {data.note || 'FCR is not computable for this batch right now.'}
                                    </p>
                                ) : (
                                    <p className="text-sm text-emerald-800 mt-1">
                                        kg of feed per kg of live-weight gain
                                    </p>
                                )}
                            </div>
                        </div>
                        {onRefresh && (
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={onRefresh}
                                title="Refresh FCR"
                            >
                                <RefreshCw className="h-4 w-4" />
                            </Button>
                        )}
                    </div>

                    {!notComputable && (
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-6 border-t border-emerald-200">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                    Feed Consumed
                                </p>
                                <p className="text-sm font-bold mt-0.5">{fmtKg(data.feedConsumedKg)}</p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                    Weight Gain
                                </p>
                                <p className="text-sm font-bold mt-0.5">{fmtKg(data.weightGainKg)}</p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                    Initial Biomass
                                </p>
                                <p className="text-sm font-bold mt-0.5">{fmtKg(data.initialBiomassKg)}</p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                    Current Biomass
                                </p>
                                <p className="text-sm font-bold mt-0.5">{fmtKg(data.currentBiomassKg)}</p>
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Breakdown card */}
            <Card className="border-0 shadow-sm">
                <CardContent className="p-5">
                    <p className="text-sm font-semibold mb-3 flex items-center gap-2">
                        <Info className="h-4 w-4 text-muted-foreground" />
                        How it's computed
                    </p>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div className="flex items-start gap-2">
                            <Scale className="h-4 w-4 text-slate-500 mt-0.5 shrink-0" />
                            <div>
                                <p className="text-xs text-muted-foreground">Initial count</p>
                                <p className="font-medium">{fmtNum(data.initialCount)}</p>
                            </div>
                        </div>
                        <div className="flex items-start gap-2">
                            <Scale className="h-4 w-4 text-slate-500 mt-0.5 shrink-0" />
                            <div>
                                <p className="text-xs text-muted-foreground">Current count</p>
                                <p className="font-medium">{fmtNum(data.currentCount)}</p>
                            </div>
                        </div>
                        <div className="flex items-start gap-2">
                            <TrendingUp className="h-4 w-4 text-slate-500 mt-0.5 shrink-0" />
                            <div>
                                <p className="text-xs text-muted-foreground">Initial avg weight</p>
                                <p className="font-medium">
                                    {data.initialAvgWeightG != null
                                        ? `${fmtNum(data.initialAvgWeightG)} g`
                                        : '—'}
                                </p>
                            </div>
                        </div>
                        <div className="flex items-start gap-2">
                            <TrendingUp className="h-4 w-4 text-slate-500 mt-0.5 shrink-0" />
                            <div>
                                <p className="text-xs text-muted-foreground">Current avg weight</p>
                                <p className="font-medium">
                                    {data.currentAvgWeightG != null
                                        ? `${fmtNum(data.currentAvgWeightG)} g`
                                        : '—'}
                                </p>
                            </div>
                        </div>
                    </div>
                    <div className="mt-4 pt-3 border-t text-xs text-muted-foreground">
                        Window:{' '}
                        {data.from ? formatDate(data.from) : '—'}
                        {' → '}
                        {data.to ? formatDate(data.to) : '—'}
                        {' · '}
                        Feed is read live from the Feeding hub; no balance is duplicated here.
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}