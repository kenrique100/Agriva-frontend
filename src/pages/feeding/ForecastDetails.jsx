import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useForecast, useDeleteForecast } from '@/hooks/useForecasts.js';
import { extractErrorMessage, formatDateTime, fmtPct } from '@/utils/formatters.js';
import {
    ArrowLeft, Calculator, AlertTriangle, Layers, Sparkles, Package,
    Pencil, Trash2,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import {
    DataTable, DataTableHeader, DataTableHead, DataTableBody,
    DataTableRow, DataTableCell,
} from '@/components/shared/DataTable';
import CreateProductionDialog from '@/components/feeding/CreateProductionDialog';
import EditForecastDialog from '@/components/feeding/EditForecastDialog';
import ConfirmDialog from '@/components/ui/confirm-dialog';

const fmtNumber = (v) => (v == null ? '—' : Number(v).toLocaleString());
const fmtWeight = (v) => (v == null ? '—' : `${Number(v).toLocaleString()} kg`);
const fmtDecimal = (v) => (v == null ? '—' : Number(v).toFixed(4));

export default function ForecastDetails() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { data: forecast, loading, error, refetch } = useForecast(id);
    const { remove: deleteForecast, submitting: deleting } = useDeleteForecast();

    const [showProduce, setShowProduce] = useState(false);
    const [showEdit, setShowEdit] = useState(false);
    const [showDelete, setShowDelete] = useState(false);
    const [deleteError, setDeleteError] = useState('');
    const [flash, setFlash] = useState(null);
    // After production succeeds the forecast is frozen server-side; hide
    // Edit/Delete until the page is reloaded so we don't invite failing clicks.
    const [frozen, setFrozen] = useState(false);

    const handleDelete = async () => {
        setDeleteError('');
        try {
            await deleteForecast(id);
            navigate('/feeding/forecasts', { replace: true });
        } catch (err) {
            setDeleteError(extractErrorMessage(err, 'Failed to delete forecast.'));
            setShowDelete(false);
        }
    };

    if (loading) return <div className="p-8 text-center text-muted-foreground">Loading forecast…</div>;

    if (error || !forecast) {
        return (
            <div className="max-w-xl mx-auto mt-8 rounded-xl border border-red-200 bg-red-50 p-6">
                <div className="flex items-start gap-3">
                    <AlertTriangle className="h-6 w-6 mt-0.5 text-red-600 shrink-0" />
                    <div>
                        <h2 className="font-bold text-red-900">Forecast not found</h2>
                        <p className="text-sm text-red-800 mt-1">
                            {error || 'The forecast may have been deleted or belongs to another farm.'}
                        </p>
                        <Link to="/feeding/forecasts" className="inline-block mt-4">
                            <Button variant="outline" size="sm">
                                <ArrowLeft className="h-4 w-4 mr-1" /> Back to Forecasts
                            </Button>
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    const stages = forecast.stages || [];
    const nutrientEntries = Object.entries(forecast.nutrientSummary || {});

    return (
        <div className="space-y-6 max-w-6xl mx-auto p-4 sm:p-6 lg:p-8">
            <div className="flex items-center justify-between flex-wrap gap-2">
                <Button variant="ghost" size="sm" onClick={() => navigate('/feeding/forecasts')} className="-ml-2">
                    <ArrowLeft className="h-4 w-4 mr-1" /> Back to Forecasts
                </Button>
                <div className="flex items-center gap-2">
                    {!frozen && (
                        <>
                            <Button variant="outline" size="sm" onClick={() => setShowEdit(true)}>
                                <Pencil className="h-4 w-4 mr-1" /> Edit
                            </Button>
                            <Button variant="outline" size="sm"
                                    className="text-red-600 border-red-200 hover:bg-red-50"
                                    onClick={() => setShowDelete(true)}>
                                <Trash2 className="h-4 w-4 mr-1" /> Delete
                            </Button>
                        </>
                    )}
                    <Button onClick={() => setShowProduce(true)}
                            className="bg-[#0B4E2E] hover:bg-[#0D5F3B] text-white">
                        <Package className="h-4 w-4 mr-2" /> Produce Feed
                    </Button>
                </div>
            </div>

            {flash && (
                <div className={`rounded-md border p-3 text-sm ${flash.type === 'error'
                    ? 'bg-red-50 border-red-200 text-red-800'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-800'}`}>
                    {flash.text}
                </div>
            )}

            {deleteError && (
                <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                    {deleteError}
                </div>
            )}

            <div className="bg-white rounded-2xl border shadow-sm p-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                        <div className="flex items-center gap-2 mb-2">
                            <Calculator className="h-6 w-6 text-primary-600" />
                            <h1 className="text-2xl font-bold tracking-tight">Forecast</h1>
                            <Badge variant="outline" className="font-mono text-xs ml-2">
                                {forecast.species}
                            </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">
                            Created {formatDateTime(forecast.createdAt)} ·{' '}
                            Algorithm <span className="font-mono text-xs">{forecast.algorithmVersion}</span>
                        </p>
                    </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-6 border-t">
                    <div>
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Head Count</p>
                        <p className="text-lg font-bold mt-1">{fmtNumber(forecast.numberOfHead)}</p>
                    </div>
                    <div>
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Initial → Target</p>
                        <p className="text-lg font-bold mt-1">
                            {fmtWeight(forecast.initialWeightKg)} → {fmtWeight(forecast.targetWeightKg)}
                        </p>
                    </div>
                    <div>
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Total Feed</p>
                        <p className="text-lg font-bold mt-1 text-primary-700">{fmtWeight(forecast.totalFeedKg)}</p>
                    </div>
                    <div>
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Duration</p>
                        <p className="text-lg font-bold mt-1">{fmtNumber(forecast.totalDays)} days</p>
                    </div>
                </div>

                {(forecast.waterTemperatureC != null || forecast.targetCpValue != null) && (
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4 pt-4 border-t">
                        {forecast.waterTemperatureC != null && (
                            <div>
                                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Water Temp</p>
                                <p className="text-sm font-medium mt-1">{fmtDecimal(forecast.waterTemperatureC)} °C</p>
                            </div>
                        )}
                        {forecast.targetCpValue != null && (
                            <div>
                                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Target CP</p>
                                <p className="text-sm font-medium mt-1">{fmtDecimal(forecast.targetCpValue)} %</p>
                            </div>
                        )}
                        {forecast.computedCpValue != null && (
                            <div>
                                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider text-emerald-600">Computed CP</p>
                                <p className="text-sm font-bold mt-1 text-emerald-700">{fmtDecimal(forecast.computedCpValue)} %</p>
                            </div>
                        )}
                    </div>
                )}

                <div className="mt-4 pt-4 border-t">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Average Daily Feed</p>
                    <p className="text-sm font-medium mt-1">{fmtWeight(forecast.averageDailyFeedKg)} / day</p>
                </div>
            </div>

            {nutrientEntries.length > 0 && (
                <Card className="border-0 shadow-sm">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base">
                            <Sparkles className="h-5 w-5 text-emerald-600" /> Nutrient Summary
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            {nutrientEntries.map(([key, value]) => (
                                <div key={key}>
                                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                        {key.replace(/([A-Z])/g, ' $1').trim()}
                                    </p>
                                    <p className="text-lg font-bold mt-1">{fmtPct(value)}</p>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>
            )}

            <Card className="border-0 shadow-sm">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                        <Layers className="h-5 w-5 text-muted-foreground" />
                        Growth Stages ({stages.length})
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                    <DataTable>
                        <DataTableHeader>
                            <DataTableHead className="w-12">#</DataTableHead>
                            <DataTableHead>Stage</DataTableHead>
                            <DataTableHead>Start → End Weight</DataTableHead>
                            <DataTableHead align="right">Days</DataTableHead>
                            <DataTableHead align="right">Feed Consumed</DataTableHead>
                            <DataTableHead align="right">Daily Feed</DataTableHead>
                            <DataTableHead align="right">Feeds / Day</DataTableHead>
                        </DataTableHeader>
                        <DataTableBody>
                            {stages.length === 0 ? (
                                <DataTableRow>
                                    <DataTableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                                        No stages recorded for this forecast.
                                    </DataTableCell>
                                </DataTableRow>
                            ) : (
                                stages.map((s, i) => (
                                    <DataTableRow key={s.stageIndex ?? i}>
                                        <DataTableCell className="text-muted-foreground text-sm">
                                            {(s.stageIndex ?? i) + 1}
                                        </DataTableCell>
                                        <DataTableCell>
                                            <Badge variant="outline" className="font-mono text-xs">
                                                {s.stageName || '—'}
                                            </Badge>
                                        </DataTableCell>
                                        <DataTableCell className="text-sm">
                                            {fmtWeight(s.startWeightKg)} → {fmtWeight(s.endWeightKg)}
                                        </DataTableCell>
                                        <DataTableCell align="right" className="text-sm">{fmtNumber(s.daysInStage)}</DataTableCell>
                                        <DataTableCell align="right" className="text-sm font-medium">
                                            {fmtWeight(s.feedConsumedKg)}
                                        </DataTableCell>
                                        <DataTableCell align="right" className="text-sm">
                                            {fmtWeight(s.dailyFeedRequirementKg)}
                                        </DataTableCell>
                                        <DataTableCell align="right" className="text-sm">
                                            {fmtNumber(s.feedingTimesPerDay)}
                                        </DataTableCell>
                                    </DataTableRow>
                                ))
                            )}
                        </DataTableBody>
                    </DataTable>
                </CardContent>
            </Card>

            {showEdit && (
                <EditForecastDialog
                    open={showEdit}
                    forecast={forecast}
                    onClose={() => setShowEdit(false)}
                    onSaved={() => {
                        setShowEdit(false);
                        setFlash({ type: 'success', text: 'Forecast updated.' });
                        refetch();
                    }}
                />
            )}

            <ConfirmDialog
                open={showDelete}
                onClose={() => !deleting && setShowDelete(false)}
                onConfirm={handleDelete}
                submitting={deleting}
                title="Delete Forecast"
                description="Are you sure you want to delete this forecast? It will be hidden from all lists. Forecasts referenced by a formulation or batch cannot be deleted."
                buttonLabel="Delete"
            />

            {showProduce && (
                <CreateProductionDialog
                    open={showProduce}
                    onClose={() => setShowProduce(false)}
                    forecast={forecast}
                    onSaved={(feedBatch, result) => {
                        setShowProduce(false);
                        setFrozen(true);
                        const replay = result?.replayed === true;
                        setFlash({
                            type: 'success',
                            text: replay
                                ? `Already produced (idempotent replay) — batch ${feedBatch?.id?.slice(0, 8)}.`
                                : `Produced ${feedBatch?.producedKg} kg. Added to the farm feed store.`,
                        });
                    }}
                />
            )}
        </div>
    );
}