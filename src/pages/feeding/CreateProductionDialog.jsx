import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '@/services/api';
import { extractErrorMessage } from '@/utils/formatters';
import { useFetch } from '@/hooks/useFetch';
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Factory, AlertTriangle, AlertCircle, CheckCircle2, RefreshCw,
    PackageOpen, ExternalLink, X,
} from 'lucide-react';

const fmtKg = (v) =>
    v == null ? '—' : Number(v).toLocaleString(undefined, { maximumFractionDigits: 4 });

const today = () => new Date().toISOString().split('T')[0];

export default function CreateProductionDialog({
                                                   open,
                                                   onClose,
                                                   onSaved,
                                                   bagSizeKg = 50,
                                               }) {
    // --- Form state ---
    const [formulationId, setFormulationId] = useState('');
    const [producedKg, setProducedKg] = useState('');
    const [productionDate, setProductionDate] = useState(today());
    const [notes, setNotes] = useState('');

    const [error, setError] = useState(null);         // { message, details? }
    const [submitting, setSubmitting] = useState(false);

    // --- Data fetches (only when dialog open) ---
    const {
        data: formulationRes, loading: formulationsLoading, error: formulationsError,
        refetch: refetchFormulations,
    } = useFetch(open ? '/feeding/formulations?page=0&size=100' : null);

    const {
        data: ingredientRes, loading: ingredientsLoading,
        refetch: refetchIngredients,
    } = useFetch(open ? '/feeding/ingredients?page=0&size=100' : null);

    const formulations = formulationRes?.content || [];
    const ingredients  = ingredientRes?.content || [];

    // --- Selected formulation ---
    const selectedFormulation = useMemo(
        () => formulations.find((f) => f.id === formulationId) || null,
        [formulations, formulationId]
    );

    // --- Reset when dialog opens ---
    useEffect(() => {
        if (open) {
            setFormulationId('');
            setProducedKg('');
            setProductionDate(today());
            setNotes('');
            setError(null);
        }
    }, [open]);

    // --- Auto-default the producedKg when a formulation is chosen ---
    useEffect(() => {
        if (!selectedFormulation) return;
        // Only autofill if the field is currently blank or still equals the
        // previous formulation's totalKg — don't clobber a manual edit.
        if (producedKg === '' || producedKg === String(selectedFormulation.totalKg)) {
            setProducedKg(String(selectedFormulation.totalKg));
        }
    }, [selectedFormulation]); // eslint-disable-line react-hooks/exhaustive-deps

    // --- Compute preview data ---
    const ingredientById = useMemo(() => {
        const map = new Map();
        ingredients.forEach((i) => map.set(i.id, i));
        return map;
    }, [ingredients]);

    const preview = useMemo(() => {
        if (!selectedFormulation || !Number.isFinite(Number(producedKg))) {
            return null;
        }
        const totalKg = Number(selectedFormulation.totalKg);
        const produced = Number(producedKg);
        if (totalKg <= 0 || produced <= 0) return null;

        const scale = produced / totalKg;
        const lines = (selectedFormulation.lines || []).map((l) => {
            const ing = ingredientById.get(l.ingredientId);
            const required = Number(l.quantityKg) * scale;
            const available = Number(ing?.currentStock?.quantityOnHand ?? 0);
            const unit = ing?.unit || 'KG';
            const short = available < required;
            return {
                ingredientId: l.ingredientId,
                name: ing?.name || l.ingredientName || '(unknown)',
                required: Number(required.toFixed(4)),
                available,
                unit,
                short,
            };
        });
        const anyShort = lines.some((l) => l.short);
        return { scale, lines, anyShort };
    }, [selectedFormulation, producedKg, ingredientById]);

    // --- Bag math preview ---
    const bagPreview = useMemo(() => {
        const produced = Number(producedKg);
        if (!Number.isFinite(produced) || produced <= 0) return null;
        const size = Number(bagSizeKg) || 50;
        const bags = Math.floor(produced / size);
        const remainder = produced - bags * size;
        return { bags, size, remainder };
    }, [producedKg, bagSizeKg]);

    // --- Validate ---
    const validate = () => {
        if (!selectedFormulation) return 'Select a formulation.';
        const num = Number(producedKg);
        if (!Number.isFinite(num) || num <= 0)
            return 'Produced quantity must be greater than 0.';
        if (!productionDate) return 'Production date is required.';
        if (new Date(productionDate) > new Date())
            return 'Production date cannot be in the future.';
        return null;
    };

    // --- Submit ---
    const handleSubmit = async (e) => {
        e.preventDefault();
        if (submitting) return;
        setError(null);

        const v = validate();
        if (v) { setError({ message: v }); return; }

        const payload = {
            formulationId: selectedFormulation.id,
            producedKg: Number(producedKg),
            productionDate,
            notes: notes.trim() || null,
        };

        setSubmitting(true);
        try {
            const res = await api.post('/feeding/productions', payload);
            onSaved?.(res.data);
        } catch (err) {
            handleError(err);
        } finally {
            setSubmitting(false);
        }
    };

    const handleError = (err) => {
        const status = err.response?.status;
        const data = err.response?.data;

        if (status === 422 && data?.errors) {
            const e = data.errors;
            const details = e.ingredient
                ? {
                    title: 'Insufficient ingredient stock',
                    ingredient: e.ingredient,
                    required: e.required,
                    available: e.available,
                    unit: e.unit,
                }
                : {
                    title: 'Request rejected',
                    required: e.requested,
                    available: e.available,
                    unit: e.unit,
                };
            setError({ message: data.message || 'Insufficient stock.', details });
            return;
        }

        setError({ message: extractErrorMessage(err, 'Failed to create production batch.') });
    };

    const noFormulations = !formulationsLoading && !formulationsError && formulations.length === 0;

    return (
        <Dialog open={open} onOpenChange={(o) => !submitting && !o && onClose()}>
            <DialogContent className="sm:max-w-[640px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Factory className="h-5 w-5 text-primary-600" />
                        New Production Batch
                    </DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                    {error && <ErrorPanel error={error} />}

                    {/* --- Formulation picker --- */}
                    <div className="space-y-2">
                        <label className="text-sm font-medium">Formulation</label>

                        {formulationsLoading ? (
                            <p className="text-xs text-muted-foreground">Loading formulations…</p>
                        ) : formulationsError ? (
                            <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800 flex items-center justify-between">
                                <span>Could not load formulations.</span>
                                <Button type="button" size="sm" variant="outline" onClick={refetchFormulations}>
                                    <RefreshCw className="h-3 w-3 mr-1" /> Retry
                                </Button>
                            </div>
                        ) : noFormulations ? (
                            <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                                <p className="flex items-start gap-2">
                                    <PackageOpen className="h-4 w-4 mt-0.5 shrink-0" />
                                    <span>
                                        No formulations yet. A production batch needs a formulation to
                                        scale from.{' '}
                                        <Link
                                            to="/feeding/formulations"
                                            onClick={onClose}
                                            className="font-semibold text-primary-700 hover:underline inline-flex items-center gap-1"
                                        >
                                            Create a formulation first <ExternalLink className="h-3 w-3" />
                                        </Link>
                                    </span>
                                </p>
                            </div>
                        ) : (
                            <>
                                <select
                                    required
                                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                    value={formulationId}
                                    onChange={(e) => setFormulationId(e.target.value)}
                                >
                                    <option value="">— Select formulation —</option>
                                    {formulations.map((f) => (
                                        <option key={f.id} value={f.id}>
                                            {f.name} · {f.targetSpecies} · {f.mode} · total {fmtKg(f.totalKg)} kg
                                        </option>
                                    ))}
                                </select>
                                {selectedFormulation && (
                                    <p className="text-[11px] text-muted-foreground">
                                        Recipe total: <strong>{fmtKg(selectedFormulation.totalKg)} kg</strong>
                                        {selectedFormulation.totalCost != null && (
                                            <> · cost at recipe scale: <strong>{fmtKg(selectedFormulation.totalCost)}</strong> {selectedFormulation.nutrientSummary?.currency || ''}</>
                                        )}
                                    </p>
                                )}
                            </>
                        )}
                    </div>

                    {/* --- Quantity + date --- */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Produced Quantity (kg)</label>
                            <Input
                                type="number"
                                step="any"
                                min="0.0001"
                                required
                                placeholder={selectedFormulation ? `Default: ${fmtKg(selectedFormulation.totalKg)}` : 'e.g. 350'}
                                value={producedKg}
                                onChange={(e) => setProducedKg(e.target.value)}
                                disabled={!selectedFormulation}
                            />
                            {preview && Math.abs(preview.scale - 1) > 0.001 && (
                                <p className="text-[11px] text-amber-700 font-medium">
                                    Scale factor: ×{preview.scale.toFixed(4)} — ingredient amounts
                                    will be multiplied by this.
                                </p>
                            )}
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Production Date</label>
                            <Input
                                type="date"
                                required
                                max={today()}
                                value={productionDate}
                                onChange={(e) => setProductionDate(e.target.value)}
                            />
                        </div>
                    </div>

                    {/* --- Notes --- */}
                    <div className="space-y-2">
                        <label className="text-sm font-medium">
                            Notes <span className="text-muted-foreground font-normal">optional</span>
                        </label>
                        <textarea
                            rows={2}
                            maxLength={500}
                            className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm resize-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1"
                            placeholder="e.g. Mixed manually, second run of the day"
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                        />
                    </div>

                    {bagPreview && (
                        <div className="rounded-md border bg-muted/40 p-3 text-sm">
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Physical output:</span>
                                <span className="font-semibold">
                                    {bagPreview.bags} bag{bagPreview.bags === 1 ? '' : 's'} × {bagPreview.size} kg
                                    {bagPreview.remainder > 0 && (
                                        <> + {fmtKg(bagPreview.remainder)} kg bulk</>
                                    )}
                                </span>
                            </div>
                        </div>
                    )}

                    {/* --- Ingredient availability preview --- */}
                    {preview && preview.lines.length > 0 && (
                        <div
                            className={`rounded-md border p-3 ${
                                preview.anyShort
                                    ? 'border-red-200 bg-red-50'
                                    : 'border-emerald-200 bg-emerald-50'
                            }`}
                        >
                            <p className="flex items-center gap-2 text-sm font-semibold mb-2">
                                {preview.anyShort ? (
                                    <>
                                        <AlertCircle className="h-4 w-4 text-red-600" />
                                        <span className="text-red-900">Some ingredients are short</span>
                                    </>
                                ) : (
                                    <>
                                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                                        <span className="text-emerald-900">All ingredients available</span>
                                    </>
                                )}
                            </p>
                            <div className="space-y-1 text-xs">
                                {preview.lines.map((l) => (
                                    <div
                                        key={l.ingredientId}
                                        className={`flex justify-between gap-2 ${
                                            l.short ? 'text-red-800 font-medium' : 'text-emerald-800'
                                        }`}
                                    >
                                        <span className="truncate">
                                            {l.short ? <AlertTriangle className="inline h-3 w-3 mr-1" /> : null}
                                            {l.name}
                                        </span>
                                        <span className="shrink-0 font-mono">
                                            need {l.required.toLocaleString()} {l.unit} · have {l.available.toLocaleString()} {l.unit}
                                        </span>
                                    </div>
                                ))}
                            </div>
                            <p className="text-[10px] text-muted-foreground mt-2">
                                Preview is advisory. The server performs the authoritative check under
                                a pessimistic lock — quantities can change in real time.
                            </p>
                        </div>
                    )}

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            disabled={
                                submitting ||
                                noFormulations ||
                                (preview && preview.anyShort && false) // allow attempt; server re-validates
                            }
                        >
                            {submitting ? 'Producing…' : 'Produce Batch'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

function ErrorPanel({ error }) {
    return (
        <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">
            <p className="font-medium">{error.message}</p>
            {error.details && (
                <div className="mt-2 text-xs space-y-0.5 border-t border-red-200 pt-2">
                    {error.details.ingredient && (
                        <div><span className="text-red-700">Ingredient:</span> {error.details.ingredient}</div>
                    )}
                    {error.details.required != null && (
                        <div><span className="text-red-700">Required:</span> {error.details.required} {error.details.unit}</div>
                    )}
                    {error.details.available != null && (
                        <div><span className="text-red-700">Available:</span> {error.details.available} {error.details.unit}</div>
                    )}
                </div>
            )}
        </div>
    );
}