import { useState } from 'react';
import { useFarmHarvests } from '@/hooks/useFisheryOps';
import { formatDate } from '@/utils/formatters';
import PageHeader from '@/components/shared/PageHeader';
import PaginationControls from '@/components/shared/PaginationControls';
import UserName from '@/components/fishery/UserName';
import FisheryExportButton from '@/components/fishery/FisheryExportButton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

const PAGE_SIZE = 20;

export default function HarvestsOverview() {
    const [page, setPage] = useState(0);
    const { data, loading, error } = useFarmHarvests(page, PAGE_SIZE);
    const rows = data?.content ?? [];

    return (
        <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
            <PageHeader
                title="Harvests"
                subtitle="Farm-wide harvest log."
                actions={
                    <FisheryExportButton
                        endpoint="harvests"
                        label="Export CSV"
                        title="Export harvests"
                        description="Downloads all farm harvests in the selected range as CSV."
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
                            <TableHead className="text-right">Weight (kg)</TableHead>
                            <TableHead>Buyer</TableHead>
                            <TableHead>Recorded by</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            <TableRow><TableCell colSpan={7} className="text-center py-8">Loading…</TableCell></TableRow>
                        ) : error ? (
                            <TableRow><TableCell colSpan={7} className="text-center text-red-500 py-8">{error}</TableCell></TableRow>
                        ) : rows.length === 0 ? (
                            <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">No harvests recorded.</TableCell></TableRow>
                        ) : rows.map((r) => (
                            <TableRow key={r.id}>
                                <TableCell>{formatDate(r.harvestedAt)}</TableCell>
                                <TableCell className="font-medium">{r.pondName || r.pondId?.slice(0, 8)}</TableCell>
                                <TableCell>{r.species}</TableCell>
                                <TableCell className="text-right">{r.quantity}</TableCell>
                                <TableCell className="text-right">{r.totalWeightKg ?? '—'}</TableCell>
                                <TableCell className="text-sm text-muted-foreground">{r.buyer || '—'}</TableCell>
                                <TableCell className="text-xs"><UserName id={r.createdByUserId} name={r.createdByName} /></TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
            <PaginationControls pageNumber={page + 1} itemCount={rows.length}
                                hasNext={data?.hasNext ?? false} hasPrev={data?.hasPrev ?? false}
                                onNext={() => data?.hasNext && setPage((p) => p + 1)}
                                onPrev={() => data?.hasPrev && setPage((p) => Math.max(0, p - 1))}
                                loading={loading} itemLabel="harvest" />
        </div>
    );
}