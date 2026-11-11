import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useFeatureFlags } from '@/context/FeatureFlagContext';
import { useStagedRows, useStagingStats } from '@/hooks/useFeedBulk';
import {
    Upload, Package, FlaskConical, Factory, Utensils, Info,
} from 'lucide-react';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';

import FeatureNotAvailable from '@/components/shared/FeatureNotAvailable';
import PaginationControls from '@/components/shared/PaginationControls';
import StagingStatsBar from '@/components/feeding/StagingStatsBar';
import StagedRowsTable from '@/components/feeding/StagedRowsTable';
import ExcelUploadDropzone from '@/components/feeding/ExcelUploadDropzone';

const PAGE_SIZE = 20;

/* ---------------- Excel templates per stream ---------------- */

const TEMPLATES = {
    ingredients: {
        headers: [
            'name', 'unit', 'quantity', 'cost_per_unit',
            'currency', 'supplier', 'density_kg_per_l',
        ],
        sample: [
            ['Maize',    'KG', 500, 500,  'XAF', 'Local supplier', ''],
            ['Palm Oil', 'L',  50,  1500, 'XAF', 'Local supplier', 0.90],
        ],
        filename: 'feed_ingredients_template.xlsx',
        sheetName: 'Ingredients',
    },
    formulations: {
        headers: [
            'name', 'target_species', 'mode', 'target_quantity_kg',
            'ingredient_name', 'quantity_kg', 'target_cp_value',
        ],
        sample: [
            ['Tilapia Starter', 'TILAPIA', 'CUSTOM', 100, 'Maize',      70, ''],
            ['Tilapia Starter', 'TILAPIA', 'CUSTOM', 100, 'Soya beans', 30, ''],
        ],
        filename: 'feed_formulations_template.xlsx',
        sheetName: 'Formulations',
    },
    productions: {
        headers: ['formulation_name', 'produced_kg', 'production_date', 'notes'],
        sample: [
            ['Tilapia Starter', 100, '2026-11-10', 'Morning batch'],
            ['Tilapia Starter', 350, '2026-11-11', ''],
        ],
        filename: 'feed_productions_template.xlsx',
        sheetName: 'Productions',
    },
    feedings: {
        headers: ['consumer_type', 'consumer_name', 'quantity_kg', 'fed_at', 'notes'],
        sample: [
            ['FISHERY', 'Pond 1',  25, '2026-11-10', 'Morning ration'],
            ['POULTRY', 'House A', 15, '2026-11-10', ''],
        ],
        filename: 'feed_feedings_template.xlsx',
        sheetName: 'Feedings',
    },
};

const STREAM_META = [
    {
        stream: 'ingredients',
        label: 'Ingredients',
        icon: Package,
        description: 'Creates new ingredients and their initial stock. Row-level failure if the name already exists.',
        emptyDescription: 'Upload a file to create ingredients and seed their stock.',
    },
    {
        stream: 'formulations',
        label: 'Formulations',
        icon: FlaskConical,
        description: 'Groups rows by name to build CUSTOM formulations. ALGORITHM mode is not supported via bulk upload — create those from the Formulations page.',
        emptyDescription: 'Upload a file to compose CUSTOM formulations from your ingredient master.',
    },
    {
        stream: 'productions',
        label: 'Productions',
        icon: Factory,
        description: 'Runs production batches against existing formulations. Formulations are resolved by name.',
        emptyDescription: 'Upload a file to produce feed batches into the farm store.',
    },
    {
        stream: 'feedings',
        label: 'Feedings',
        icon: Utensils,
        description: 'Records feed deliveries. Consumers are resolved by display name — the name must match a live pond or poultry house.',
        emptyDescription: 'Upload a file to record feedings across ponds and poultry houses.',
    },
];

/* ---------------- Sub-component: one stream tab ---------------- */

