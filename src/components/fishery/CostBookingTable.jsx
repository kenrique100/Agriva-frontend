import { ExternalLink, Loader2, Package } from 'lucide-react';
import { formatCurrency, formatDateTime } from '@/utils/formatters';
import { Button } from '@/components/ui/button';
import CostBookingStatusBadge from './CostBookingStatusBadge';

const SOURCE_LABELS = {
    WATER_TREATMENT:       'Water treatment',
    VETERINARY_MEDICATION: 'Veterinary medication',
    EQUIPMENT_PURCHASE:    'Equipment purchase',
    EQUIPMENT:             'Equipment',
    HARVEST:               'Harvest',
    FEED_BATCH:            'Feed batch',
    FEED_PRODUCTION:       'Feed production',
    ENERGY:                'Energy',
    LABOR:                 'Labor',
};

const sourceLabel = (st) => {
    if (!st) return '—';
    return SOURCE_LABELS[st] || st.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
};

const shortId = (id) => (id ? String(id).slice(0, 8) : '—');

export default function CostBookingTable({
                                             bookings,
                                             loading,
                                             error,
                                             pondsMap,
                                             isMaster,
                                             onBook,
                                             busyId,
                                             busyBookAll,
                                         }) {
    if (loading && bookings.length === 0) {
        return (
            <div className="rounded-xl border bg-white p-10 text-center text-muted-foreground">
                Loading cost bookings…
            </div>
        );
    }

    if (error) {
        return (
            <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                {typeof error === 'string' ? error : 'Failed to load cost bookings.'}
            </div>
        );
    }

    if (bookings.length === 0) {
        return (
            <div className="rounded-xl border bg-white p-12 flex flex-col items-center gap-2">
                <Package className="h-10 w-10 text-muted-foreground opacity-40" />
                <p className="text-sm text-muted-foreground">No cost bookings match your filters.</p>
            </div>
        );
    }

    return (
        <div className="rounded-xl border bg-white shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
                <table className="w-full text-sm">
                    <thead className="bg-muted/30 border-b">
                    <tr className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                        <th className="text-left px-4 py-2.5">Source</th>
                        <th className="text-left px-4 py-2.5 hidden md:table-cell">Pond</th>
                        <th className="text-right px-4 py-2.5">Amount</th>
                        <th className="text-left px-4 py-2.5">Status</th>
                        <th className="text-left px-4 py-2.5 hidden lg:table-cell">Created</th>
                        {isMaster && <th className="text-right px-4 py-2.5 w-[110px]">Action</th>}
                    </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                    {bookings.map((b) => {
                        const pondName = b.pondId ? (pondsMap?.get(b.pondId) || 'Pond') : 'Farm-wide';
                        const canBook = b.status === 'UNBOOKED' || b.status === 'FAILED';
                        const isRowBusy = busyId === b.id;
                        const isDisabled = isRowBusy || busyBookAll;
                        const isBooked = b.status === 'BOOKED';
                        return (
                            <tr key={b.id} className={isBooked ? 'bg-emerald-50/30' : ''}>
                                <td className="px-4 py-3 align-top">
                                    <div className="font-medium text-gray-900">{sourceLabel(b.sourceType)}</div>
                                    <div className="text-[11px] text-muted-foreground mt-0.5 font-mono truncate max-w-[200px]" title={b.sourceId}>
                                        {shortId(b.sourceId)}…
                                    </div>
                                    {b.status === 'FAILED' && b.errorMessage && (
                                        <div className="text-[11px] text-red-700 mt-1 max-w-[280px] break-words">
                                            {b.errorMessage}
                                        </div>
                                    )}
                                    {isBooked && b.linkedExpenseId && (
                                        <div className="text-[11px] text-emerald-700 mt-1 flex items-center gap-1">
                                            <ExternalLink className="h-3 w-3 shrink-0" />
                                            <span className="font-mono">Expense {shortId(b.linkedExpenseId)}…</span>
                                        </div>
                                    )}
                                </td>
                                <td className="px-4 py-3 hidden md:table-cell align-top">
                                        <span className={`text-xs ${b.pondId ? 'text-blue-700 font-medium' : 'text-gray-400 italic'}`}>
                                            {pondName}
                                        </span>
                                </td>
                                <td className="px-4 py-3 text-right align-top font-mono whitespace-nowrap">
                                    {formatCurrency(b.amount, b.currency || 'XAF')}
                                </td>
                                <td className="px-4 py-3 align-top">
                                    <CostBookingStatusBadge status={b.status} />
                                </td>
                                <td className="px-4 py-3 hidden lg:table-cell align-top text-xs text-muted-foreground whitespace-nowrap">
                                    {b.createdAt ? formatDateTime(b.createdAt) : '—'}
                                </td>
                                {isMaster && (
                                    <td className="px-4 py-3 text-right align-top">
                                        {canBook ? (
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() => onBook(b)}
                                                disabled={isDisabled}
                                                className="h-8"
                                            >
                                                {isRowBusy && <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" />}
                                                {isRowBusy ? 'Booking…' : 'Book'}
                                            </Button>
                                        ) : (
                                            <span className="text-[11px] text-emerald-600 font-medium">Completed</span>
                                        )}
                                    </td>
                                )}
                            </tr>
                        );
                    })}
                    </tbody>
                </table>
            </div>
        </div>
    );
}