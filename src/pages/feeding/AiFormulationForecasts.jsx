import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sparkles, Plus, RefreshCw, Eye, CheckCircle2, XCircle, RotateCcw } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useFeatureFlags } from '@/context/FeatureFlagContext';
import { useCapability } from '@/hooks/useCapability';
import { useAiFormulationForecasts } from '@/hooks/useAiFormulationForecasts';
import { formatNumber, formatDate, extractErrorMessage } from '@/utils/formatters';
import api from '@/services/api';

import { Button } from '@/components/ui/button';
import FeedingHeader from '@/components/feeding/FeedingHeader';
import FeatureNotAvailable from '@/components/shared/FeatureNotAvailable';
import PaginationControls from '@/components/shared/PaginationControls';
import FlashBanner from '@/components/shared/FlashBanner';
import StatCard from '@/components/feeding/StatCard';
import AiForecastStatusBadge from '@/components/feeding/AiForecastStatusBadge';
import CreateAiForecastDialog from '@/components/feeding/CreateAiForecastDialog';
import AiForecastApprovalDialog from '@/components/feeding/AiForecastApprovalDialog';
import AiForecastRejectionDialog from '@/components/feeding/AiForecastRejectionDialog';

const PAGE_SIZE = 20;

const STATUS_FILTERS = [
    { key: 'ALL',      label: 'All' },
    { key: 'PENDING',  label: 'Pending / Processing' },
    { key: 'REVIEW',   label: 'Needs review' },
    { key: 'APPROVED', label: 'Approved' },
    { key: 'REJECTED', label: 'Rejected' },
    { key: 'FAILED',   label: 'Failed' },
    { key: 'PRODUCED', label: 'Produced' },
];

function matchesFilter(status, filterKey) {
    if (filterKey === 'ALL') return true;
    if (filterKey === 'PENDING') return status === 'PENDING' || status === 'PROCESSING';
    if (filterKey === 'REVIEW') return status === 'GENERATED' || status === 'VALIDATED';
    return status === filterKey;
}

