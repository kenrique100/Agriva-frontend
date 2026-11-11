import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext.jsx';
import { useFeatureFlags } from '@/context/FeatureFlagContext.jsx';
import { useFetch } from '@/hooks/useFetch.js';
import { formatCurrency, formatDate } from '@/utils/formatters.js';
import { Plus, FlaskConical, ChevronRight } from 'lucide-react';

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

    return (
        <div className="space-y-6 max-w-7xl mx-auto">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">Formulations</h2>
                    <p className="text-sm text-muted-foreground mt-1">
                        Recipes composed from your ingredient master — either ALGORITHM-driven or CUSTOM line-by-line.
                    </p>
                </div>
                {isMaster && (
                    <Button
                        onClick={() => setShowCreate(true)}
                        className="bg-primary-600 hover:bg-primary-700 w-full sm:w-auto"
                    >
                        <Plus className="w-4 h-4 mr-2" /> New Formulation
                    </Button>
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
                                                ? 'Create your first recipe to start producing feed.'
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