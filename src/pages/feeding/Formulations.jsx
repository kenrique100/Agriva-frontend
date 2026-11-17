import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext.jsx';
import { useFeatureFlags } from '@/context/FeatureFlagContext.jsx';
import { useFetch } from '@/hooks/useFetch.js';
import { formatCurrency, formatDate } from '@/utils/formatters.js';
import api from '../../services/api';
import { Plus, FlaskConical, ChevronRight, Upload } from 'lucide-react';

import {
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table.jsx';
import { Badge } from '@/components/ui/badge.jsx';
import { Button } from '@/components/ui/button.jsx';

import FlashBanner from '@/components/shared/FlashBanner.jsx';
import EmptyState from '@/components/shared/EmptyState.jsx';
import PaginationControls from '@/components/shared/PaginationControls.jsx';
import FeatureNotAvailable from '@/components/shared/FeatureNotAvailable.jsx';
import FormulationModeBadge from '@/components/feeding/FormulationModeBadge.jsx';

import CreateFormulationDialog from './CreateFormulationDialog.jsx';

const PAGE_SIZE = 20;

const fmtKg = (v) => (v == null ? '—' : `${Number(v).toLocaleString(undefined, { maximumFractionDigits: 4 })} kg`);
const fmtPct = (v) => (v == null ? '—' : `${Number(v).toFixed(2)}%`);

const extractErrorMessage = (err, fallback) => {
    const data = err?.response?.data;
    if (!data) return err?.message || fallback;
    if (typeof data === 'string') return data;
    if (typeof data.message === 'string' && data.message.trim()) return data.message;
    if (Array.isArray(data.errors) && data.errors.length) return data.errors.join(', ');
    if (typeof data === 'object' && !Array.isArray(data)) {
        const parts = Object.entries(data)
            .filter(([k, v]) => typeof v === 'string' && !['path', 'status', 'timestamp'].includes(k))
            .map(([k, v]) => `${k}: ${v}`);
        if (parts.length) return parts.join(', ');
    }
    return fallback;
};

export default function Formulations() {
    const { user } = useAuth();
    const { isEnabled } = useFeatureFlags();
    const isMaster = user?.role === 'MASTER' || user?.role === 'ADMIN';
    const currency = user?.preferredCurrency || 'XAF';

    const [page, setPage] = useState(0);

    const { data: response, loading, error, refetch } = useFetch(
        isEnabled('feeding', 'formulation')
            ? `/feeding/formulations?page=${page}&size=${PAGE_SIZE}`
            : null
    );

    const formulations = response?.content || [];
    const hasNext      = response?.hasNext === true;
    const hasPrev      = response?.hasPrevious === true;
    const pageNumber   = (response?.page ?? page) + 1;

    const [showCreate, setShowCreate] = useState(false);
    const [flash, setFlash] = useState(null);
    const [isUploading, setIsUploading] = useState(false);

    const bulkInputRef = useRef(null);

    useEffect(() => {
        if (!flash) return;
        const t = setTimeout(() => setFlash(null), 5000);
        return () => clearTimeout(t);
    }, [flash]);

    if (!isEnabled('feeding', 'formulation')) {
        return (
            <FeatureNotAvailable
                title="Formulations"
                message="Recipe composition is disabled on this server. Contact your farm administrator."
            />
        );
    }

    const goNext = () => { if (hasNext) setPage((p) => p + 1); };
    const goPrev = () => { if (hasPrev) setPage((p) => Math.max(0, p - 1)); };

    const handleBulkUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setIsUploading(true);
        const body = new FormData();
        body.append('file', file);
        try {
            const res = await api.post('/feeding/bulk/formulations', body);
            const { totalRows, queued, failed } = res.data || {};
            setFlash({
                type: 'success',
                text: totalRows != null
                    ? `Uploaded: ${totalRows} rows. Queued: ${queued ?? 0}, Failed: ${failed ?? 0}.`
                    : 'Upload submitted. It will appear shortly.',
            });
            setPage(0);
            // Staged rows are processed in the background — poll briefly.
            setTimeout(() => refetch(), 3000);
            setTimeout(() => refetch(), 8000);
            setTimeout(() => refetch(), 15000);
        } catch (err) {
            setFlash({
                type: 'error',
                text: extractErrorMessage(err, 'Bulk upload failed.'),
            });
        } finally {
            setIsUploading(false);
            if (bulkInputRef.current) bulkInputRef.current.value = '';
        }
    };

    return (
        <div className="space-y-6 max-w-7xl mx-auto">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">Formulations</h2>
                    <p className="text-sm text-muted-foreground mt-1">
                        Recipes composed from your ingredient master / Either ALGORITHM-driven or CUSTOM line-by-line.
                    </p>
                </div>
                {isMaster && (
                    <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                        <input
                            type="file"
                            accept=".xlsx, .xls, .csv"
                            className="hidden"
                            ref={bulkInputRef}
                            onChange={handleBulkUpload}
                        />
                        <Button
                            variant="outline"
                            onClick={() => bulkInputRef.current?.click()}
                            disabled={isUploading}
                            className="w-full sm:w-auto"
                        >
                            <Upload className="w-4 h-4 mr-2" />
                            {isUploading ? 'Uploading...' : 'Upload Excel'}
                        </Button>
                        <Button
                            onClick={() => setShowCreate(true)}
                            className="bg-primary-600 hover:bg-primary-700 w-full sm:w-auto"
                        >
                            <Plus className="w-4 h-4 mr-2" /> New Formulation
                        </Button>
                    </div>
                )}
            </div>

            <FlashBanner flash={flash} onClose={() => setFlash(null)} />

            <div className="rounded-md border bg-white shadow-sm overflow-x-auto">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Name</TableHead>
                            <TableHead>Species</TableHead>
                            <TableHead>Mode</TableHead>
                            <TableHead className="text-right">Total kg</TableHead>
                            <TableHead className="text-right">Total cost</TableHead>
                            <TableHead className="hidden md:table-cell">Algorithm</TableHead>
                            <TableHead className="hidden md:table-cell">Created</TableHead>
                            <TableHead className="text-right w-[80px]">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            <TableRow>
                                <TableCell colSpan={8} className="text-center py-8">Loading…</TableCell>
                            </TableRow>
                        ) : error ? (
                            <TableRow>
                                <TableCell colSpan={8} className="text-center py-8 text-red-500">
                                    {error}
                                </TableCell>
                            </TableRow>
                        ) : formulations.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={8} className="p-0">
                                    <EmptyState
                                        icon={FlaskConical}
                                        title="No formulations yet"
                                        description={
                                            isMaster
                                                ? 'Create your first recipe or upload an Excel file to start producing feed.'
                                                : 'Ask your farm admin to compose a formulation for this farm.'
                                        }
                                    />
                                </TableCell>
                            </TableRow>
                        ) : (
                            formulations.map((f) => {
                                const cp = f.nutrientSummary?.crudeProteinPct;
                                return (
                                    <TableRow key={f.id}>
                                        <TableCell className="font-medium">
                                            {f.name}
                                            {cp != null && (
                                                <Badge
                                                    variant="outline"
                                                    className="ml-2 text-[10px] font-mono border-emerald-200 text-emerald-700 bg-emerald-50"
                                                >
                                                    CP {fmtPct(cp)}
                                                </Badge>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant="outline" className="font-mono text-xs">
                                                {f.targetSpecies}
                                            </Badge>
                                        </TableCell>
                                        <TableCell>
                                            <FormulationModeBadge mode={f.mode} />
                                        </TableCell>
                                        <TableCell className="text-right font-medium">
                                            {fmtKg(f.totalKg)}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            {f.totalCost != null
                                                ? formatCurrency(f.totalCost, currency)
                                                : <span className="text-muted-foreground">—</span>}
                                        </TableCell>
                                        <TableCell className="hidden md:table-cell text-xs font-mono text-muted-foreground">
                                            {f.algorithmVersion || '—'}
                                        </TableCell>
                                        <TableCell className="hidden md:table-cell text-sm text-muted-foreground">
                                            {formatDate(f.createdAt)}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <Link to={`/feeding/formulations/${f.id}`}>
                                                <Button variant="ghost" size="sm">
                                                    View <ChevronRight className="h-4 w-4 ml-1" />
                                                </Button>
                                            </Link>
                                        </TableCell>
                                    </TableRow>
                                );
                            })
                        )}
                    </TableBody>
                </Table>
            </div>

            <PaginationControls
                pageNumber={pageNumber}
                itemCount={formulations.length}
                hasNext={hasNext}
                hasPrev={hasPrev}
                onNext={goNext}
                onPrev={goPrev}
                loading={loading}
                itemLabel="formulation"
            />

            {showCreate && (
                <CreateFormulationDialog
                    open={showCreate}
                    onClose={() => setShowCreate(false)}
                    onSaved={(created) => {
                        setShowCreate(false);
                        setFlash({
                            type: 'success',
                            text: `Formulation "${created?.name || ''}" created (${created?.totalKg ?? '—'} kg).`,
                        });
                        refetch();
                    }}
                />
            )}
        </div>
    );
}