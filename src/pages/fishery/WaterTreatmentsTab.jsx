import { useEffect, useMemo, useState } from 'react';
import api from '@/services/api';
import { useWaterTreatments } from '@/hooks/useWaterTreatments';
import { extractErrorMessage, formatDate } from '@/utils/formatters';
import { AlertTriangle, FlaskConical, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import FlashBanner from '@/components/shared/FlashBanner';
import PaginationControls from '@/components/shared/PaginationControls';
import ReasonDialog from '@/components/shared/ReasonDialog';
import WaterTreatmentForm from '@/components/fishery/WaterTreatmentForm';
import WaterTreatmentHistory from '@/components/fishery/WaterTreatmentHistory';

const PAGE_SIZE = 20;

export default function WaterTreatmentsTab({ pondId, pondName, isMaster }) {
    const [page, setPage] = useState(0);
    const {
        data: res,
        loading,
        error,
        refetch,
    } = useWaterTreatments(pondId, page, PAGE_SIZE);

    const treatments = res?.content ?? [];
    const hasNext = res?.hasNext ?? false;
    const hasPrev = res?.hasPrevious ?? false;
    const totalPages = res?.totalPages;
    const totalElements = res?.totalElements ?? treatments.length;

    const [showForm, setShowForm] = useState(false);
    const [voidTarget, setVoidTarget] = useState(null);
    const [voidBusy, setVoidBusy] = useState(false);
    const [flash, setFlash] = useState(null);

    useEffect(() => {
        if (!flash) return;
        const t = setTimeout(() => setFlash(null), 5000);
        return () => clearTimeout(t);
    }, [flash]);

    const activeWithdrawals = useMemo(
        () => treatments.filter((t) => !t.voided && t.inWithdrawal === true),
        [treatments]
    );

    const earliestClearance = useMemo(() => {
        const dates = activeWithdrawals
            .map((t) => t.withdrawalEndsAt)
            .filter(Boolean)
            .sort();
        return dates[0] || null;
    }, [activeWithdrawals]);

    const handleSaved = () => {
        setShowForm(false);
        setFlash({ type: 'success', text: 'Water treatment recorded.' });
        // New rows sort to the top of page 0 — jump there if we're not already there.
        if (page !== 0) setPage(0);
        else refetch();
    };

    const handleVoid = async (reason) => {
        if (!voidTarget) return;
        setVoidBusy(true);
        try {
            await api.post(
                `/fishery/ponds/${pondId}/water/treatments/${voidTarget.id}/void`,
                null,
                { params: { reason } }
            );
            setFlash({ type: 'success', text: 'Water treatment voided.' });
            setVoidTarget(null);
            if (treatments.length === 1 && page > 0) {
                setPage((p) => p - 1);
            } else {
                refetch();
            }
        } catch (err) {
            setFlash({
                type: 'error',
                text: extractErrorMessage(err, 'Failed to void water treatment.'),
            });
        } finally {
            setVoidBusy(false);
        }
    };

    const showPagination = loading || treatments.length > 0 || page > 0;

    return (
        <div className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                    <h3 className="text-base font-semibold flex items-center gap-2">
                        <FlaskConical className="h-5 w-5 text-indigo-600 shrink-0" /> Water treatments
                    </h3>
                    <p className="text-sm text-muted-foreground mt-0.5">
                        Pond water treatments and withdrawal tracking.
                    </p>
                </div>
                {isMaster && (
                    <Button
                        size="sm"
                        onClick={() => setShowForm(true)}
                        className="bg-primary-600 hover:bg-primary-700 w-full sm:w-auto shrink-0"
                    >
                        <Plus className="h-4 w-4 mr-1" /> Record Treatment
                    </Button>
                )}
            </div>

            <FlashBanner flash={flash} onClose={() => setFlash(null)} />

            {activeWithdrawals.length > 0 && (
                <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800 flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
                    <div className="min-w-0">
                        <p className="font-medium">
                            In withdrawal — {activeWithdrawals.length} active treatment
                            {activeWithdrawals.length > 1 ? 's' : ''}
                        </p>
                        {earliestClearance && (
                            <p className="text-xs mt-0.5">
                                Earliest clearance: {formatDate(earliestClearance)}
                            </p>
                        )}
                    </div>
                </div>
            )}

            <WaterTreatmentHistory
                treatments={treatments}
                loading={loading}
                error={error}
                isMaster={isMaster}
                onVoid={(t) => setVoidTarget(t)}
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
                    itemLabel="treatment"
                />
            )}

            {showForm && (
                <WaterTreatmentForm
                    open={showForm}
                    onClose={() => setShowForm(false)}
                    onSaved={handleSaved}
                    pondId={pondId}
                    pondName={pondName}
                />
            )}

            <ReasonDialog
                open={!!voidTarget}
                title="Void water treatment"
                description={
                    voidTarget
                        ? `Void the ${voidTarget.productName || 'water treatment'} recorded on ${formatDate(voidTarget.appliedAt)}? The record stays for audit and the withdrawal period is cleared.`
                        : undefined
                }
                buttonLabel="Void Treatment"
                destructive
                submitting={voidBusy}
                onClose={() => !voidBusy && setVoidTarget(null)}
                onConfirm={handleVoid}
            />
        </div>
    );
}