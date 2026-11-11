import { formatDate } from '@/utils/formatters';
import {
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import EmptyState from '@/components/shared/EmptyState';
import { Fish } from 'lucide-react';

const fmtNum = (v) => (v == null ? '—' : Number(v).toLocaleString());
const fmtWeight = (v) =>
    v == null ? '—' : `${Number(v).toLocaleString(undefined, { maximumFractionDigits: 2 })} g`;

/**
 * Renders the per-species stock rows of one pond.
 * `rows` comes from GET /fishery/ponds/{id}/stock — an array (not paginated).
 */
export default function PondStockTable({ rows, loading, error }) {
    return (
        <div className="rounded-md border bg-white shadow-sm overflow-x-auto">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Species</TableHead>
                        <TableHead className="text-right">Quantity</TableHead>
                        <TableHead className="text-right">Avg Weight</TableHead>
                        <TableHead>Stage</TableHead>
                        <TableHead>Stocked At</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {loading ? (
                        <TableRow>
                            <TableCell colSpan={5} className="text-center py-8">Loading…</TableCell>
                        </TableRow>
                    ) : error ? (
                        <TableRow>
                            <TableCell colSpan={5} className="text-center py-8 text-red-500">
                                {error}
                            </TableCell>
                        </TableRow>
                    ) : !rows || rows.length === 0 ? (
                        <TableRow>
                            <TableCell colSpan={5} className="p-0">
                                <EmptyState
                                    icon={Fish}
                                    title="No stock recorded"
                                    description="Add stock from the button above to make this pond a feedable consumer."
                                />
                            </TableCell>
                        </TableRow>
                    ) : (
                        rows.map((r) => (
                            <TableRow key={r.id}>
                                <TableCell className="font-medium">{r.species}</TableCell>
                                <TableCell className="text-right font-semibold">
                                    {fmtNum(r.quantity)}
                                </TableCell>
                                <TableCell className="text-right text-sm">
                                    {fmtWeight(r.averageWeightG)}
                                </TableCell>
                                <TableCell>
                                    {r.stage ? (
                                        <Badge variant="outline" className="text-xs font-mono">
                                            {r.stage}
                                        </Badge>
                                    ) : (
                                        <span className="text-muted-foreground text-sm">—</span>
                                    )}
                                </TableCell>
                                <TableCell className="text-sm text-muted-foreground">
                                    {r.stockedAt ? formatDate(r.stockedAt) : '—'}
                                </TableCell>
                            </TableRow>
                        ))
                    )}
                </TableBody>
            </Table>
        </div>
    );
}