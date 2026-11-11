import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext.jsx';
import { useFormulation } from '@/hooks/useFormulations.js';
import api from '@/services/api.js';
import { extractErrorMessage, formatCurrency, formatDateTime } from '@/utils/formatters.js';
import {
    ArrowLeft, FlaskConical, AlertTriangle, Layers, Trash2, Sparkles,
} from 'lucide-react';

import {
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table.jsx';
import { Badge } from '@/components/ui/badge.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card.jsx';

import FormulationModeBadge from '@/components/feeding/FormulationModeBadge.jsx';

const fmtKg = (v) =>
    v == null ? '—' : `${Number(v).toLocaleString(undefined, { maximumFractionDigits: 4 })} kg`;
const fmtPct = (v) => (v == null ? '—' : `${Number(v).toFixed(2)}%`);
const fmtMoney = (v, currency) =>
    v == null ? '—' : formatCurrency(v, currency);

export default function FormulationDetails() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    const currency = user?.preferredCurrency || 'XAF';
    const isMaster = user?.role === 'MASTER' || user?.role === 'ADMIN';

    const { data: formulation, loading, error, refetch } = useFormulation(id);

    const [deleting, setDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState('');

    const handleDelete = async () => {
        if (!window.confirm(
            'Delete this formulation? It will be hidden from all lists. '
            + 'Existing production batches that reference it are not affected.'
        )) return;

        setDeleting(true);
        setDeleteError('');
        try {
            await api.delete(`/feeding/formulations/${id}`);
            navigate('/feeding/formulations', { replace: true });
        } catch (err) {
            setDeleteError(extractErrorMessage(err, 'Failed to delete formulation.'));
            setDeleting(false);
        }
    };

    if (loading) {
        return <div className="p-8 text-center text-muted-foreground">Loading formulation…</div>;
    }

    if (error || !formulation) {
        return (
            <div className="max-w-xl mx-auto mt-8 rounded-xl border border-red-200 bg-red-50 p-6">
                <div className="flex items-start gap-3">
                    <AlertTriangle className="h-6 w-6 mt-0.5 text-red-600 shrink-0" />
                    <div>
                        <h2 className="font-bold text-red-900">Formulation not found</h2>
                        <p className="text-sm text-red-800 mt-1">
                            {error || 'This formulation may have been deleted or belongs to another farm.'}
                        </p>
                        <Link to="/feeding/formulations" className="inline-block mt-4">
                            <Button variant="outline" size="sm">
                                <ArrowLeft className="h-4 w-4 mr-1" /> Back to Formulations
                            </Button>
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    const lines = formulation.lines || [];
    const nutrientEntries = Object.entries(formulation.nutrientSummary || {});

    return (
        <div className="space-y-6 max-w-6xl mx-auto">
            <div className="flex items-center justify-between">
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => navigate('/feeding/formulations')}
                    className="-ml-2"
                >
                    <ArrowLeft className="h-4 w-4 mr-1" /> Back to Formulations
                </Button>
                {isMaster && (
                    <Button
                        variant="outline"
                        size="sm"
                        className="text-red-600 border-red-200 hover:bg-red-50"
                        onClick={handleDelete}
                        disabled={deleting}
                    >
                        <Trash2 className="h-4 w-4 mr-1" />
                        {deleting ? 'Deleting…' : 'Delete'}
                    </Button>
                )}
            </div>

            {deleteError && (
                <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                    {deleteError}
                </div>
            )}

            {/* Header */}
            <div className="bg-white rounded-2xl border shadow-sm p-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-start gap-4">
                    <div>
                        <div className="flex flex-wrap items-center gap-2 mb-2">
                            <FlaskConical className="h-6 w-6 text-primary-600" />
                            <h1 className="text-2xl font-bold tracking-tight">{formulation.name}</h1>
                            <Badge variant="outline" className="font-mono text-xs">
                                {formulation.targetSpecies}
                            </Badge>
                            <FormulationModeBadge mode={formulation.mode} />
                        </div>
                        <p className="text-sm text-muted-foreground">
                            Created {formatDateTime(formulation.createdAt)} ·{' '}
                            Algorithm <span className="font-mono text-xs">{formulation.algorithmVersion}</span>
                        </p>
                    </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-6 border-t">
                    <div>
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            Total Weight
                        </p>
                        <p className="text-lg font-bold mt-1">{fmtKg(formulation.totalKg)}</p>
                    </div>
                    <div>
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            Total Cost
                        </p>
                        <p className="text-lg font-bold mt-1">
                            {fmtMoney(formulation.totalCost, currency)}
                        </p>
                    </div>
                    <div>
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            Target Quantity
                        </p>
                        <p className="text-lg font-bold mt-1">{fmtKg(formulation.targetQuantityKg)}</p>
                    </div>
                    <div>
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            Target CP
                        </p>
                        <p className="text-lg font-bold mt-1">
                            {formulation.targetCpValue != null
                                ? fmtPct(formulation.targetCpValue)
                                : <span className="text-muted-foreground">—</span>}
                        </p>
                    </div>
                </div>
            </div>

            {/* Nutrient summary (only shown when present) */}
            {nutrientEntries.length > 0 && (
                <Card className="border-0 shadow-sm">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base">
                            <Sparkles className="h-5 w-5 text-emerald-600" />
                            Nutrient Summary
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            {nutrientEntries.map(([key, value]) => (
                                <div key={key}>
                                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                        {key.replace(/([A-Z])/g, ' $1').trim()}
                                    </p>
                                    <p className="text-lg font-bold mt-1">{fmtPct(value)}</p>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>
            )}

            {/* Ingredient lines */}
            <Card className="border-0 shadow-sm">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                        <Layers className="h-5 w-5 text-muted-foreground" />
                        Ingredient Lines ({lines.length})
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-12">#</TableHead>
                                    <TableHead>Ingredient</TableHead>
                                    <TableHead className="text-right">Quantity *</TableHead>
                                    <TableHead className="text-right">Share</TableHead>
                                    <TableHead className="text-right hidden md:table-cell">Unit Cost</TableHead>
                                    <TableHead className="text-right">Line Cost</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {lines.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                                            No ingredient lines recorded.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    lines.map((l, i) => (
                                        <TableRow key={l.ingredientId ?? i}>
                                            <TableCell className="text-muted-foreground text-sm">
                                                {i + 1}
                                            </TableCell>
                                            <TableCell className="font-medium">
                                                {l.ingredientName}
                                            </TableCell>
                                            <TableCell className="text-right text-sm">
                                                {Number(l.quantityKg ?? 0).toLocaleString(undefined, {
                                                    maximumFractionDigits: 4,
                                                })}
                                            </TableCell>
                                            <TableCell className="text-right text-sm">
                                                {fmtPct(l.percentage)}
                                            </TableCell>
                                            <TableCell className="text-right text-sm hidden md:table-cell">
                                                {fmtMoney(l.unitCost, currency)}
                                            </TableCell>
                                            <TableCell className="text-right text-sm font-medium">
                                                {fmtMoney(l.lineCost, currency)}
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </div>
                    <p className="text-[11px] text-muted-foreground px-4 py-3 border-t">
                        * Quantities are expressed in each ingredient's stock unit (KG or L).
                    </p>
                </CardContent>
            </Card>
        </div>
    );
}