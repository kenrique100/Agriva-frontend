import { useEffect, useState } from 'react';
import { Activity } from 'lucide-react';
import api from '@/services/api';
import { useMortality } from '@/hooks/useFisheryOps';
import { formatDate, extractErrorMessage } from '@/utils/formatters';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import FlashBanner from '@/components/shared/FlashBanner';
import PaginationControls from '@/components/shared/PaginationControls';
import ReasonDialog from '@/components/shared/ReasonDialog';
import TimelineList, { TimelineRow } from '@/components/fishery/TimelineList';
import UserName from '@/components/fishery/UserName';

const PAGE_SIZE = 20;

export default function MortalityTab({ pondId, isMaster, onRecord }) {
    const [page, setPage] = useState(0);
    const { data: res, loading, error, refetch } = useMortality(pondId, page, PAGE_SIZE);

    const rows = res?.content ?? [];
    const hasNext = res?.hasNext ?? false;
    const hasPrev = res?.hasPrevious ?? false;

    const [voidTarget, setVoidTarget] = useState(null);
    const [voidBusy, setVoidBusy] = useState(false);
    const [flash, setFlash] = useState(null);

    useEffect(() => {
        if (!flash) return;
        const t = setTimeout(() => setFlash(null), 5000);
        return () => clearTimeout(t);
    }, [flash]);

    const handleVoid = async (reason) => {
        if (!voidTarget) return;
        setVoidBusy(true);
        try {
            await api.post(`/fishery/ponds/${pondId}/mortality/${voidTarget.id}/void`, { reason });
            setFlash({ type: 'success', text: 'Mortality voided.' });
            setVoidTarget(null);
            if (rows.length === 1 && page > 0) setPage((p) => p - 1);
            else refetch();
        } catch (err) {
            setFlash({ type: 'error', text: extractErrorMessage(err, 'Failed to void.') });
        } finally {
            setVoidBusy(false);
        }
    };

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="text-base font-semibold flex items-center gap-2">
                        <Activity className="h-5 w-5 text-red-600" /> Mortality
                    </h3>
                    <p className="text-sm text-muted-foreground mt-0.5">Losses recorded on this pond.</p>
                </div>
                {isMaster && (
                    <Button size="sm" onClick={onRecord} className="bg-primary-600 hover:bg-primary-700">
                        Record
                    </Button>
                )}
            </div>

            <FlashBanner flash={flash} onClose={() => setFlash(null)} />

            <TimelineList
                items={rows}
                loading={loading}
                error={error}
                emptyIcon={Activity}
                emptyTitle="No mortality recorded"
                emptyDescription="Losses appear here as they are recorded."
                renderItem={(r) => (
                    <TimelineRow
                        dotClass={r.voided ? 'bg-gray-300' : 'bg-red-500'}
                        title={
                            <span className={r.voided ? 'line-through opacity-60' : ''}>
                                {Number(r.quantity).toLocaleString()} {r.species}
                                {r.suspectedCause ? ` · ${r.suspectedCause}` : ''}
                            </span>
                        }
                        subtitle={
                            <span>
                                {formatDate(r.recordedAt)} · <UserName id={r.recordedByUserId} name={r.recordedByName} />
                            </span>
                        }
                        chip={r.voided ? <Badge variant="outline" className="text-[10px]">VOID</Badge> : null}
                        actions={isMaster && !r.voided ? (
                            <Button variant="ghost" size="sm" className="text-red-600" onClick={() => setVoidTarget(r)}>
                                Void
                            </Button>
                        ) : null}
                    />
                )}
            />

            <PaginationControls
                pageNumber={page + 1} itemCount={rows.length}
                hasNext={hasNext} hasPrev={hasPrev}
                onNext={() => hasNext && setPage((p) => p + 1)}
                onPrev={() => hasPrev && setPage((p) => Math.max(0, p - 1))}
                loading={loading} itemLabel="record"
            />

            <ReasonDialog
                open={!!voidTarget}
                title="Void mortality"
                description={
                    voidTarget
                        ? `Restore ${Number(voidTarget.quantity).toLocaleString()} ${voidTarget.species} to the pond? The record stays for audit.`
                        : undefined
                }
                buttonLabel="Void"
                destructive
                submitting={voidBusy}
                onClose={() => !voidBusy && setVoidTarget(null)}
                onConfirm={handleVoid}
            />
        </div>
    );
}