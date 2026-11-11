import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '@/services/api.js';
import { extractErrorMessage } from '@/utils/formatters.js';
import { useFetch } from '@/hooks/useFetch.js';
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Input } from '@/components/ui/input.jsx';
import {
    FlaskConical, ListChecks, Calculator, Plus, X, AlertTriangle,
    ExternalLink, RefreshCw,
} from 'lucide-react';

const COMMON_SPECIES = [
    { value: 'TILAPIA', label: 'Tilapia (TILAPIA)' },
    { value: 'CATFISH', label: 'Catfish (CATFISH)' },
    { value: 'BROILER', label: 'Broiler (BROILER)' },
    { value: 'LAYER',   label: 'Layer (LAYER)' },
    { value: 'OTHER',   label: 'Other — enter manually' },
];

const TEMPLATE_INGREDIENTS = [
    'Soya beans', 'Groundnuts', 'Blood Meal', 'Fish Meal', 'Maize',
    'Cassava', 'Diphosphate Calcium', 'Bone Meal', 'Marine Shell Flour',
    'Salt', 'Vitamin C', 'Premix', 'Palm Oil', 'Anti-toxin', 'Wheat Bran',
];

const initialForm = {
    name: '',
    speciesPick: 'TILAPIA',
    customSpecies: '',
    mode: 'CUSTOM',
    targetQuantityKg: '',
    targetCpValue: '',
};

// Tiny UUID-ish key for stable React list keys
let lineKey = 0;
const nextKey = () => ++lineKey;

