import { useEffect, useState } from 'react';
import { useTreatments } from '@/hooks/useFisheryOps';
import api from '@/services/api';
import { formatDate, extractErrorMessage } from '@/utils/formatters';
import { Stethoscope, Plus, Trash2 } from 'lucide-react';

import {
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import FlashBanner from '@/components/shared/FlashBanner';
import EmptyState from '@/components/shared/EmptyState';
import PaginationControls from '@/components/shared/PaginationControls';
import ConfirmDialog from '@/components/ui/confirm-dialog';

import RecordTreatmentDialog from './RecordTreatmentDialog';

const PAGE_SIZE = 20;

const fmtDosage = (v) =>
    v == null ? '—' : Number(v).toLocaleString(undefined, { maximumFractionDigits: 4 });

export default function TreatmentsTab({ pondId, pondName, isMaster }) {
    const [page, setPage] = useState(0);
    const { data: res, loading, error, refetch } = useTreatments(pondId, page, PAGE_SIZE);

    const records    = res?.content || [];
    const hasNext    = res?.hasNext === true;
    const hasPrev    = res?.hasPrevious === true;
    const pageNumber = (res?.page ?? page) + 1;

    const [showRecord, setShowRecord] = useState(false);
    const [deletingTreatment, setDeletingTreatment] = useState(null);
    const [deletingBusy, setDeletingBusy] = useState(false);
    const [flash, setFlash] = useState(null);

    useEffect(() => {
        if (!flash) return;
        const t = setTimeout(() => setFlash(null), 5000);
        return () => clearTimeout(t);
    }, [flash]);

    const goNext = () => { if (hasNext) setPage((p) => p + 1); };
    const goPrev = () => { if (hasPrev) setPage((p) => Math.max(0, p - 1)); };

    const handleSaved = () => {
        setShowRecord(false);
        setFlash({ type: 'success', text: 'Treatment recorded.' });
        refetch();
    };

    const handleDelete = async () => {
        if (!deletingTreatment) return;
        setDeletingBusy(true);
        try {
            await api.delete(
                `/fishery/ponds/${pondId}/treatments/${deletingTreatment.id}`
            );
            setFlash({ type: 'success', text: 'Treatment deleted.' });
            setDeletingTreatment(null);
            // If the deleted row was the last on a non-first page, step back
            if (records.length === 1 && page > 0) {
                setPage((p) => p - 1);
            } else {
                refetch();
            }
        } catch (err) {
            setFlash({
                type: 'error',
                text: extractErrorMessage(err, 'Failed to delete treatment.'),
            });
            setDeletingTreatment(null);
        } finally {
            setDeletingBusy(false);
        }
    };

    const columnCount = isMaster ? 7 : 6;

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="text-base font-semibold flex items-center gap-2">
                        <Stethoscope className="h-5 w-5 text-violet-600" />
                        Treatments
                    </h3>
                    <p className="text-sm text-muted-foreground mt-0.5">
                        Medications and prophylaxis administered to this pond.
                    </p>
                </div>
                {isMaster && (
                    <Button
                        size="sm"
                        onClick={() => setShowRecord(true)}
                        className="bg-primary-600 hover:bg-primary-700"
                    >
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
                            <TableHead className="hidden md:table-cell">Recorded By</TableHead>
                            {isMaster && <TableHead className="text-right w-[60px]">Actions</TableHead>}
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            <TableRow>
                                <TableCell colSpan={columnCount} className="text-center py-8">
                                    Loading…
                                </TableCell>
                            </TableRow>
                        ) : error ? (
                            <TableRow>
                                <TableCell colSpan={columnCount} className="text-center py-8 text-red-500">
                                    {error}
                                </TableCell>
                            </TableRow>
                        ) : records.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={columnCount} className="p-0">
                                    <EmptyState
                                        icon={Stethoscope}
                                        title="No treatments recorded"
                                        description={
                                            isMaster
                                                ? 'No medications have been administered to this pond yet.'
                                                : 'No treatments recorded on this pond.'
                                        }
                                    />
                                </TableCell>
                            </TableRow>
                        ) : (
                            records.map((r) => (
                                <TableRow key={r.id}>
                                    <TableCell className="text-sm whitespace-nowrap">
                                        {formatDate(r.administeredAt)}
                                    </TableCell>
                                    <TableCell className="font-medium">{r.medicationName}</TableCell>
                                    <TableCell className="text-right text-sm">
                                        <span className="font-mono">
                                            {fmtDosage(r.dosage)} {r.dosageUnit}
                                        </span>
                                    </TableCell>
                                    <TableCell className="text-right text-sm">
                                        {r.withdrawalDays != null ? (
                                            <Badge variant="outline" className="text-xs">
                                                {r.withdrawalDays} d
                                            </Badge>
                                        ) : '—'}
                                    </TableCell>
                                    <TableCell
                                        className="text-sm text-muted-foreground max-w-[240px] truncate"
                                        title={r.notes || ''}
                                    >
                                        {r.notes || '—'}
                                    </TableCell>
                                    <TableCell className="text-xs text-muted-foreground hidden md:table-cell">
                                        {r.administeredByUserId
                                            ? r.administeredByUserId.slice(0, 8)
                                            : '—'}
                                    </TableCell>
                                    {isMaster && (
                                        <TableCell className="text-right">
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="text-red-500"
                                                title="Delete treatment"
                                                onClick={() => setDeletingTreatment(r)}
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </TableCell>
                                    )}
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>

            <PaginationControls
                pageNumber={pageNumber}
                itemCount={records.length}
                hasNext={hasNext}
                hasPrev={hasPrev}
                onNext={goNext}
                onPrev={goPrev}
                loading={loading}
                itemLabel="treatment"
            />

            {showRecord && (
                <RecordTreatmentDialog
                    open={showRecord}
                    onClose={() => setShowRecord(false)}
                    onSaved={handleSaved}
                    pondId={pondId}
                    pondName={pondName}
                />
            )}

            <ConfirmDialog
                open={!!deletingTreatment}
                onClose={() => !deletingBusy && setDeletingTreatment(null)}
                onConfirm={handleDelete}
                submitting={deletingBusy}
                title="Delete Treatment"
                description={
                    `Delete the ${deletingTreatment?.medicationName || ''} treatment? ` +
                    `This is a hard delete and cannot be undone.`
                }
                buttonLabel="Delete Treatment"
            />
        </div>
    );
}