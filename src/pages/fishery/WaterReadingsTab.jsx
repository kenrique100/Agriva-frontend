import { useEffect, useState } from 'react';
import api from '@/services/api';
import { useWaterReadings, useLatestWaterReading } from '@/hooks/useWaterReadings';
import { extractErrorMessage, formatDateTime } from '@/utils/formatters';
import { AlertCircle, Droplet, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import FlashBanner from '@/components/shared/FlashBanner';
import PaginationControls from '@/components/shared/PaginationControls';
import ReasonDialog from '@/components/shared/ReasonDialog';
import StatusChip from '@/components/fishery/StatusChip';
import WaterReadingForm from '@/components/fishery/WaterReadingForm';
import WaterReadingHistory from '@/components/fishery/WaterReadingHistory';

const PAGE_SIZE = 20;

const PARAM_META = {
    TEMPERATURE:      { label: 'Temp', unit: '°C',   key: 'temperatureC' },
    DISSOLVED_OXYGEN: { label: 'DO',   unit: 'mg/L', key: 'dissolvedOxygenMgL' },
    PH:               { label: 'pH',   unit: '',     key: 'ph' },
    AMMONIA:          { label: 'NH₃',  unit: 'mg/L', key: 'ammoniaMgL' },
    NITRITE:          { label: 'NO₂',  unit: 'mg/L', key: 'nitriteMgL' },
    NITRATE:          { label: 'NO₃',  unit: 'mg/L', key: 'nitrateMgL' },
    ALKALINITY:       { label: 'Alk.', unit: 'mg/L', key: 'alkalinityMgL' },
    HARDNESS:         { label: 'Hard', unit: 'mg/L', key: 'hardnessMgL' },
    SALINITY:         { label: 'Sal.', unit: 'ppt',  key: 'salinityPpt' },
    TURBIDITY:        { label: 'Turb', unit: 'NTU',  key: 'turbidityNtu' },
};

const STATUS_DOT = {
    OPTIMAL:  'bg-emerald-500',
    WARNING:  'bg-amber-500',
    CRITICAL: 'bg-red-500',
    UNKNOWN:  'bg-gray-400',
};

const dotFor = (s) => STATUS_DOT[String(s || 'UNKNOWN').toUpperCase()] || STATUS_DOT.UNKNOWN;

function LatestReadingCard({ reading, isMaster, onRecord }) {
    const hasReading = reading && typeof reading === 'object' && reading.id;

    if (!hasReading) {
        return (
            <div className="rounded-xl border bg-white p-4 sm:p-5">
                <p className="text-sm font-medium text-muted-foreground">Latest reading</p>
                <p className="text-base font-semibold mt-1">No readings yet</p>
                <p className="text-sm text-muted-foreground mt-0.5">
                    {isMaster
                        ? 'Record the first water reading to see water quality at a glance.'
                        : 'No water readings have been recorded for this pond.'}
                </p>
            </div>
        );
    }

    const perParam = reading.perParameterStatus || {};
    const present = Object.entries(PARAM_META)
        .map(([param, meta]) => ({ param, meta, value: reading[meta.key] }))
        .filter(({ value }) => value != null);

    const isCritical = String(reading.status || '').toUpperCase() === 'CRITICAL';

    return (
        <div className="rounded-xl border bg-white p-4 sm:p-5">
            <div className="flex items-start justify-between gap-3 flex-wrap">
                <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-muted-foreground">Latest reading</p>
                    <p className="text-base font-semibold mt-1 break-words">
                        {formatDateTime(reading.measuredAt)}
                    </p>
                    <div className="flex items-center gap-2 mt-2 flex-wrap">
                        <StatusChip status={reading.status} />
                        {reading.session && (
                            <Badge variant="outline" className="text-[10px] font-normal">
                                {reading.session}
                            </Badge>
                        )}
                    </div>
                </div>
                {isMaster && (
                    <Button
                        size="sm"
                        onClick={onRecord}
                        className="bg-primary-600 hover:bg-primary-700 shrink-0"
                    >
                        <Plus className="h-4 w-4 mr-1" /> Record
                    </Button>
                )}
            </div>

            {present.length > 0 && (
                <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                    {present.map(({ param, meta, value }) => {
                        const s = perParam[param] || 'UNKNOWN';
                        return (
                            <div
                                key={param}
                                className="rounded-lg border bg-gray-50/50 p-2 sm:p-2.5 min-w-0"
                                title={`${meta.label}: ${s}`}
                            >
                                <div className="flex items-center gap-1.5 min-w-0">
                                    <span className={`inline-block h-2 w-2 rounded-full shrink-0 ${dotFor(s)}`} />
                                    <span className="text-[11px] text-muted-foreground truncate">
                                        {meta.label}
                                    </span>
                                </div>
                                <div className="font-mono text-xs sm:text-sm font-semibold mt-0.5 break-words">
                                    {Number(value).toLocaleString(undefined, { maximumFractionDigits: 3 })}
                                    {meta.unit && (
                                        <span className="text-[10px] sm:text-[11px] font-normal text-muted-foreground ml-1">
                                            {meta.unit}
                                        </span>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {isCritical && (
                <div className="mt-3 rounded-md border border-red-200 bg-red-50 p-2.5 text-xs text-red-800 flex items-start gap-2">
                    <AlertCircle className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                    <span>One or more parameters are in critical range. Take corrective action.</span>
                </div>
            )}

            {reading.notes && (
                <p className="mt-3 text-sm text-muted-foreground border-t pt-3 break-words">
                    {reading.notes}
                </p>
            )}
        </div>
    );
}

export default function WaterReadingsTab({ pondId, pondName, isMaster }) {
    const [page, setPage] = useState(0);
    const {
        data: readingsRes,
        loading,
        error,
        refetch: refetchReadings,
    } = useWaterReadings(pondId, { page, size: PAGE_SIZE });

    const { data: latestRaw, refetch: refetchLatest } = useLatestWaterReading(pondId);
    const latest = latestRaw && typeof latestRaw === 'object' ? latestRaw : null;

    const readings = readingsRes?.content ?? [];
    const hasNext = readingsRes?.hasNext ?? false;
    const hasPrev = readingsRes?.hasPrevious ?? false;
    const totalPages = readingsRes?.totalPages;
    const totalElements = readingsRes?.totalElements ?? readings.length;

    const [showForm, setShowForm] = useState(false);
    const [voidTarget, setVoidTarget] = useState(null);
    const [voidBusy, setVoidBusy] = useState(false);
    const [flash, setFlash] = useState(null);

    useEffect(() => {
        if (!flash) return;
        const t = setTimeout(() => setFlash(null), 5000);
        return () => clearTimeout(t);
    }, [flash]);

    const refresh = () => {
        refetchReadings();
        refetchLatest();
    };

    const handleSaved = () => {
        setShowForm(false);
        setFlash({ type: 'success', text: 'Water reading recorded.' });
        // New rows sort to the top of page 0 — jump there if we're not already there.
        if (page !== 0) setPage(0);
        else refetchReadings();
        refetchLatest();
    };

    const handleVoid = async (reason) => {
        if (!voidTarget) return;
        setVoidBusy(true);
        try {
            await api.post(
                `/fishery/ponds/${pondId}/water/readings/${voidTarget.id}/void`,
                null,
                { params: { reason } }
            );
            setFlash({ type: 'success', text: 'Water reading voided.' });
            setVoidTarget(null);
            if (readings.length === 1 && page > 0) {
                setPage((p) => p - 1);
            } else {
                refresh();
            }
        } catch (err) {
            setFlash({ type: 'error', text: extractErrorMessage(err, 'Failed to void reading.') });
        } finally {
            setVoidBusy(false);
        }
    };

    const showPagination = loading || readings.length > 0 || page > 0;

    return (
        <div className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                    <h3 className="text-base font-semibold flex items-center gap-2">
                        <Droplet className="h-5 w-5 text-blue-600 shrink-0" /> Water readings
                    </h3>
                    <p className="text-sm text-muted-foreground mt-0.5">
                        Water quality parameters recorded for this pond.
                    </p>
                </div>
                {isMaster && (
                    <Button
                        size="sm"
                        onClick={() => setShowForm(true)}
                        className="bg-primary-600 hover:bg-primary-700 w-full sm:w-auto shrink-0"
                    >
                        <Plus className="h-4 w-4 mr-1" /> Record Reading
                    </Button>
                )}
            </div>

            <FlashBanner flash={flash} onClose={() => setFlash(null)} />

            <LatestReadingCard
                reading={latest}
                isMaster={isMaster}
                onRecord={() => setShowForm(true)}
            />

            <WaterReadingHistory
                readings={readings}
                loading={loading}
                error={error}
                isMaster={isMaster}
                onVoid={(r) => setVoidTarget(r)}
            />

            {showPagination && (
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
                    itemLabel="reading"
                />
            )}

            {showForm && (
                <WaterReadingForm
                    open={showForm}
                    onClose={() => setShowForm(false)}
                    onSaved={handleSaved}
                    pondId={pondId}
                    pondName={pondName}
                />
            )}

            <ReasonDialog
                open={!!voidTarget}
                title="Void water reading"
                description={
                    voidTarget
                        ? `Void the reading recorded on ${formatDateTime(voidTarget.measuredAt)}? It will be excluded from the pond's water quality history and the latest reading will update to the next available entry.`
                        : undefined
                }
                buttonLabel="Void Reading"
                destructive
                submitting={voidBusy}
                onClose={() => !voidBusy && setVoidTarget(null)}
                onConfirm={handleVoid}
            />
        </div>
    );
}