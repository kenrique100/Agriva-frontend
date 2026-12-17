import { useState } from 'react';
import { useFarmTreatments } from '@/hooks/useFisheryOps';
import { formatDate } from '@/utils/formatters';
import PageHeader from '@/components/shared/PageHeader';
import PaginationControls from '@/components/shared/PaginationControls';
import UserName from '@/components/fishery/UserName';
import FisheryExportButton from '@/components/fishery/FisheryExportButton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';

const PAGE_SIZE = 20;

export default function TreatmentsOverview() {
    const [page, setPage] = useState(0);
    const { data, loading, error } = useFarmTreatments(page, PAGE_SIZE);
    const rows = data?.content ?? [];

    return (
        <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
            <PageHeader
                title="Treatments"
                subtitle="Farm-wide medication treatments."
                actions={
                    <FisheryExportButton
                        endpoint="treatments"
                        label="Export CSV"
                        title="Export treatments"
                        description="Downloads all farm treatments in the selected range as CSV."
                        variant="outline"
                        className="bg-white"
                    />
                }
            />
            <div className="rounded-md border bg-white shadow-sm overflow-x-auto">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Date</TableHead>
                            <TableHead>Pond</TableHead>
                            <TableHead>Medication</TableHead>
                            <TableHead className="text-right">Withdrawal</TableHead>
                            <TableHead>Administered by</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            <TableRow><TableCell colSpan={5} className="text-center py-8">Loading…</TableCell></TableRow>
                        ) : error ? (
                            <TableRow><TableCell colSpan={5} className="text-center text-red-500 py-8">{error}</TableCell></TableRow>
                        ) : rows.length === 0 ? (
                            <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">No treatments recorded.</TableCell></TableRow>
                        ) : rows.map((r) => (
                            <TableRow key={r.id} className={r.voided ? 'opacity-60' : ''}>
                                <TableCell>{formatDate(r.administeredAt)}</TableCell>
                                <TableCell className="font-medium">{r.pondName || r.pondId?.slice(0, 8)}</TableCell>
                                <TableCell>{r.medicationName}</TableCell>
                                <TableCell className="text-right">
                                    {r.inWithdrawal ? (
                                        <Badge className="bg-red-100 text-red-700 border-red-200">Until {formatDate(r.withdrawalEndsOn)}</Badge>
                                    ) : r.withdrawalEndsOn ? (
                                        <Badge variant="outline">Ended {formatDate(r.withdrawalEndsOn)}</Badge>
                                    ) : '—'}
                                </TableCell>
                                <TableCell className="text-xs"><UserName id={r.administeredByUserId} name={r.administeredByName} /></TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
            <PaginationControls pageNumber={page + 1} itemCount={rows.length}
                                hasNext={data?.hasNext ?? false} hasPrev={data?.hasPrev ?? false}
                                onNext={() => data?.hasNext && setPage((p) => p + 1)}
                                onPrev={() => data?.hasPrev && setPage((p) => Math.max(0, p - 1))}
                                loading={loading} itemLabel="treatment" />
        </div>
    );
}