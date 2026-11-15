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

export default function PondStockTable({ rows, loading, error }) {
    const status = loading
        ? <div className="text-center py-8 text-sm text-muted-foreground">Loading…</div>
        : error
            ? <div className="text-center py-8 text-sm text-red-500">{error}</div>
            : !rows || rows.length === 0
                ? (
                    <EmptyState
                        icon={Fish}
                        title="No stock recorded"
                        description="Add stock from the button above to make this pond a feedable consumer."
                    />
                )
                : null;

    return (
        <>
            <div className="md:hidden space-y-2">
                {status ?? rows.map((r) => (
                    <div key={r.id} className="rounded-lg border bg-white p-4 shadow-sm">
                        <div className="flex items-center justify-between mb-2">
                            <span className="font-medium text-sm">{r.species}</span>
                            {r.stage ? (
                                <Badge variant="outline" className="text-[10px] font-mono">{r.stage}</Badge>
                            ) : null}
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                            <div>
                                <span className="text-muted-foreground">Quantity: </span>
                                <span className="font-semibold">{fmtNum(r.quantity)}</span>
                            </div>
                            <div className="text-right">
                                <span className="text-muted-foreground">Avg weight: </span>
                                <span className="font-medium">{fmtWeight(r.averageWeightG)}</span>
                            </div>
                        </div>
                        {r.stockedAt && (
                            <p className="text-xs text-muted-foreground mt-2">
                                Stocked {formatDate(r.stockedAt)}
                            </p>
                        )}
                    </div>
                ))}
            </div>

            <div className="hidden md:block rounded-md border bg-white shadow-sm overflow-x-auto">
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
                        {status ? (
                            <TableRow>
                                <TableCell colSpan={5} className="p-0">{status}</TableCell>
                            </TableRow>
                        ) : rows.map((r) => (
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
                        ))}
                    </TableBody>
                </Table>
            </div>
        </>
    );
}