export default function AiFormulationForecasts() {
    const navigate = useNavigate();
    const { user } = useAuth();
    const { isEnabled } = useFeatureFlags();
    const isMaster = user?.role === 'MASTER' || user?.role === 'ADMIN';

    const flagOn = isEnabled('feeding');
    const cap = useCapability(flagOn ? '/feeding/formulation-forecasts?page=0&size=1' : null);
    const enabled = flagOn && cap.supported === true;

    const [page, setPage] = useState(0);
    const [filterKey, setFilterKey] = useState('ALL');

    const { data: res, loading, error, refetch } = useAiFormulationForecasts(
        enabled ? { page, size: PAGE_SIZE } : { page: null }
    );

    const rows = res?.content ?? [];
    const hasNext = res?.hasNext ?? false;
    const hasPrev = res?.hasPrevious ?? false;
    const totalPages = res?.totalPages ?? 1;
    const totalElements = res?.totalElements ?? rows.length;

    const [showCreate, setShowCreate] = useState(false);
    const [approveTarget, setApproveTarget] = useState(null);
    const [rejectTarget, setRejectTarget] = useState(null);
    const [actionBusy, setActionBusy] = useState(false);
    const [flash, setFlash] = useState(null);

    useEffect(() => {
        if (!flash) return;
        const t = setTimeout(() => setFlash(null), 5000);
        return () => clearTimeout(t);
    }, [flash]);

    useEffect(() => { setPage(0); }, [filterKey]);

    useEffect(() => {
        if (res && page > 0 && page >= totalPages) {
            setPage(Math.max(0, totalPages - 1));
        }
    }, [res, page, totalPages]);

    useEffect(() => {
        if (!enabled) return;
        const hasPending = rows.some((r) => {
            const s = String(r.status).toUpperCase();
            return s === 'PENDING' || s === 'PROCESSING';
        });
        if (!hasPending) return;
        const t = setInterval(() => refetch?.(), 5000);
        return () => clearInterval(t);
    }, [rows, enabled, refetch]);

    const filtered = useMemo(
        () => rows.filter((r) => matchesFilter(String(r.status || '').toUpperCase(), filterKey)),
        [rows, filterKey]
    );

    const stats = useMemo(() => {
        const total = totalElements;
        const pending = rows.filter((r) => {
            const s = String(r.status).toUpperCase();
            return s === 'PENDING' || s === 'PROCESSING';
        }).length;
        const review = rows.filter((r) => {
            const s = String(r.status).toUpperCase();
            return s === 'GENERATED' || s === 'VALIDATED';
        }).length;
        const failed = rows.filter((r) => String(r.status).toUpperCase() === 'FAILED').length;
        return { total, pending, review, failed };
    }, [rows, totalElements]);

    const handleCreated = (created) => {
        setShowCreate(false);
        setFlash({ type: 'success', text: 'AI forecast requested. Generating in the background…' });
        if (created?.id) {
            navigate(`/feeding/ai-forecasts/${created.id}`);
        } else {
            setPage(0);
            refetch?.();
        }
    };

    const doApprove = async () => {
        if (!approveTarget) return;
        setActionBusy(true);
        try {
            await api.post(`/feeding/formulation-forecasts/${approveTarget.id}/approve`);
            setFlash({ type: 'success', text: 'Forecast approved.' });
            setApproveTarget(null);
            refetch?.();
        } catch (err) {
            setFlash({ type: 'error', text: extractErrorMessage(err, 'Failed to approve.') });
        } finally {
            setActionBusy(false);
        }
    };

    const doReject = async (reason) => {
        if (!rejectTarget) return;
        setActionBusy(true);
        try {
            await api.post(
                `/feeding/formulation-forecasts/${rejectTarget.id}/reject`,
                null,
                { params: { reason } }
            );
            setFlash({ type: 'success', text: 'Forecast rejected.' });
            setRejectTarget(null);
            refetch?.();
        } catch (err) {
            setFlash({ type: 'error', text: extractErrorMessage(err, 'Failed to reject.') });
        } finally {
            setActionBusy(false);
        }
    };

    const doRetry = async (row) => {
        setActionBusy(true);
        try {
            await api.post(`/feeding/formulation-forecasts/${row.id}/retry`);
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

    return (
        <div className="space-y-6 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
            <FeedingHeader
                active="ai-forecasts"
                subtitle="AI-generated feed formulation proposals. Separate from demand forecasts."
                actions={
                    <div className="flex items-center gap-2 w-full sm:w-auto">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => refetch?.()}
                            disabled={loading}
                            className="bg-white flex-1 sm:flex-none"
                        >
                            <RefreshCw className={`h-4 w-4 mr-1 ${loading ? 'animate-spin' : ''}`} /> Refresh
                        </Button>
                        {isMaster && (
                            <Button
                                size="sm"
                                onClick={() => setShowCreate(true)}
                                className="bg-[#0B4E2E] hover:bg-[#0D5F3B] text-white flex-1 sm:flex-none"
                            >
                                <Plus className="h-4 w-4 mr-1" /> Request forecast
                            </Button>
                        )}
                    </div>
                }
            />

            <FlashBanner flash={flash} onClose={() => setFlash(null)} />

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <StatCard title="Total forecasts" value={loading ? '…' : formatNumber(stats.total)} trend="All statuses" />
                <StatCard title="Pending" value={loading ? '…' : formatNumber(stats.pending)} trend="Generating" trendUp={false} />
                <StatCard title="Needs review" value={loading ? '…' : formatNumber(stats.review)} trend="Ready to approve" />
                <StatCard title="Failed" value={loading ? '…' : formatNumber(stats.failed)} trend="Needs retry" trendUp={false} />
            </div>

            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
                {STATUS_FILTERS.map(({ key, label }) => (
                    <button
                        key={key}
                        type="button"
                        aria-pressed={filterKey === key}
                        onClick={() => setFilterKey(key)}
                        className={`px-3 h-9 rounded-full border text-xs font-medium transition ${
                            filterKey === key
                                ? 'bg-primary-600 text-white border-primary-600'
                                : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                        }`}
                    >
                        {label}
                    </button>
                ))}
            </div>

            {loading && rows.length === 0 ? (
                <div className="rounded-xl border bg-white p-10 text-center text-muted-foreground">
                    Loading AI forecasts…
                </div>
            ) : error ? (
                <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                    {typeof error === 'string' ? error : 'Failed to load AI forecasts.'}
                </div>
            ) : filtered.length === 0 ? (
                <div className="rounded-xl border bg-white p-12 flex flex-col items-center gap-2 text-center">
                    <Sparkles className="h-10 w-10 text-muted-foreground opacity-40" />
                    <p className="text-sm text-muted-foreground">
                        {filterKey === 'ALL' && rows.length === 0
                            ? 'No AI forecasts yet. Request one to get started.'
                            : 'No forecasts match this filter.'}
                    </p>
                </div>
            ) : (
                <div className="rounded-xl border bg-white shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-muted/30 border-b">
                            <tr className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                <th className="text-left px-4 py-2.5">Species / Target</th>
                                <th className="text-left px-4 py-2.5 hidden md:table-cell">Context</th>
                                <th className="text-left px-4 py-2.5">Status</th>
                                <th className="text-left px-4 py-2.5 hidden lg:table-cell">Created</th>
                                <th className="text-right px-4 py-2.5 w-[170px]">Actions</th>
                            </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                            {filtered.map((f) => {
                                const status = String(f.status || '').toUpperCase();
                                const canApprove = status === 'GENERATED' || status === 'VALIDATED';
                                const canReject  = canApprove || status === 'FAILED';
                                const canRetry   = status === 'FAILED';
                                return (
                                    <tr key={f.id} className="hover:bg-gray-50 transition-colors">
                                        <td className="px-4 py-3 align-top">
                                            <Link
                                                to={`/feeding/ai-forecasts/${f.id}`}
                                                className="font-semibold text-gray-900 hover:underline break-words"
                                            >
                                                {f.species}
                                            </Link>
                                            <div className="text-xs text-muted-foreground mt-1">
                                                {f.consumerType} · {formatNumber(f.targetQuantityKg, { maximumFractionDigits: 2 })} kg
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 align-top hidden md:table-cell">
                                            <div className="text-xs text-gray-700">
                                                {[f.productionType, f.growthStage].filter(Boolean).join(' · ') || '—'}
                                            </div>
                                            {f.retryCount > 0 && (
                                                <div className="text-[11px] text-amber-700 mt-0.5">
                                                    Retry #{f.retryCount}
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 align-top">
                                            <AiForecastStatusBadge status={status} />
                                        </td>
                                        <td className="px-4 py-3 align-top hidden lg:table-cell text-xs text-muted-foreground whitespace-nowrap">
                                            {f.createdAt ? formatDate(f.createdAt) : '—'}
                                        </td>
                                        <td className="px-4 py-3 text-right align-top">
                                            <div className="flex justify-end gap-1 flex-wrap">
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    className="h-8 px-2"
                                                    onClick={() => navigate(`/feeding/ai-forecasts/${f.id}`)}
                                                    title="View"
                                                >
                                                    <Eye className="h-4 w-4" />
                                                </Button>
                                                {isMaster && canApprove && (
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        className="h-8 px-2 text-emerald-700"
                                                        onClick={() => setApproveTarget(f)}
                                                        disabled={actionBusy}
                                                        title="Approve"
                                                    >
                                                        <CheckCircle2 className="h-4 w-4" />
                                                    </Button>
                                                )}
                                                {isMaster && canReject && (
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        className="h-8 px-2 text-red-600"
                                                        onClick={() => setRejectTarget(f)}
                                                        disabled={actionBusy}
                                                        title="Reject"
                                                    >
                                                        <XCircle className="h-4 w-4" />
                                                    </Button>
                                                )}
                                                {isMaster && canRetry && (
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        className="h-8 px-2 text-blue-700"
                                                        onClick={() => doRetry(f)}
                                                        disabled={actionBusy}
                                                        title="Retry"
                                                    >
                                                        <RotateCcw className="h-4 w-4" />
                                                    </Button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            <PaginationControls
                pageNumber={page + 1}
                totalPages={totalPages}
                itemCount={totalElements}
                hasNext={hasNext}
                hasPrev={hasPrev}
                onNext={() => hasNext && setPage((p) => p + 1)}
                onPrev={() => hasPrev && setPage((p) => Math.max(0, p - 1))}
                onPageNumberChange={(n) => setPage(Math.max(0, n - 1))}
                loading={loading}
                itemLabel="forecast"
            />

            {showCreate && (
                <CreateAiForecastDialog
                    open={showCreate}
                    onClose={() => setShowCreate(false)}
                    onSaved={handleCreated}
                />
            )}

            {approveTarget && (
                <AiForecastApprovalDialog
                    open={!!approveTarget}
                    forecast={approveTarget}
                    onClose={() => !actionBusy && setApproveTarget(null)}
                    onConfirm={doApprove}
                    submitting={actionBusy}
                />
            )}

            {rejectTarget && (
                <AiForecastRejectionDialog
                    open={!!rejectTarget}
                    forecast={rejectTarget}
                    onClose={() => !actionBusy && setRejectTarget(null)}
                    onConfirm={doReject}
                    submitting={actionBusy}
                />
            )}
        </div>
    );
}