export default function CreateFormulationDialog({ open, onClose, onSaved }) {
    const [form, setForm] = useState(initialForm);
    const [lines, setLines] = useState([]);
    const [error, setError] = useState(null);          // { message, details? }
    const [unwired, setUnwired] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [showTemplateHint, setShowTemplateHint] = useState(false);

    // Fetch ingredient master (100 max — the backend caps `size` at 100).
    const { data: ingRes, loading: ingLoading, error: ingError, refetch: refetchIng } =
        useFetch(open ? '/feeding/ingredients?page=0&size=100' : null);

    const ingredients = ingRes?.content || [];
    const hasMoreIngredients = (ingRes?.totalElements ?? 0) > ingredients.length;
    const noIngredients = !ingLoading && !ingError && ingredients.length === 0;

    // Reset state when dialog opens/closes
    useEffect(() => {
        if (open) {
            setForm(initialForm);
            setLines([{ key: nextKey(), ingredientId: '', quantityKg: '' }]);
            setError(null);
            setUnwired(false);
            setShowTemplateHint(false);
        }
    }, [open]);

    const effectiveSpecies = useMemo(() => {
        if (form.speciesPick === 'OTHER') return form.customSpecies.trim();
        return form.speciesPick;
    }, [form.speciesPick, form.customSpecies]);

    const isAlgorithm = form.mode === 'ALGORITHM';
    const isCustom    = form.mode === 'CUSTOM';

    const usedIngredientIds = new Set(
        lines.map((l) => l.ingredientId).filter(Boolean)
    );

    const addLine = () => {
        setLines((prev) => [...prev, { key: nextKey(), ingredientId: '', quantityKg: '' }]);
    };

    const removeLine = (key) => {
        setLines((prev) => {
            const next = prev.filter((l) => l.key !== key);
            return next.length === 0
                ? [{ key: nextKey(), ingredientId: '', quantityKg: '' }]
                : next;
        });
    };

    const updateLine = (key, patch) => {
        setLines((prev) => prev.map((l) => (l.key === key ? { ...l, ...patch } : l)));
    };

    const validate = () => {
        if (!form.name.trim()) return 'Formulation name is required.';
        if (!effectiveSpecies) return 'Species is required.';

        if (isCustom) {
            const nonEmpty = lines.filter(
                (l) => l.ingredientId && l.quantityKg !== ''
            );
            if (nonEmpty.length === 0) {
                return 'Add at least one ingredient line for CUSTOM mode.';
            }
            for (const l of lines) {
                if (!l.ingredientId && l.quantityKg !== '') {
                    return 'Each line with a quantity must also have an ingredient selected.';
                }
                if (l.ingredientId && l.quantityKg === '') {
                    return 'Each selected ingredient must have a quantity.';
                }
                if (l.ingredientId && Number(l.quantityKg) <= 0) {
                    return 'Every line quantity must be greater than 0.';
                }
            }
            const ids = nonEmpty.map((l) => l.ingredientId);
            if (new Set(ids).size !== ids.length) {
                return 'The same ingredient cannot appear twice.';
            }
        } else {
            const qty = Number(form.targetQuantityKg);
            if (!Number.isFinite(qty) || qty <= 0) {
                return 'Target quantity (kg) is required for ALGORITHM mode.';
            }
            if (form.targetCpValue !== '') {
                const cp = Number(form.targetCpValue);
                if (!Number.isFinite(cp) || cp <= 0 || cp > 100) {
                    return 'Target CP must be between 0.01 and 100.';
                }
            }
        }
        return null;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (submitting || unwired) return;
        setError(null);

        const validationError = validate();
        if (validationError) {
            setError({ message: validationError });
            return;
        }

        const payload = {
            name: form.name.trim(),
            targetSpecies: effectiveSpecies,
            mode: form.mode,
            targetQuantityKg: isAlgorithm ? Number(form.targetQuantityKg) : null,
            targetCpValue: form.targetCpValue === ''
                ? null : Number(form.targetCpValue),
            formulaTemplateId: null,
            lines: isCustom
                ? lines
                    .filter((l) => l.ingredientId && l.quantityKg !== '')
                    .map((l) => ({
                        ingredientId: l.ingredientId,
                        quantityKg: Number(l.quantityKg),
                    }))
                : null,
        };

        setSubmitting(true);
        try {
            const res = await api.post('/feeding/formulations', payload);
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

        if (status === 501) {
            setUnwired(true);
            setError(null);
            return;
        }

        if (status === 422 && data?.errors) {
            // InsufficientIngredientQuantityException / InsufficientFeedStoreException
            // Structure: { ingredient, required, available, unit } OR
            //            { requested, available, unit }
            const e = data.errors;
            const detail = e.ingredient
                ? {
                    title: 'Insufficient ingredient',
                    ingredient: e.ingredient,
                    required: e.required,
                    available: e.available,
                    unit: e.unit,
                }
                : {
                    title: 'Insufficient stock',
                    required: e.requested,
                    available: e.available,
                    unit: e.unit,
                };
            setError({ message: data.message || 'Request rejected.', details: detail });
            return;
        }

        setError({ message: extractErrorMessage(err, 'Failed to create formulation.') });
    };

    const retryAfterUnwired = () => {
        setUnwired(false);
        setError(null);
    };

    return (
        <Dialog open={open} onOpenChange={(o) => !submitting && !o && onClose()}>
            <DialogContent className="sm:max-w-[640px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <FlaskConical className="h-5 w-5 text-primary-600" />
                        New Formulation
                    </DialogTitle>
                </DialogHeader>

                {unwired ? (
                    <UnwiredPanel onClose={onClose} onRetry={retryAfterUnwired} />
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                        {error && <ErrorPanel error={error} />}

                        {/* ---- Basic fields ---- */}
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Formulation Name</label>
                            <Input
                                type="text"
                                required
                                maxLength={100}
                                placeholder="e.g. Tilapia Grower — 100 kg"
                                value={form.name}
                                onChange={(e) => setForm({ ...form, name: e.target.value })}
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium">Target Species</label>
                            <select
                                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                value={form.speciesPick}
                                onChange={(e) => setForm({ ...form, speciesPick: e.target.value })}
                            >
                                {COMMON_SPECIES.map((s) => (
                                    <option key={s.value} value={s.value}>{s.label}</option>
                                ))}
                            </select>
                            {form.speciesPick === 'OTHER' && (
                                <Input
                                    className="mt-2"
                                    type="text"
                                    maxLength={50}
                                    required
                                    placeholder="e.g. KOI, TURKEY, DUCK"
                                    value={form.customSpecies}
                                    onChange={(e) => setForm({ ...form, customSpecies: e.target.value })}
                                />
                            )}
                        </div>

                        {/* ---- Mode picker ---- */}
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Composition Mode</label>
                            <div className="grid grid-cols-2 gap-2">
                                <ModeCard
                                    active={isCustom}
                                    onClick={() => setForm({ ...form, mode: 'CUSTOM' })}
                                    icon={ListChecks}
                                    title="CUSTOM"
                                    description="Pick each ingredient and quantity yourself."
                                />
                                <ModeCard
                                    active={isAlgorithm}
                                    onClick={() => setForm({ ...form, mode: 'ALGORITHM' })}
                                    icon={Calculator}
                                    title="ALGORITHM"
                                    description="Calculator builds the recipe from a target quantity."
                                />
                            </div>
                        </div>

                        {/* ---- ALGORITHM mode UI ---- */}
                        {isAlgorithm && (
                            <div className="space-y-4 rounded-lg border bg-slate-50 p-4">
                                <div className="space-y-2">
                                    <label className="text-sm font-medium">Target Quantity (kg)</label>
                                    <Input
                                        type="number"
                                        step="any"
                                        min="0.0001"
                                        required
                                        placeholder="e.g. 100"
                                        value={form.targetQuantityKg}
                                        onChange={(e) => setForm({ ...form, targetQuantityKg: e.target.value })}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-medium">
                                        Target CP (%) <span className="text-muted-foreground font-normal">optional</span>
                                    </label>
                                    <Input
                                        type="number"
                                        step="any"
                                        min="0.01"
                                        max="100"
                                        placeholder="e.g. 32.00"
                                        value={form.targetCpValue}
                                        onChange={(e) => setForm({ ...form, targetCpValue: e.target.value })}
                                    />
                                </div>

                                <button
                                    type="button"
                                    onClick={() => setShowTemplateHint((v) => !v)}
                                    className="text-xs text-primary-700 hover:underline font-medium"
                                >
                                    {showTemplateHint ? 'Hide' : 'Show'} required ingredient names
                                </button>
                                {showTemplateHint && (
                                    <div className="mt-2 rounded-md bg-white border p-3">
                                        <p className="text-xs text-muted-foreground mb-2 leading-relaxed">
                                            ALGORITHM mode reads the seeded <code className="bg-slate-100 px-1 rounded">AGRIVA_DEFAULT_TILAPIA_GROWER</code> template.
                                            Every one of these ingredients must exist in your ingredient master with <strong>matching names</strong>
                                            and <strong>sufficient stock</strong>:
                                        </p>
                                        <ul className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs font-mono text-slate-700">
                                            {TEMPLATE_INGREDIENTS.map((n) => (
                                                <li key={n} className="truncate">• {n}</li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* ---- CUSTOM mode UI ---- */}
                        {isCustom && (
                            <div className="space-y-3">
                                <div className="flex items-center justify-between">
                                    <label className="text-sm font-medium">Ingredient Lines</label>
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        onClick={addLine}
                                        disabled={ingLoading || noIngredients}
                                    >
                                        <Plus className="h-4 w-4 mr-1" /> Add Line
                                    </Button>
                                </div>

                                {ingLoading && (
                                    <p className="text-xs text-muted-foreground">Loading ingredients…</p>
                                )}
                                {ingError && (
                                    <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800 flex items-center justify-between">
                                        <span>Could not load ingredients.</span>
                                        <Button type="button" size="sm" variant="outline" onClick={refetchIng}>
                                            <RefreshCw className="h-3 w-3 mr-1" /> Retry
                                        </Button>
                                    </div>
                                )}
                                {noIngredients && (
                                    <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                                        No ingredients in your master list yet. Add some first, then come back to
                                        compose a CUSTOM formulation.{' '}
                                        <Link
                                            to="/feeding/ingredients"
                                            className="font-semibold text-primary-700 hover:underline inline-flex items-center gap-1"
                                            onClick={onClose}
                                        >
                                            Go to Ingredients <ExternalLink className="h-3 w-3" />
                                        </Link>
                                    </div>
                                )}
                                {hasMoreIngredients && (
                                    <p className="text-xs text-muted-foreground">
                                        Showing first 100 ingredients. Manage your list from the Ingredients page.
                                    </p>
                                )}

                                {!ingLoading && !noIngredients && (
                                    <div className="space-y-2">
                                        {lines.map((line, idx) => {
                                            const chosenIngredient = ingredients.find(
                                                (i) => i.id === line.ingredientId
                                            );
                                            const unit = chosenIngredient?.unit || 'KG';
                                            return (
                                                <div
                                                    key={line.key}
                                                    className="grid grid-cols-[1fr_130px_40px] gap-2 items-end"
                                                >
                                                    <div>
                                                        {idx === 0 && (
                                                            <label className="text-xs font-medium text-muted-foreground mb-1 block">
                                                                Ingredient
                                                            </label>
                                                        )}
                                                        <select
                                                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                                            value={line.ingredientId}
                                                            onChange={(e) =>
                                                                updateLine(line.key, { ingredientId: e.target.value })
                                                            }
                                                        >
                                                            <option value="">— Select ingredient —</option>
                                                            {ingredients.map((ing) => {
                                                                const disabled =
                                                                    usedIngredientIds.has(ing.id) &&
                                                                    ing.id !== line.ingredientId;
                                                                return (
                                                                    <option
                                                                        key={ing.id}
                                                                        value={ing.id}
                                                                        disabled={disabled}
                                                                    >
                                                                        {ing.name} ({ing.unit})
                                                                        {disabled ? ' — used' : ''}
                                                                    </option>
                                                                );
                                                            })}
                                                        </select>
                                                    </div>
                                                    <div>
                                                        {idx === 0 && (
                                                            <label className="text-xs font-medium text-muted-foreground mb-1 block">
                                                                Quantity ({unit})
                                                            </label>
                                                        )}
                                                        <Input
                                                            type="number"
                                                            step="any"
                                                            min="0.0001"
                                                            placeholder="0"
                                                            value={line.quantityKg}
                                                            onChange={(e) =>
                                                                updateLine(line.key, { quantityKg: e.target.value })
                                                            }
                                                        />
                                                    </div>
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="icon"
                                                        className="text-red-500"
                                                        onClick={() => removeLine(line.key)}
                                                        title="Remove line"
                                                    >
                                                        <X className="h-4 w-4" />
                                                    </Button>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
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
                                    unwired ||
                                    (isCustom && (noIngredients || ingLoading))
                                }
                            >
                                {submitting ? 'Composing…' : 'Create Formulation'}
                            </Button>
                        </DialogFooter>
                    </form>
                )}
            </DialogContent>
        </Dialog>
    );
}

function ModeCard({ active, onClick, icon: Icon, title, description }) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`text-left rounded-lg border p-3 transition-colors ${
                active
                    ? 'border-primary-600 bg-primary-50 ring-1 ring-primary-200'
                    : 'border-input bg-background hover:bg-muted/50'
            }`}
        >
            <div className="flex items-center gap-2 mb-1">
                <Icon className={`h-4 w-4 ${active ? 'text-primary-700' : 'text-muted-foreground'}`} />
                <span className={`text-sm font-semibold ${active ? 'text-primary-700' : 'text-foreground'}`}>
                    {title}
                </span>
            </div>
            <p className="text-xs text-muted-foreground leading-snug">{description}</p>
        </button>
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

function UnwiredPanel({ onClose, onRetry }) {
    return (
        <div className="pt-4 space-y-4">
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-amber-900 text-sm">
                <div className="flex items-start gap-2">
                    <AlertTriangle className="h-5 w-5 mt-0.5 shrink-0" />
                    <div>
                        <p className="font-semibold">This mode is not supported by the wired calculator</p>
                        <p className="mt-1 leading-relaxed">
                            The backend's <code className="bg-amber-100 px-1 rounded">FeedFormulationCalculator</code> does
                            not declare support for this mode. Contact your administrator if you expect it to work.
                        </p>
                    </div>
                </div>
            </div>
            <DialogFooter className="flex-col sm:flex-row gap-2">
                <Button variant="outline" onClick={onClose}>Close</Button>
                <Button variant="outline" onClick={onRetry}>
                    <RefreshCw className="h-4 w-4 mr-1" /> Retry
                </Button>
            </DialogFooter>
        </div>
    );
}