import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
    ArrowLeft, Sparkles, RefreshCw, CheckCircle2, XCircle, RotateCcw,
    AlertTriangle, AlertCircle, Clock, Layers, Package,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useFeatureFlags } from '@/context/FeatureFlagContext';
import { useCapability } from '@/hooks/useCapability';
import { useAiFormulationForecast } from '@/hooks/useAiFormulationForecasts';
import { useFetch } from '@/hooks/useFetch';
import { formatDateTime, formatNumber, fmtKg, fmtPct, extractErrorMessage } from '@/utils/formatters';
import api from '@/services/api';

import { Button } from '@/components/ui/button';
import FlashBanner from '@/components/shared/FlashBanner';
import FeatureNotAvailable from '@/components/shared/FeatureNotAvailable';
import AiForecastStatusBadge from '@/components/feeding/AiForecastStatusBadge';
import AiForecastProposal from '@/components/feeding/AiForecastProposal';
import AiForecastApprovalDialog from '@/components/feeding/AiForecastApprovalDialog';
import AiForecastRejectionDialog from '@/components/feeding/AiForecastRejectionDialog';
import AiFormulationForecastProduceDialog from '@/components/feeding/AiFormulationForecastProduceDialog';

function tryParseStringList(value) {
    if (!value) return null;
    try {
        const parsed = JSON.parse(value);
        if (Array.isArray(parsed)) return parsed.map(String);
        if (typeof parsed === 'string') return [parsed];
        return [JSON.stringify(parsed)];
    } catch {
        return [String(value)];
    }
}

const grams = (kg) => {
    if (kg == null) return '—';
    const g = Number(kg) * 1000;
    if (Math.abs(g) < 1) return `${formatNumber(g, { maximumFractionDigits: 4 })} g`;
    if (Math.abs(g) < 1000) return `${formatNumber(g, { maximumFractionDigits: 2 })} g`;
    return `${formatNumber(kg, { maximumFractionDigits: 3 })} kg`;
};

