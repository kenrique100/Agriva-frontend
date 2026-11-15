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

function consumerLink(type, id) {
    if (type === 'FISHERY') return `/fishery/ponds/${id}`;
    if (type === 'POULTRY') return `/poultry/houses/${id}`;
    return null;
}

export default function FeedingsTable({
                                          feedings,
                                          loading,
                                          error,
                                          showConsumer = true,
                                          emptyDescription = 'No feedings recorded yet.',
                                          emptyAction,
                                      }) {
    const columnCount = showConsumer ? 6 : 5;

    const renderStatus = () => {
        if (loading) return <div className="text-center py-8 text-sm text-muted-foreground">Loading…</div>;
        if (error) return <div className="text-center py-8 text-sm text-red-500">{error}</div>;
        if (!feedings || feedings.length === 0) {
            return (
                <EmptyState
                    icon={Utensils}
                    title="No feedings recorded"
                    description={emptyDescription}
                    action={emptyAction}
                />
            );
        }
        return null;
    };

    const status = renderStatus();

    return (
        <>
            <div className="md:hidden space-y-2">
                {status ?? feedings.map((f) => {
                    const link = consumerLink(f.consumerType, f.consumerId);
                    return (
                        <div key={f.id} className="rounded-lg border bg-white p-4 shadow-sm">
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-xs text-muted-foreground">{formatDate(f.fedAt)}</span>
                                <span className="text-sm font-semibold">{fmtKg(f.quantityKg)}</span>
                            </div>

                            {showConsumer && (
                                <div className="flex items-center gap-2 mb-2">
                                    <ConsumerTypeBadge type={f.consumerType} />
                                    {link ? (
                                        <Link to={link}
                                              className="font-medium text-sm hover:text-primary-600 truncate">
                                            {f.consumerDisplayName}
                                        </Link>
                                    ) : (
                                        <span className="font-medium text-sm truncate">{f.consumerDisplayName}</span>
                                    )}
                                </div>
                            )}

                            <div className="grid grid-cols-2 gap-2 text-xs">
                                <div>
                                    <span className="text-muted-foreground">Headcount: </span>
                                    <span className="font-medium">{fmtNum(f.consumerHeadcount)}</span>
                                </div>
                                <div className="text-right">
                                    {f.consumerStage ? (
                                        <Badge variant="outline" className="text-[10px] font-mono">
                                            {f.consumerStage}
                                        </Badge>
                                    ) : (
                                        <span className="text-muted-foreground">—</span>
                                    )}
                                </div>
                            </div>

                            {f.notes && (
                                <p className="text-xs text-muted-foreground mt-2 line-clamp-2">{f.notes}</p>
                            )}
                        </div>
                    );
                })}
            </div>

            <div className="hidden md:block rounded-md border bg-white shadow-sm overflow-x-auto">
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
                        {status ? (
                            <TableRow>
                                <TableCell colSpan={columnCount} className="p-0">{status}</TableCell>
                            </TableRow>
                        ) : feedings.map((f) => {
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
                        })}
                    </TableBody>
                </Table>
            </div>
        </>
    );
}