import { useState } from 'react';
import { formatDateTime } from '@/utils/formatters';
import {
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import EmptyState from '@/components/shared/EmptyState';
import StagingStatusBadge from './StagingStatusBadge';
import { ChevronDown, ChevronRight, FileText, AlertCircle } from 'lucide-react';

const ERROR_LIMIT = 100;

function shortId(id) {
    return id ? id.slice(0, 8) : '—';
}

function prettifyJson(raw) {
    if (!raw) return '';
    try {
        return JSON.stringify(JSON.parse(raw), null, 2);
    } catch {
        return raw;
    }
}

/**
 * Renders staged rows for one stream. Rows share a common shape across all
 * 4 streams (id, status, retryCount, submittedAt, submittedByEmail,
 * lastAttemptAt, validationErrors, payloadJson), so one table serves them all.
 *
 * Clicking the chevron on any row expands the payload + full error text.
 */
export default function StagedRowsTable({
                                            rows,
                                            loading,
                                            error,
                                            pageOffset = 0,
                                            emptyDescription = 'No staged rows yet. Upload a file to start.',
                                        }) {
    const [expandedId, setExpandedId] = useState(null);

    return (
        <div className="rounded-md border bg-white shadow-sm overflow-x-auto">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead className="w-12">#</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Retries</TableHead>
                        <TableHead>Submitted</TableHead>
                        <TableHead className="hidden md:table-cell">By</TableHead>
                        <TableHead>Error</TableHead>
                        <TableHead className="w-12" />
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {loading ? (
                        <TableRow>
                            <TableCell colSpan={7} className="text-center py-8">Loading…</TableCell>
                        </TableRow>
                    ) : error ? (
                        <TableRow>
                            <TableCell colSpan={7} className="text-center py-8 text-red-500">
                                {error}
                            </TableCell>
                        </TableRow>
                    ) : !rows || rows.length === 0 ? (
                        <TableRow>
                            <TableCell colSpan={7} className="p-0">
                                <EmptyState
                                    icon={FileText}
                                    title="No staged rows"
                                    description={emptyDescription}
                                />
                            </TableCell>
                        </TableRow>
                    ) : (
                        rows.map((r, i) => {
                            const isExpanded = expandedId === r.id;
                            const hasError = !!r.validationErrors;
                            const errorPreview = hasError
                                ? (r.validationErrors.length > ERROR_LIMIT
                                    ? r.validationErrors.slice(0, ERROR_LIMIT) + '…'
                                    : r.validationErrors)
                                : '—';

                            return (
                                <>
                                    <TableRow key={r.id}>
                                        <TableCell className="text-muted-foreground text-sm">
                                            {pageOffset + i + 1}
                                        </TableCell>
                                        <TableCell>
                                            <StagingStatusBadge status={r.status} />
                                        </TableCell>
                                        <TableCell className="text-right text-sm">
                                            {r.retryCount ?? 0}
                                        </TableCell>
                                        <TableCell className="text-sm whitespace-nowrap">
                                            {r.submittedAt ? formatDateTime(r.submittedAt) : '—'}
                                        </TableCell>
                                        <TableCell className="hidden md:table-cell text-xs text-muted-foreground">
                                            {r.submittedByEmail || shortId(r.submittedByUserId)}
                                        </TableCell>
                                        <TableCell
                                            className={`text-sm max-w-[300px] ${
                                                hasError ? 'text-red-700' : 'text-muted-foreground'
                                            }`}
                                        >
                                            {hasError ? (
                                                <span className="inline-flex items-start gap-1">
                                                    <AlertCircle className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                                                    <span className="truncate">{errorPreview}</span>
                                                </span>
                                            ) : '—'}
                                        </TableCell>
                                        <TableCell>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => setExpandedId(
                                                    isExpanded ? null : r.id
                                                )}
                                                title={isExpanded ? 'Collapse' : 'Show payload'}
                                            >
                                                {isExpanded
                                                    ? <ChevronDown className="h-4 w-4" />
                                                    : <ChevronRight className="h-4 w-4" />}
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                    {isExpanded && (
                                        <TableRow key={`${r.id}-expanded`} className="bg-muted/30">
                                            <TableCell colSpan={7} className="p-4">
                                                <div className="space-y-3 text-xs">
                                                    {hasError && (
                                                        <div>
                                                            <p className="font-semibold text-red-800 mb-1">
                                                                Validation errors
                                                            </p>
                                                            <pre className="whitespace-pre-wrap bg-red-50 border border-red-200 p-2 rounded text-red-900">
                                                                {r.validationErrors}
                                                            </pre>
                                                        </div>
                                                    )}
                                                    <div>
                                                        <p className="font-semibold text-slate-700 mb-1">
                                                            Payload
                                                        </p>
                                                        <pre className="whitespace-pre-wrap bg-white border p-2 rounded text-slate-800 overflow-x-auto">
                                                            {prettifyJson(r.payloadJson)}
                                                        </pre>
                                                    </div>
                                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-slate-600 pt-2 border-t">
                                                        <div>
                                                            <span className="font-semibold">Row ID:</span>{' '}
                                                            <span className="font-mono">{shortId(r.id)}</span>
                                                        </div>
                                                        {r.lastAttemptAt && (
                                                            <div>
                                                                <span className="font-semibold">Last attempt:</span>{' '}
                                                                {formatDateTime(r.lastAttemptAt)}
                                                            </div>
                                                        )}
                                                        {r.processedAt && (
                                                            <div>
                                                                <span className="font-semibold">Processed:</span>{' '}
                                                                {formatDateTime(r.processedAt)}
                                                            </div>
                                                        )}
                                                        {r.nextRetryAt && (
                                                            <div>
                                                                <span className="font-semibold">Next retry:</span>{' '}
                                                                {formatDateTime(r.nextRetryAt)}
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </>
                            );
                        })
                    )}
                </TableBody>
            </Table>
        </div>
    );
}