export default function AiFormulationForecastDetails() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    const { isEnabled } = useFeatureFlags();
    const isMaster = user?.role === 'MASTER' || user?.role === 'ADMIN';

    const flagOn = isEnabled('feeding');
    const cap = useCapability(flagOn ? '/feeding/formulation-forecasts?page=0&size=1' : null);
    const enabled = flagOn && cap.supported === true;

    const { data: forecast, loading, error, refetch } = useAiFormulationForecast(enabled ? id : null);

    const { data: ingRes } = useFetch(enabled ? '/feeding/ingredients?page=0&size=200' : null);
    const ingredientsMap = useMemo(() => {
        const list = Array.isArray(ingRes) ? ingRes : (ingRes?.content ?? []);
        const m = new Map();
        list.forEach((i) => {
            if (i?.id) m.set(i.id, { name: i.name, crudeProteinPct: i.crudeProteinPct });
        });
        return m;
    }, [ingRes]);

    const [approveOpen, setApproveOpen] = useState(false);
    const [rejectOpen, setRejectOpen] = useState(false);
    const [produceOpen, setProduceOpen] = useState(false);
    const [actionBusy, setActionBusy] = useState(false);
    const [flash, setFlash] = useState(null);

    useEffect(() => {
        if (!flash) return;
        const t = setTimeout(() => setFlash(null), 5000);
        return () => clearTimeout(t);
    }, [flash]);

    const status = String(forecast?.status || '').toUpperCase();
    const isPending = status === 'PENDING' || status === 'PROCESSING';

    useEffect(() => {
        if (!isPending) return;
        const t = setInterval(() => refetch?.(), 3000);
        return () => clearInterval(t);
    }, [isPending, refetch]);

    const canApprove = isMaster && (status === 'GENERATED' || status === 'VALIDATED');
    const canReject  = isMaster && (status === 'GENERATED' || status === 'VALIDATED' || status === 'FAILED');
    const canRetry   = isMaster && (status === 'FAILED' || status === 'PENDING');
    const canProduce = isMaster && status === 'APPROVED' && !forecast?.producedBatchId;

    const doApprove = async () => {
        if (!forecast) return;
        setActionBusy(true);
        try {
            await api.post(`/feeding/formulation-forecasts/${forecast.id}/approve`);
            setFlash({ type: 'success', text: 'Forecast approved.' });
            setApproveOpen(false);
            refetch?.();
        } catch (err) {
            setFlash({ type: 'error', text: extractErrorMessage(err, 'Failed to approve.') });
        } finally {
            setActionBusy(false);
        }
    };

    const doReject = async (reason) => {
        if (!forecast) return;
        setActionBusy(true);
        try {
            await api.post(
                `/feeding/formulation-forecasts/${forecast.id}/reject`,
                null,
                { params: { reason } }
            );
            setRejectOpen(false);
            navigate('/feeding/ai-forecasts');
        } catch (err) {
            setFlash({ type: 'error', text: extractErrorMessage(err, 'Failed to reject.') });
        } finally {
            setActionBusy(false);
        }
    };

    const doRetry = async () => {
        if (!forecast) return;
        setActionBusy(true);
        try {
            await api.post(`/feeding/formulation-forecasts/${forecast.id}/retry`);
            setFlash({ type: 'success', text: 'Forecast re-queued for generation.' });
            refetch?.();
        } catch (err) {
            setFlash({ type: 'error', text: extractErrorMessage(err, 'Failed to retry.') });
        } finally {
            setActionBusy(false);
        }
    };

    if (!isEnabled('feeding')) {
        return <FeatureNotAvailable title="Feeding" message="The Feeding module is disabled." />;
    }
    if (!cap.loading && cap.supported === false) {
        return <FeatureNotAvailable title="AI Forecasts" message="AI formulation forecasting is not enabled on this farm's backend." backTo="/feeding/forecasts" />;
    }

    if (loading) return <div className="p-8 text-center text-muted-foreground">Loading forecast…</div>;

    if (error || !forecast) {
        return (
            <div className="max-w-xl mx-auto mt-8 rounded-xl border border-red-200 bg-red-50 p-6">
                <div className="flex items-start gap-3">
                    <AlertCircle className="h-6 w-6 mt-0.5 text-red-600 shrink-0" />
                    <div>
                        <h2 className="font-bold text-red-900">Forecast not found</h2>
                        <p className="text-sm text-red-800 mt-1">
                            {typeof error === 'string' ? error : 'This forecast may have been removed.'}
                        </p>
                        <Button variant="outline" size="sm" className="mt-4"
                                onClick={() => navigate('/feeding/ai-forecasts')}>
                            <ArrowLeft className="h-4 w-4 mr-1" /> Back to AI Forecasts
                        </Button>
                    </div>
                </div>
            </div>
        );
    }

    const validationList = tryParseStringList(forecast.validationResult);
    const stages = forecast.growthStages || [];
    const tr = forecast.totalRequirements;
    const lines = forecast.lines || [];
    const formulatedKg = forecast.formulatedFeedKg != null
        ? forecast.formulatedFeedKg
        : lines.reduce((s, l) => s + Number(l.calculatedQuantityKg || 0), 0);

    return (
        <div className="p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto space-y-6">
            <Button variant="ghost" size="sm" onClick={() => navigate('/feeding/ai-forecasts')} className="-ml-2">
                <ArrowLeft className="h-4 w-4 mr-1" /> All AI forecasts
            </Button>

            <FlashBanner flash={flash} onClose={() => setFlash(null)} />

            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                    <h1 className="text-xl sm:text-2xl font-bold text-gray-900 flex items-center gap-2 break-words">
                        <Sparkles className="h-6 w-6 text-violet-600 shrink-0" />
                        AI Forecast — {forecast.species}
                    </h1>
                    <div className="flex items-center gap-2 mt-2 flex-wrap">
                        <AiForecastStatusBadge status={status} />
                        <span className="text-xs text-muted-foreground">
                            {forecast.consumerType} · target {formatNumber(forecast.targetQuantityKg, { maximumFractionDigits: 2 })} kg
                        </span>
                        {forecast.retryCount > 0 && (
                            <span className="text-xs text-amber-700">Retry #{forecast.retryCount}</span>
                        )}
                    </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                    <Button variant="outline" size="sm" onClick={() => refetch?.()} className="bg-white">
                        <RefreshCw className="h-4 w-4 mr-1" /> Refresh
                    </Button>
                    {canRetry && (
                        <Button size="sm" onClick={doRetry} disabled={actionBusy}
                                className="bg-blue-600 hover:bg-blue-700">
                            <RotateCcw className="h-4 w-4 mr-1" /> Retry
                        </Button>
                    )}
                    {canReject && (
                        <Button size="sm" variant="outline" onClick={() => setRejectOpen(true)}
                                disabled={actionBusy} className="text-red-600 border-red-200 hover:bg-red-50">
                            <XCircle className="h-4 w-4 mr-1" /> Reject
                        </Button>
                    )}
                    {canApprove && (
                        <Button size="sm" onClick={() => setApproveOpen(true)} disabled={actionBusy}
                                className="bg-emerald-600 hover:bg-emerald-700">
                            <CheckCircle2 className="h-4 w-4 mr-1" /> Approve
                        </Button>
                    )}
                    {canProduce && (
                        <Button size="sm" onClick={() => setProduceOpen(true)} disabled={actionBusy}
                                className="bg-[#0B4E2E] hover:bg-[#0D5F3B] text-white">
                            <Package className="h-4 w-4 mr-1" /> Produce Feed
                        </Button>
                    )}
                </div>
            </div>

            {status === 'PRODUCED' && forecast.producedBatchId && (
                <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
                    <p className="font-medium">Already produced</p>
                    <p className="mt-1 text-xs">
                        Batch: <span className="font-mono">{forecast.producedBatchId}</span>
                        {' '}· Formulation: <span className="font-mono">{forecast.producedFormulationId}</span>
                    </p>
                </div>
            )}

            {isPending && (
                <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 flex items-start gap-2">
                    <Clock className="h-4 w-4 mt-0.5 shrink-0 animate-pulse" />
                    <span>
                        Generating… Growth stages are computed; the AI is proposing ingredient lines within current stock.
                        This page auto-refreshes every 3 seconds.
                    </span>
                </div>
            )}

            {status === 'FAILED' && forecast.errorDetails && (
                <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                    <p className="font-medium flex items-start gap-2">
                        <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" /> Generation failed
                    </p>
                    <p className="mt-1 text-xs break-words whitespace-pre-wrap">{forecast.errorDetails}</p>
                </div>
            )}

            {validationList && validationList.length > 0 && (
                <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                    <p className="font-medium flex items-start gap-2">
                        <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" /> Validation / stock notes
                    </p>
                    <ul className="mt-2 list-disc pl-5 space-y-0.5 text-xs">
                        {validationList.map((msg, idx) => (
                            <li key={idx} className="break-words">{msg}</li>
                        ))}
                    </ul>
                </div>
            )}

            <div className="rounded-xl border bg-white shadow-sm p-4 sm:p-5">
                <h2 className="text-sm font-bold text-gray-900 mb-3">Forecast summary</h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
                    <Meta label="Formulation name" value={forecast.formulationName || '—'} />
                    <Meta label="Date" value={forecast.productionDate || '—'} />
                    <Meta label="Consumer type" value={forecast.consumerType || '—'} />
                    <Meta label="Species" value={forecast.species || '—'} />
                    <Meta label="Production type" value={forecast.productionType || '—'} />
                    <Meta label="Growth stage" value={forecast.growthStage || '—'} />
                    <Meta label="Number of head" value={forecast.numberOfHead != null ? formatNumber(forecast.numberOfHead) : '—'} />
                    <Meta label="Initial → Target" value={
                        forecast.initialWeightKg != null && forecast.targetWeightKg != null
                            ? `${fmtKg(forecast.initialWeightKg)} → ${fmtKg(forecast.targetWeightKg)}`
                            : '—'
                    } />
                    <Meta label="Water temp" value={forecast.waterTemperatureC != null ? `${forecast.waterTemperatureC} °C` : '—'} />
                    <Meta label="Target CP" value={fmtPct(forecast.targetCpValue)} />
                    <Meta label="Computed CP" value={fmtPct(forecast.computedCpValue)} />
                    <Meta label="Provider / model" value={`${forecast.provider || '—'} / ${forecast.model || '—'}`} />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 pt-4 border-t text-sm">
                    <Meta label="Total feed required" value={fmtKg(tr?.totalFeedRequired ?? forecast.targetQuantityKg)} />
                    <Meta label="Total days" value={tr?.totalDaysRequired != null ? `${tr.totalDaysRequired} d` : '—'} />
                    <Meta label="Avg daily feed" value={fmtKg(tr?.averageDailyFeed)} />
                    <Meta label="Formulated feed" value={fmtKg(formulatedKg)} />
                </div>
            </div>

            {stages.length > 0 && (
                <div className="rounded-xl border bg-white shadow-sm overflow-hidden">
                    <div className="p-4 border-b bg-gray-50/50 flex items-center gap-2">
                        <Layers className="h-4 w-4 text-muted-foreground" />
                        <h2 className="text-sm font-bold text-gray-900">Growth stages</h2>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-muted/30 border-b">
                            <tr className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                <th className="text-left px-4 py-2.5">Stage</th>
                                <th className="text-right px-4 py-2.5">Days</th>
                                <th className="text-right px-4 py-2.5">Start → End</th>
                                <th className="text-right px-4 py-2.5">Feed consumed / head</th>
                                <th className="text-right px-4 py-2.5">Daily / head</th>
                                <th className="text-right px-4 py-2.5">Meals/day</th>
                            </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                            {stages.map((s, i) => (
                                <tr key={s.stageName ?? i}>
                                    <td className="px-4 py-3 font-semibold text-gray-900">{s.stageName}</td>
                                    <td className="px-4 py-3 text-right">{s.daysInStage} d</td>
                                    <td className="px-4 py-3 text-right text-xs">
                                        {fmtKg(s.startWeight)} → {fmtKg(s.endWeight)}
                                    </td>
                                    <td className="px-4 py-3 text-right font-mono">{grams(s.feedConsumed)}</td>
                                    <td className="px-4 py-3 text-right font-mono">{grams(s.dailyFeedRequirement)}</td>
                                    <td className="px-4 py-3 text-right">{s.feedingTimesPerDay}</td>
                                </tr>
                            ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {lines.length > 0 && (
                <div>
                    <div className="flex items-center gap-2 mb-3">
                        <h2 className="text-sm font-bold text-gray-900">AI proposal</h2>
                        <span className="text-xs text-muted-foreground">
                            ({lines.length} ingredient{lines.length === 1 ? '' : 's'})
                        </span>
                    </div>
                    <AiForecastProposal lines={lines} ingredientsMap={ingredientsMap} />
                </div>
            )}

            {isPending && lines.length === 0 && (
                <div className="rounded-xl border bg-white p-8 flex flex-col items-center gap-2 text-center">
                    <Sparkles className="h-10 w-10 text-muted-foreground opacity-40 animate-pulse" />
                    <p className="text-sm text-muted-foreground">Waiting for the AI to generate a proposal…</p>
                </div>
            )}

            {approveOpen && (
                <AiForecastApprovalDialog
                    open={approveOpen}
                    forecast={forecast}
                    onClose={() => !actionBusy && setApproveOpen(false)}
                    onConfirm={doApprove}
                    submitting={actionBusy}
                />
            )}

            {rejectOpen && (
                <AiForecastRejectionDialog
                    open={rejectOpen}
                    forecast={forecast}
                    onClose={() => !actionBusy && setRejectOpen(false)}
                    onConfirm={doReject}
                    submitting={actionBusy}
                />
            )}

            {produceOpen && (
                <AiFormulationForecastProduceDialog
                    open={produceOpen}
                    forecast={forecast}
                    onClose={() => setProduceOpen(false)}
                    onSaved={(result) => {
                        setProduceOpen(false);
                        setFlash({
                            type: 'success',
                            text: result?.replayed
                                ? 'Already produced (idempotent replay) — no new batch created.'
                                : 'Feed produced successfully. See Formulations and Productions.',
                        });
                        refetch?.();
                    }}
                />
            )}
        </div>
    );
}

function Meta({ label, value }) {
    return (
        <div className="min-w-0">
            <p className="text-[11px] uppercase font-semibold text-muted-foreground">{label}</p>
            <p className="font-medium break-words">{value ?? '—'}</p>
        </div>
    );
}