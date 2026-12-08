import { useState } from 'react';
import { usePonds } from '@/hooks/usePonds';
import { formatNumber } from '@/utils/formatters';
import PageHeader from '@/components/shared/PageHeader';
import PaginationControls from '@/components/shared/PaginationControls';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Fish } from 'lucide-react';

const PAGE_SIZE = 20;

export default function StockOverview() {
    const [page, setPage] = useState(0);
    const { data, loading, error } = usePonds({ page, size: PAGE_SIZE, includeStock: true });

    const rows = (data?.content ?? []).flatMap((pond) => {
        const stocks = pond.stock?.species || [];
        if (stocks.length === 0) {
            return [{ pondId: pond.id, pondName: pond.name, species: '—', quantity: 0 }];
        }
        return stocks.map((species) => ({
            pondId: pond.id, pondName: pond.name, species, quantity: null,
        }));
    });

    return (
        <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
            <PageHeader title="Stock" subtitle="Farm-wide stock across all ponds." />
            <div className="rounded-md border bg-white shadow-sm overflow-x-auto">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Pond</TableHead>
                            <TableHead>Species</TableHead>
                            <TableHead className="text-right">Fish</TableHead>
                            <TableHead className="text-right">Avg weight</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            <TableRow><TableCell colSpan={4} className="text-center py-8">Loading…</TableCell></TableRow>
                        ) : error ? (
                            <TableRow><TableCell colSpan={4} className="text-center text-red-500 py-8">{error}</TableCell></TableRow>
                        ) : rows.length === 0 ? (
                            <TableRow><TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                                <Fish className="h-8 w-8 mx-auto opacity-40" /> No stock recorded yet.
                            </TableCell></TableRow>
                        ) : rows.map((r, i) => (
                            <TableRow key={`${r.pondId}-${i}`}>
                                <TableCell className="font-medium">{r.pondName}</TableCell>
                                <TableCell>{r.species}</TableCell>
                                <TableCell className="text-right">{r.quantity == null ? '—' : formatNumber(r.quantity)}</TableCell>
                                <TableCell className="text-right">—</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
            <PaginationControls
                pageNumber={page + 1}
                itemCount={data?.content?.length ?? 0}
                hasNext={data?.hasNext ?? false}
                hasPrev={data?.hasPrev ?? false}
                onNext={() => data?.hasNext && setPage((p) => p + 1)}
                onPrev={() => data?.hasPrev && setPage((p) => Math.max(0, p - 1))}
                loading={loading}
                itemLabel="pond"
            />
        </div>
    );
}