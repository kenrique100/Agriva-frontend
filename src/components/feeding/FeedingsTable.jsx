import { Link } from 'react-router-dom';
import { formatDate } from '@/utils/formatters';
import { Utensils } from 'lucide-react';

import {
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import EmptyState from '@/components/shared/EmptyState';
import ConsumerTypeBadge from './ConsumerTypeBadge';

const fmtKg  = (v) => (v == null ? '—' : `${Number(v).toLocaleString(undefined, { maximumFractionDigits: 4 })} kg`);
const fmtNum = (v) => (v == null ? '—' : Number(v).toLocaleString());

/** Pond detail route for FISHERY rows, House detail route for POULTRY rows. */
function consumerLink(type, id) {
    if (type === 'FISHERY') return `/fishery/ponds/${id}`;
    if (type === 'POULTRY') return `/poultry/houses/${id}`;
    return null;
}

/**
 * Presentational table used both by the main Feedings page and by the
 * embedded "Feedings" tab on Pond / House detail pages.
 *
 * @param {Array}     feedings          list of FeedingEventResponse
 * @param {boolean}   loading
 * @param {string}    error
 * @param {boolean}   showConsumer      hide consumer column when embedded
 * @param {string}    emptyDescription
 * @param {node}      emptyAction       optional CTA rendered below empty state
 */
export default function FeedingsTable({
                                          feedings,
                                          loading,
                                          error,
                                          showConsumer = true,
                                          emptyDescription = 'No feedings recorded yet.',
                                          emptyAction,
                                      }) {
    const columnCount = showConsumer ? 6 : 5;

    return (
        <div className="rounded-md border bg-white shadow-sm overflow-x-auto">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Date</TableHead>
                        {showConsumer && <TableHead>Consumer</TableHead>}
                        <TableHead className="text-right">Headcount</TableHead>
                        <TableHead className="text-right">Quantity</TableHead>
                        <TableHead>Stage</TableHead>
                        <TableHead>Notes</TableHead>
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
                    ) : !feedings || feedings.length === 0 ? (
                        <TableRow>
                            <TableCell colSpan={columnCount} className="p-0">
                                <EmptyState
                                    icon={Utensils}
                                    title="No feedings recorded"
                                    description={emptyDescription}
                                    action={emptyAction}
                                />
                            </TableCell>
                        </TableRow>
                    ) : (
                        feedings.map((f) => {
                            const link = consumerLink(f.consumerType, f.consumerId);
                            return (
                                <TableRow key={f.id}>
                                    <TableCell className="text-sm whitespace-nowrap">
                                        {formatDate(f.fedAt)}
                                    </TableCell>
                                    {showConsumer && (
                                        <TableCell>
                                            <div className="flex items-center gap-2">
                                                <ConsumerTypeBadge type={f.consumerType} />
                                                {link ? (
                                                    <Link
                                                        to={link}
                                                        className="font-medium hover:text-primary-600 truncate max-w-[240px]"
                                                        title={f.consumerDisplayName}
                                                    >
                                                        {f.consumerDisplayName}
                                                    </Link>
                                                ) : (
                                                    <span
                                                        className="font-medium truncate max-w-[240px]"
                                                        title={f.consumerDisplayName}
                                                    >
                                                        {f.consumerDisplayName}
                                                    </span>
                                                )}
                                            </div>
                                        </TableCell>
                                    )}
                                    <TableCell className="text-right text-sm">
                                        {fmtNum(f.consumerHeadcount)}
                                    </TableCell>
                                    <TableCell className="text-right font-semibold">
                                        {fmtKg(f.quantityKg)}
                                    </TableCell>
                                    <TableCell>
                                        {f.consumerStage ? (
                                            <Badge variant="outline" className="text-xs font-mono">
                                                {f.consumerStage}
                                            </Badge>
                                        ) : (
                                            <span className="text-muted-foreground">—</span>
                                        )}
                                    </TableCell>
                                    <TableCell
                                        className="text-sm text-muted-foreground max-w-[220px] truncate"
                                        title={f.notes || ''}
                                    >
                                        {f.notes || '—'}
                                    </TableCell>
                                </TableRow>
                            );
                        })
                    )}
                </TableBody>
            </Table>
        </div>
    );
}