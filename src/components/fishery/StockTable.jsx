import { useNavigate } from 'react-router-dom';
import { MoreHorizontal, Fish, SlidersHorizontal, ArrowRightLeft } from 'lucide-react';
import { formatNumber, formatDate } from '@/utils/formatters';
import { stageLabel } from '@/utils/fishStages';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
    DropdownMenu, DropdownMenuContent, DropdownMenuItem,
    DropdownMenuTrigger, DropdownMenuLabel, DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import EmptyState from '@/components/shared/EmptyState';

export default function StockTable({
                                       rows,
                                       loading,
                                       error,
                                       isMaster,
                                       canTransfer = true,
                                       onAddStock,
                                       onAdjust,
                                       onTransfer,
                                       onHarvest,
                                   }) {
    const navigate = useNavigate();
    const columnCount = isMaster ? 7 : 6;

    return (
        <div className="space-y-3">
            {isMaster && (
                <div className="flex justify-end gap-2">
                    <Button size="sm" onClick={onAddStock} className="bg-primary-600 hover:bg-primary-700">
                        Add stock
                    </Button>
                    {onHarvest && (
                        <Button size="sm" variant="outline" onClick={onHarvest}>
                            Harvest
                        </Button>
                    )}
                </div>
            )}

            <div className="rounded-md border bg-white shadow-sm overflow-x-auto">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Species</TableHead>
                            <TableHead className="text-right">Fish</TableHead>
                            <TableHead className="text-right">Avg g</TableHead>
                            <TableHead>Stage</TableHead>
                            <TableHead className="text-right hidden md:table-cell">Biomass</TableHead>
                            <TableHead className="hidden md:table-cell">Stocked</TableHead>
                            {isMaster && <TableHead className="text-right w-[60px]">Actions</TableHead>}
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            <TableRow><TableCell colSpan={columnCount} className="text-center py-8">Loading…</TableCell></TableRow>
                        ) : error ? (
                            <TableRow><TableCell colSpan={columnCount} className="text-center py-8 text-red-500">{error}</TableCell></TableRow>
                        ) : !rows || rows.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={columnCount} className="p-0">
                                    <EmptyState icon={Fish} title="No stock recorded" description="Add stock to make this pond a feedable consumer." />
                                </TableCell>
                            </TableRow>
                        ) : rows.map((r) => {
                            const biomassKg = r.biomassKg
                                ?? (r.quantity && r.averageWeightG
                                    ? (Number(r.quantity) * Number(r.averageWeightG)) / 1000
                                    : null);
                            return (
                                <TableRow key={r.id}>
                                    <TableCell className="font-medium">{r.species}</TableCell>
                                    <TableCell className="text-right tabular-nums font-semibold">
                                        {formatNumber(r.quantity)}
                                    </TableCell>
                                    <TableCell className="text-right tabular-nums text-sm">
                                        {r.averageWeightG != null ? formatNumber(r.averageWeightG, { maximumFractionDigits: 2 }) : '—'}
                                    </TableCell>
                                    <TableCell>
                                        {r.stage ? (
                                            <Badge variant="outline" className="text-xs">{stageLabel(r.stage)}</Badge>
                                        ) : <span className="text-muted-foreground text-sm">—</span>}
                                    </TableCell>
                                    <TableCell className="text-right tabular-nums text-sm hidden md:table-cell">
                                        {biomassKg != null ? `${formatNumber(biomassKg, { maximumFractionDigits: 1 })} kg` : '—'}
                                    </TableCell>
                                    <TableCell className="text-sm text-muted-foreground hidden md:table-cell">
                                        {r.stockedAt ? formatDate(r.stockedAt) : '—'}
                                    </TableCell>
                                    {isMaster && (
                                        <TableCell className="text-right">
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" size="icon" aria-label="Row actions">
                                                        <MoreHorizontal className="h-4 w-4" />
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end">
                                                    <DropdownMenuLabel className="text-xs text-muted-foreground">{r.species}</DropdownMenuLabel>
                                                    <DropdownMenuSeparator />
                                                    <DropdownMenuItem onClick={() => onAdjust?.(r)}>
                                                        <SlidersHorizontal className="h-4 w-4 mr-2" /> Adjust
                                                    </DropdownMenuItem>
                                                    {canTransfer && (
                                                        <DropdownMenuItem onClick={() => onTransfer?.(r)}>
                                                            <ArrowRightLeft className="h-4 w-4 mr-2" /> Transfer
                                                        </DropdownMenuItem>
                                                    )}
                                                    <DropdownMenuItem onClick={() => navigate(`/fishery/ponds/${r.pondId}`)}>
                                                        <Fish className="h-4 w-4 mr-2" /> Open pond
                                                    </DropdownMenuItem>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </TableCell>
                                    )}
                                </TableRow>
                            );
                        })}
                    </TableBody>
                </Table>
            </div>
        </div>
    );
}