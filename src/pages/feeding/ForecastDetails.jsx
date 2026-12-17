import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useFetch } from '@/hooks/useFetch';
import { useAuth } from '@/context/AuthContext';
import { formatDate, formatDateTime, fmtKg, fmtNum, fmtPct, fmtTonne, extractErrorMessage } from '@/utils/formatters';
import {
    ArrowLeft, Calculator, AlertTriangle, Package, Layers,
    Droplets, Target, Cpu, TrendingUp,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    DataTable, DataTableHeader, DataTableHead, DataTableBody, DataTableRow, DataTableCell,
} from '@/components/shared/DataTable';
import FlashBanner from '@/components/shared/FlashBanner';
import CreateProductionDialog from '@/components/feeding/CreateProductionDialog';

export default function ForecastDetails() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    const isMaster = user?.role === 'MASTER' || user?.role === 'ADMIN';

    const { data: forecast, loading, error, refetch } = useFetch(
        id ? `/feeding/forecasts/${id}` : null
    );

    const [showProduce, setShowProduce] = useState(false);
    const [flash, setFlash] = useState(null);

    if (loading) {
        return <div className="p-8 text-center text-muted-foreground">Loading forecast…</div>;
    }

    if (error || !forecast) {
        return (
            <div className="max-w-xl mx-auto mt-8 rounded-xl border border-red-200 bg-red-50 p-6">
                <div className="flex items-start gap-3">
                    <AlertTriangle className="h-6 w-6 mt-0.5 text-red-600 shrink-0" />
                    <div>
                        <h2 className="font-bold text-red-900">Forecast not found</h2>
                        <p className="text-sm text-red-800 mt-1">
                            {typeof error === 'string'
                                ? error
                                : 'This forecast may have been deleted or belongs to another farm.'}
                        </p>
                        <Button
                            variant="outline"
                            size="sm"
                            className="mt-4"
                            onClick={() => navigate('/feeding/forecasts')}
                        >
                            <ArrowLeft className="h-4 w-4 mr-1" /> Back to Forecasts
                        </Button>
                    </div>
                </div>
            </div>
        );
    }

    const stages = forecast.stages || [];

    return (
        <div className="space-y-6 max-w-6xl mx-auto p-4 sm:p-6 lg:p-8">
            <div className="flex items-center justify-between">
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => navigate('/feeding/forecasts')}
                    className="-ml-2"
                >
                    <ArrowLeft className="h-4 w-4 mr-1" /> Back to Forecasts
                </Button>
                {isMaster && (
                    <Button
                        className="bg-[#0B4E2E] hover:bg-[#0D5F3B] text-white"
                        onClick={() => setShowProduce(true)}
                    >
                        <Package className="h-4 w-4 mr-2" /> Produce Feed
                    </Button>
                )}
            </div>

            <FlashBanner flash={flash} onClose={() => setFlash(null)} />

            {/* Header card */}
            <div className="bg-white rounded-2xl border shadow-sm p-6">
                <div className="flex flex-wrap items-center gap-2 mb-2">
                    <Calculator className="h-6 w-6 text-primary-600" />
                    <h1 className="text-2xl font-bold tracking-tight">
                        {forecast.species} — Demand Forecast
                    </h1>
                    <Badge variant="outline" className="font-mono text-xs">
                        {forecast.consumerType}
                    </Badge>
                    {forecast.feedShortageFlag && (
                        <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">
                            Shortage flagged
                        </Badge>
                    )}
                </div>
                <p className="text-sm text-muted-foreground">
                    Created {formatDateTime(forecast.createdAt)} · Algorithm{' '}
                    <span className="font-mono text-xs">{forecast.algorithmVersion || '—'}</span>
                </p>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-6 border-t">
                    <div>
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            Total Feed
                        </p>
                        <p className="text-lg font-bold mt-1">{fmtTonne(forecast.totalFeedKg)}</p>
                        <p className="text-xs text-muted-foreground">{fmtKg(forecast.totalFeedKg)}</p>
                    </div>
                    <div>
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            Duration
                        </p>
                        <p className="text-lg font-bold mt-1">{forecast.totalDays} d</p>
                        <p className="text-xs text-muted-foreground">
                            Avg {fmtKg(forecast.averageDailyFeedKg)}/day
                        </p>
                    </div>
                    <div>
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            Target / Computed CP
                        </p>
                        <p className="text-lg font-bold mt-1">
                            {fmtPct(forecast.targetCpValue)}
                            {forecast.computedCpValue != null && (
                                <span className="text-emerald-600">
                                    {' '}→ {fmtPct(forecast.computedCpValue)}
                                </span>
                            )}
                        </p>
                    </div>
                    <div>
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            Head / Weights
                        </p>
                        <p className="text-lg font-bold mt-1">{fmtNum(forecast.numberOfHead)} head</p>
                        <p className="text-xs text-muted-foreground">
                            {fmtKg(forecast.initialWeightKg)} → {fmtKg(forecast.targetWeightKg)}
                        </p>
                    </div>
                </div>
            </div>

            {/* Stages */}
            <Card className="border-0 shadow-sm">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                        <Layers className="h-5 w-5 text-muted-foreground" />
                        Feeding Stages ({stages.length})
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                    <DataTable>
                        <DataTableHeader>
                            <DataTableHead>Stage</DataTableHead>
                            <DataTableHead align="right">Days</DataTableHead>
                            <DataTableHead align="right">Feed / day</DataTableHead>
                            <DataTableHead align="right">Meals / day</DataTableHead>
                            <DataTableHead align="right">Stage total</DataTableHead>
                        </DataTableHeader>
                        <DataTableBody>
                            {stages.length === 0 ? (
                                <DataTableRow>
                                    <DataTableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                                        No stages recorded.
                                    </DataTableCell>
                                </DataTableRow>
                            ) : stages.map((s, i) => (
                                <DataTableRow key={s.stageIndex ?? i}>
                                    <DataTableCell>
                                        <div className="font-semibold text-gray-900">{s.stageName}</div>
                                        <div className="text-xs text-gray-500">
                                            {fmtKg(s.startWeightKg)} → {fmtKg(s.endWeightKg)}
                                        </div>
                                    </DataTableCell>
                                    <DataTableCell align="right">{s.daysInStage} d</DataTableCell>
                                    <DataTableCell align="right">{fmtKg(s.dailyFeedRequirementKg)}</DataTableCell>
                                    <DataTableCell align="right">{s.feedingTimesPerDay}</DataTableCell>
                                    <DataTableCell align="right" className="font-bold">
                                        {fmtKg(s.feedConsumedKg)}
                                    </DataTableCell>
                                </DataTableRow>
                            ))}
                        </DataTableBody>
                    </DataTable>
                </CardContent>
            </Card>

            {/* Inputs / metadata */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card className="border-0 shadow-sm">
                    <CardHeader>
                        <CardTitle className="text-base">Inputs</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <dl className="space-y-3 text-sm">
                            <div className="flex justify-between">
                                <dt className="text-gray-500 flex items-center gap-2">
                                    <Droplets className="h-4 w-4 text-blue-500" /> Water temperature
                                </dt>
                                <dd className="font-semibold">
                                    {forecast.waterTemperatureC != null
                                        ? `${forecast.waterTemperatureC} °C` : '—'}
                                </dd>
                            </div>
                            <div className="flex justify-between">
                                <dt className="text-gray-500 flex items-center gap-2">
                                    <Target className="h-4 w-4 text-emerald-500" /> Target CP
                                </dt>
                                <dd className="font-semibold">{fmtPct(forecast.targetCpValue)}</dd>
                            </div>
                            <div className="flex justify-between">
                                <dt className="text-gray-500 flex items-center gap-2">
                                    <Cpu className="h-4 w-4 text-purple-500" /> Algorithm
                                </dt>
                                <dd className="font-mono text-xs bg-gray-50 px-2 py-1 rounded">
                                    {forecast.algorithmVersion || '—'}
                                </dd>
                            </div>
                            <div className="flex justify-between">
                                <dt className="text-gray-500 flex items-center gap-2">
                                    <TrendingUp className="h-4 w-4 text-amber-500" /> Estimated available
                                </dt>
                                <dd className="font-semibold">{fmtKg(forecast.estimatedAvailableKg)}</dd>
                            </div>
                        </dl>
                    </CardContent>
                </Card>

                <Card className="border-0 shadow-sm">
                    <CardHeader>
                        <CardTitle className="text-base">Production Status</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-sm text-muted-foreground">
                            A demand forecast is <strong>not</strong> a formulation.
                            Use <strong>Produce Feed</strong> to atomically create a formulation
                            and a feed batch from this forecast. The resulting formulation ID
                            will then appear in the response and can be opened from the
                            Formulations page.
                        </p>
                    </CardContent>
                </Card>
            </div>

            {isMaster && (
                <CreateProductionDialog
                    open={showProduce}
                    onClose={() => setShowProduce(false)}
                    forecast={forecast}
                    onSaved={(feedBatch, result) => {
                        setShowProduce(false);
                        const replay = result?.replayed === true;
                        setFlash({
                            type: 'success',
                            text: replay
                                ? 'Already produced (idempotent replay) — no new batch created.'
                                : `Feed produced (${fmtKg(feedBatch?.producedKg)}) and added to store.`,
                        });
                        refetch();
                    }}
                />
            )}
        </div>
    );
}