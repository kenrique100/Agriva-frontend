import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext.jsx';
import { useFeatureFlags } from '@/context/FeatureFlagContext.jsx';
import { useFetch } from '@/hooks/useFetch.js';
import { formatDate } from '@/utils/formatters.js';
import { Plus, Calculator, ChevronRight } from 'lucide-react';

import {
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table.jsx';
import { Badge } from '@/components/ui/badge.jsx';
import { Button } from '@/components/ui/button.jsx';

import FlashBanner from '@/components/shared/FlashBanner.jsx';
import EmptyState from '@/components/shared/EmptyState.jsx';
import PaginationControls from '@/components/shared/PaginationControls.jsx';
import FeatureNotAvailable from '@/components/shared/FeatureNotAvailable.jsx';

import CreateForecastDialog from '../../components/feeding/CreateForecastDialog.jsx';

const PAGE_SIZE = 20;

// Weight formatting — accepts numbers or numeric strings, tolerates nulls.
const fmtWeight = (v) => (v == null ? '—' : `${Number(v).toLocaleString()} kg`);
const fmtNumber = (v) => (v == null ? '—' : Number(v).toLocaleString());

export default function Forecasts() {
    const { user } = useAuth();
    const { isEnabled } = useFeatureFlags();
    const isMaster = user?.role === 'MASTER' || user?.role === 'ADMIN';

    const [page, setPage] = useState(0);

    const { data: response, loading, error, refetch } = useFetch(
        isEnabled('feeding', 'forecast')
            ? `/feeding/forecasts?page=${page}&size=${PAGE_SIZE}`
            : null
    );

    const forecasts = response?.content || [];
    const hasNext   = response?.hasNext === true;
    const hasPrev   = response?.hasPrevious === true;
    const pageNumber = (response?.page ?? page) + 1;

    const [showCreate, setShowCreate] = useState(false);
    const [flash, setFlash] = useState(null);

    useEffect(() => {
        if (!flash) return;
        const t = setTimeout(() => setFlash(null), 5000);
        return () => clearTimeout(t);
    }, [flash]);

    if (!isEnabled('feeding', 'forecast')) {
        return (
            <FeatureNotAvailable
                title="Feed Forecasts"
                message="Forecasting is disabled on this server. Contact your farm administrator."
            />
        );
    }

    const goNext = () => { if (hasNext) setPage((p) => p + 1); };
    const goPrev = () => { if (hasPrev) setPage((p) => Math.max(0, p - 1)); };

    return (
        <div className="space-y-6 max-w-7xl mx-auto">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">Feed Demand Forecasts</h2>
                    <p className="text-sm text-muted-foreground mt-1">
                        Projected feed requirements from a species, headcount, and weight-gain target.
                    </p>
                </div>
                {isMaster && (
                    <Button
                        onClick={() => setShowCreate(true)}
                        className="bg-primary-600 hover:bg-primary-700 w-full sm:w-auto"
                    >
                        <Plus className="w-4 h-4 mr-2" /> New Forecast
                    </Button>
                )}
            </div>

            <FlashBanner flash={flash} onClose={() => setFlash(null)} />

            <div className="rounded-md border bg-white shadow-sm overflow-x-auto">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Species</TableHead>
                            <TableHead className="text-right">Head #</TableHead>
                            <TableHead>Initial → Target</TableHead>
                            <TableHead className="text-right">Total Feed</TableHead>
                            <TableHead className="text-right">Days</TableHead>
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
                        ) : forecasts.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={8} className="p-0">
                                    <EmptyState
                                        icon={Calculator}
                                        title="No forecasts yet"
                                        description={
                                            isMaster
                                                ? 'Create your first forecast to project feed demand for a growing cycle.'
                                                : 'Ask your farm admin to run a forecast for this farm.'
                                        }
                                    />
                                </TableCell>
                            </TableRow>
                        ) : (
                            forecasts.map((f) => (
                                <TableRow key={f.id}>
                                    <TableCell className="font-medium">
                                        <Badge variant="outline" className="font-mono text-xs">
                                            {f.species}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        {fmtNumber(f.numberOfHead)}
                                    </TableCell>
                                    <TableCell className="text-sm">
                                        {fmtWeight(f.initialWeightKg)} → {fmtWeight(f.targetWeightKg)}
                                    </TableCell>
                                    <TableCell className="text-right font-semibold">
                                        {fmtWeight(f.totalFeedKg)}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        {fmtNumber(f.totalDays)}
                                    </TableCell>
                                    <TableCell className="hidden md:table-cell text-xs font-mono text-muted-foreground">
                                        {f.algorithmVersion || '—'}
                                    </TableCell>
                                    <TableCell className="hidden md:table-cell text-sm text-muted-foreground">
                                        {formatDate(f.createdAt)}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <Link to={`/feeding/forecasts/${f.id}`}>
                                            <Button variant="ghost" size="sm">
                                                View <ChevronRight className="h-4 w-4 ml-1" />
                                            </Button>
                                        </Link>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>

            <PaginationControls
                pageNumber={pageNumber}
                itemCount={forecasts.length}
                hasNext={hasNext}
                hasPrev={hasPrev}
                onNext={goNext}
                onPrev={goPrev}
                loading={loading}
                itemLabel="forecast"
            />

            {showCreate && (
                <CreateForecastDialog
                    open={showCreate}
                    onClose={() => setShowCreate(false)}
                    onSaved={(created) => {
                        setShowCreate(false);
                        setFlash({
                            type: 'success',
                            text: `Forecast created: ${created?.totalFeedKg ?? '—'} kg over ${created?.totalDays ?? '—'} days.`,
                        });
                        refetch();
                    }}
                />
            )}
        </div>
    );
}