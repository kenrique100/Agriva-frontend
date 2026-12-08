import { useEffect, useState } from 'react';
import { useTreatments } from '@/hooks/useFisheryOps';
import api from '@/services/api';
import { formatDate, extractErrorMessage } from '@/utils/formatters';
import { Stethoscope, Plus, Trash2 } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import FlashBanner from '@/components/shared/FlashBanner';
import EmptyState from '@/components/shared/EmptyState';
import PaginationControls from '@/components/shared/PaginationControls';
import ConfirmDialog from '@/components/ui/confirm-dialog';
import UserName from '@/components/fishery/UserName';
import RecordTreatmentDialog from './RecordTreatmentDialog';

const PAGE_SIZE = 20;
const fmtDosage = (v) => (v == null ? '—' : Number(v).toLocaleString(undefined, { maximumFractionDigits: 4 }));

export default function TreatmentsTab({ pondId, pondName, isMaster }) {
    const [page, setPage] = useState(0);
    const { data: res, loading, error, refetch } = useTreatments(pondId, page, PAGE_SIZE);

    const records = res?.content || [];
    const hasNext = res?.hasNext === true;
    const hasPrev = res?.hasPrevious === true;
    const pageNumber = (res?.page ?? page) + 1;

    const [showRecord, setShowRecord] = useState(false);
    const [voidTarget, setVoidTarget] = useState(null);
    const [voidReason, setVoidReason] = useState('');
    const [voidBusy, setVoidBusy] = useState(false);
    const [flash, setFlash] = useState(null);

    useEffect(() => {
        if (!flash) return;
        const t = setTimeout(() => setFlash(null), 5000);
        return () => clearTimeout(t);
    }, [flash]);

    const handleSaved = () => {
        setShowRecord(false);
        setFlash({ type: 'success', text: 'Treatment recorded.' });
        refetch();
    };

    const handleVoid = async () => {
        if (!voidTarget) return;
        if (voidReason.trim().length < 4) {
            setFlash({ type: 'error', text: 'Void reason must be at least 4 characters.' });
            return;
        }
        setVoidBusy(true);
        try {
            await api.post(`/fishery/ponds/${pondId}/treatments/${voidTarget.id}/void`, {
                reason: voidReason.trim(),
            });
            setFlash({ type: 'success', text: 'Treatment voided.' });
            setVoidTarget(null); setVoidReason('');
            if (records.length === 1 && page > 0) setPage((p) => p - 1);
            else refetch();
        } catch (err) {
            setFlash({ type: 'error', text: extractErrorMessage(err, 'Failed to void treatment.') });
        } finally {
            setVoidBusy(false);
        }
    };

    const columnCount = isMaster ? 7 : 6;

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="text-base font-semibold flex items-center gap-2">
                        <Stethoscope className="h-5 w-5 text-violet-600" /> Treatments
                    </h3>
                    <p className="text-sm text-muted-foreground mt-0.5">
                        Medications and prophylaxis administered to this pond.
                    </p>
                </div>
                {isMaster && (
                    <Button size="sm" onClick={() => setShowRecord(true)} className="bg-primary-600 hover:bg-primary-700">
                        <Plus className="h-4 w-4 mr-1" /> Record Treatment
                    </Button>
                )}
            </div>

            <FlashBanner flash={flash} onClose={() => setFlash(null)} />

            <div className="rounded-md border bg-white shadow-sm overflow-x-auto">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Date</TableHead>
                            <TableHead>Medication</TableHead>
                            <TableHead className="text-right">Dosage</TableHead>
                            <TableHead className="text-right">Withdrawal</TableHead>
                            <TableHead>Notes</TableHead>
                            <TableHead className="hidden md:table-cell">Administered By</TableHead>
                            {isMaster && <TableHead className="text-right w-[60px]">Actions</TableHead>}
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            <TableRow><TableCell colSpan={columnCount} className="text-center py-8">Loading…</TableCell></TableRow>
                        ) : error ? (
                            <TableRow><TableCell colSpan={columnCount} className="text-center py-8 text-red-500">{error}</TableCell></TableRow>
                        ) : records.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={columnCount} className="p-0">
                                    <EmptyState icon={Stethoscope} title="No treatments recorded"
                                                description={isMaster ? 'Record the first medication for this pond.' : 'No treatments on this pond yet.'} />
                                </TableCell>
                            </TableRow>
                        ) : records.map((r) => {
                            const isVoid = r.voided === true;
                            return (
                                <TableRow key={r.id} className={isVoid ? 'opacity-60' : ''}>
                                    <TableCell className="text-sm whitespace-nowrap">{formatDate(r.administeredAt)}</TableCell>
                                    <TableCell className="font-medium">
                                        {r.medicationName}
                                        {isVoid && <Badge variant="outline" className="ml-2 text-[10px]">VOIDED</Badge>}
                                    </TableCell>
                                    <TableCell className="text-right text-sm">
                                        <span className="font-mono">{fmtDosage(r.dosage)} {r.dosageUnit}</span>
                                    </TableCell>
                                    <TableCell className="text-right text-sm">
                                        {r.inWithdrawal ? (
                                            <Badge className="bg-red-100 text-red-700 border-red-200 hover:bg-red-100 text-xs">
                                                Until {formatDate(r.withdrawalEndsOn)}
                                            </Badge>
                                        ) : r.withdrawalEndsOn ? (
                                            <Badge variant="outline" className="text-xs">
                                                Ended {formatDate(r.withdrawalEndsOn)}
                                            </Badge>
                                        ) : '—'}
                                    </TableCell>
                                    <TableCell className="text-sm text-muted-foreground max-w-[240px] truncate" title={r.notes || ''}>
                                        {r.notes || '—'}
                                    </TableCell>
                                    <TableCell className="text-xs text-muted-foreground hidden md:table-cell">
                                        <UserName id={r.administeredByUserId} name={r.administeredByName} />
                                    </TableCell>
                                    {isMaster && !isVoid && (
                                        <TableCell className="text-right">
                                            <Button variant="ghost" size="icon" className="text-red-500"
                                                    title="Void treatment" onClick={() => setVoidTarget(r)}>
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </TableCell>
                                    )}
                                    {isMaster && isVoid && <TableCell />}
                                </TableRow>
                            );
                        })}
                    </TableBody>
                </Table>
            </div>

            <PaginationControls pageNumber={pageNumber} itemCount={records.length}
                                hasNext={hasNext} hasPrev={hasPrev}
                                onNext={() => hasNext && setPage((p) => p + 1)}
                                onPrev={() => hasPrev && setPage((p) => Math.max(0, p - 1))}
                                loading={loading} itemLabel="treatment" />

            {showRecord && (
                <RecordTreatmentDialog open={showRecord} onClose={() => setShowRecord(false)}
                                       onSaved={handleSaved} pondId={pondId} pondName={pondName} />
            )}

            <ConfirmDialog open={!!voidTarget}
                           onClose={() => { if (!voidBusy) { setVoidTarget(null); setVoidReason(''); } }}
                           onConfirm={handleVoid} submitting={voidBusy}
                           title="Void Treatment"
                           description={
                               `Void the ${voidTarget?.medicationName || ''} treatment? ` +
                               `The record stays for audit and the withdrawal period is cleared.`
                           }
                           buttonLabel="Void Treatment"
            />

            {voidTarget && (
                <div className="mt-2">
                    <label className="text-xs font-medium text-muted-foreground">Void reason (4–500 chars)</label>
                    <input
                        className="mt-1 w-full rounded-md border border-input px-3 py-2 text-sm"
                        value={voidReason}
                        onChange={(e) => setVoidReason(e.target.value)}
                        placeholder="e.g. Entered in error"
                        maxLength={500}
                    />
                </div>
            )}
        </div>
    );
}