function StreamTab({ stream, label, description, template, emptyDescription, canWrite }) {
    const [page, setPage] = useState(0);
    const [statusFilter, setStatusFilter] = useState('');

    const {
        data: rowsRes, loading: rowsLoading, error: rowsError, refetch: refetchRows,
    } = useStagedRows(stream, page, PAGE_SIZE, statusFilter || null);

    const {
        data: stats, loading: statsLoading, refetch: refetchStats,
    } = useStagingStats(stream);

    // Reset page when filter changes
    useEffect(() => {
        setPage(0);
    }, [statusFilter]);

    // Auto-poll while pending/retrying
    useEffect(() => {
        const pending = (stats?.PENDING ?? 0) + (stats?.RETRYING ?? 0);
        if (pending > 0) {
            const interval = setInterval(() => {
                refetchRows();
                refetchStats();
            }, 8000);
            return () => clearInterval(interval);
        }
        return undefined;
    }, [stats, refetchRows, refetchStats]);

    const rows        = rowsRes?.content || [];
    const hasNext     = rowsRes?.hasNext === true;
    const hasPrev     = rowsRes?.hasPrevious === true;
    const pageNumber  = (rowsRes?.page ?? page) + 1;
    const pageOffset  = page * PAGE_SIZE;

    const handleUploaded = () => {
        refetchRows();
        refetchStats();
        setPage(0);
    };

    const goNext = () => { if (hasNext) setPage((p) => p + 1); };
    const goPrev = () => { if (hasPrev) setPage((p) => Math.max(0, p - 1)); };

    return (
        <div className="space-y-5">
            {/* Guidance panel */}
            <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900 flex items-start gap-2">
                <Info className="h-4 w-4 mt-0.5 shrink-0" />
                <span>{description}</span>
            </div>

            {/* Upload */}
            <ExcelUploadDropzone
                stream={stream}
                onUploaded={handleUploaded}
                templateHeaders={template.headers}
                templateSample={template.sample}
                templateFilename={template.filename}
                templateSheetName={template.sheetName}
                disabled={!canWrite}
            />

            {/* Stats */}
            <StagingStatsBar stats={stats} loading={statsLoading} />

            {/* Filter */}
            <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-sm">
                    <span className="font-medium text-muted-foreground">Filter:</span>
                    <select
                        className="h-9 rounded-md border border-input bg-background px-3 py-1 text-sm"
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                    >
                        <option value="">All statuses</option>
                        <option value="PENDING">PENDING</option>
                        <option value="RETRYING">RETRYING</option>
                        <option value="MOVED">MOVED</option>
                        <option value="FAILED">FAILED</option>
                    </select>
                </div>
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => { refetchRows(); refetchStats(); }}
                >
                    Refresh
                </Button>
            </div>

            {/* Staged rows */}
            <StagedRowsTable
                rows={rows}
                loading={rowsLoading}
                error={rowsError}
                pageOffset={pageOffset}
                emptyDescription={emptyDescription}
            />

            <PaginationControls
                pageNumber={pageNumber}
                itemCount={rows.length}
                hasNext={hasNext}
                hasPrev={hasPrev}
                onNext={goNext}
                onPrev={goPrev}
                loading={rowsLoading}
                itemLabel="row"
            />
        </div>
    );
}

/* ---------------- Main page ---------------- */

export default function BulkFeedingUploads() {
    const { user } = useAuth();
    const { isEnabled } = useFeatureFlags();
    const canWrite = user?.role === 'MASTER' || user?.role === 'ADMIN';

    if (!isEnabled('feeding', 'bulk')) {
        return (
            <FeatureNotAvailable
                title="Bulk Uploads"
                message="Bulk Excel uploads are disabled on this server. Contact your farm administrator."
            />
        );
    }

    return (
        <div className="space-y-6 max-w-6xl mx-auto">
            <div>
                <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
                    <Upload className="h-6 w-6 text-primary-600" />
                    Bulk Uploads
                </h2>
                <p className="text-sm text-muted-foreground mt-1">
                    Upload Excel files for ingredients, formulations, productions, and feedings. Rows are
                    staged, validated, and moved into the live tables in the background.
                </p>
            </div>

            {!canWrite && (
                <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                    You have read access only. Ask a MASTER or ADMIN to upload files.
                </div>
            )}

            <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">
                <Tabs defaultValue="ingredients">
                    <div className="px-6 pt-4 border-b bg-muted/30">
                        <TabsList className="w-full justify-start bg-transparent p-0 h-auto gap-6">
                            {STREAM_META.map(({ stream, label, icon: Icon }) => (
                                <TabsTrigger
                                    key={stream}
                                    value={stream}
                                    className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary-600 data-[state=active]:bg-transparent px-2 pb-3 pt-2 text-sm font-medium"
                                >
                                    <Icon className="h-4 w-4 mr-2" />
                                    {label}
                                </TabsTrigger>
                            ))}
                        </TabsList>
                    </div>

                    {STREAM_META.map((meta) => (
                        <TabsContent
                            key={meta.stream}
                            value={meta.stream}
                            className="m-0 p-6"
                        >
                            <StreamTab
                                stream={meta.stream}
                                label={meta.label}
                                description={meta.description}
                                template={TEMPLATES[meta.stream]}
                                emptyDescription={meta.emptyDescription}
                                canWrite={canWrite}
                            />
                        </TabsContent>
                    ))}
                </Tabs>
            </div>
        </div>
    );
}