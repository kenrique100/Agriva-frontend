import { useState } from 'react';
import { useFarmMortality } from '@/hooks/useFisheryOps';
import { formatDate } from '@/utils/formatters';
import PageHeader from '@/components/shared/PageHeader';
import PaginationControls from '@/components/shared/PaginationControls';
import UserName from '@/components/fishery/UserName';
import FisheryExportButton from '@/components/fishery/FisheryExportButton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';

const PAGE_SIZE = 20;

export default function MortalityOverview() {
    const [page, setPage] = useState(0);
    const { data, loading, error } = useFarmMortality(page, PAGE_SIZE);
    const rows = data?.content ?? [];

    return (
        <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
            <PageHeader
                title="Mortality"
                subtitle="Farm-wide mortality log."
                actions={
                    <FisheryExportButton
                        endpoint="mortality"
                        label="Export CSV"
                        title="Export mortality records"
                        description="Downloads all farm mortality records in the selected range as CSV."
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
                            <TableHead>Species</TableHead>
                            <TableHead className="text-right">Quantity</TableHead>
                            <TableHead>Cause</TableHead>
                            <TableHead>Recorded by</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            <TableRow><TableCell colSpan={6} className="text-center py-8">Loading…</TableCell></TableRow>
                        ) : error ? (
                            <TableRow><TableCell colSpan={6} className="text-center text-red-500 py-8">{error}</TableCell></TableRow>
                        ) : rows.length === 0 ? (
                            <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">No mortality recorded.</TableCell></TableRow>
                        ) : rows.map((r) => (
                            <TableRow key={r.id} className={r.voided ? 'opacity-60' : ''}>
                                <TableCell>{formatDate(r.recordedAt)}</TableCell>
                                <TableCell className="font-medium">{r.pondName || r.pondId?.slice(0, 8)}</TableCell>
                                <TableCell>{r.species}</TableCell>
                                <TableCell className="text-right font-semibold">{r.quantity}</TableCell>
                                <TableCell className="text-sm text-muted-foreground truncate max-w-xs">
                                    {r.suspectedCause || '—'}
                                    {r.voided && <Badge variant="outline" className="ml-2 text-[10px]">VOID</Badge>}
                                </TableCell>
                                <TableCell className="text-xs"><UserName id={r.recordedByUserId} name={r.recordedByName} /></TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
            <PaginationControls pageNumber={page + 1} itemCount={rows.length}
                                hasNext={data?.hasNext ?? false} hasPrev={data?.hasPrev ?? false}
                                onNext={() => data?.hasNext && setPage((p) => p + 1)}
                                onPrev={() => data?.hasPrev && setPage((p) => Math.max(0, p - 1))}
                                loading={loading} itemLabel="record" />
        </div>
    );
}