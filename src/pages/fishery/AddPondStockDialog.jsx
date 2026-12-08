import { useEffect, useMemo, useState } from 'react';
import api from '@/services/api.js';
import { extractErrorMessage } from '@/utils/formatters.js';
import { todayLocal, isFutureLocal } from '@/utils/dates.js';
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Fish, Info } from 'lucide-react';

const COMMON_STAGES = ['FRY', 'FINGERLING', 'JUVENILE', 'GROWER', 'ADULT'];
const initialForm = {
    species: '', quantity: '', averageWeightG: '', stage: '', stockedAt: todayLocal(),
};

export default function AddPondStockDialog({ open, pond, onClose, onSaved }) {
    const [form, setForm] = useState(initialForm);
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (open) {
            setForm({ ...initialForm, stockedAt: todayLocal() });
            setError('');
        }
    }, [open]);

    const speciesTrimmed = form.species.trim();
    // Look up the existing species row from the pond's stock summary
    const existingMatch = useMemo(() => {
        if (!speciesTrimmed) return null;
        const speciesList = pond?.stock?.species || [];
        const lower = speciesTrimmed.toLowerCase();
        const canonical = speciesList.find((s) => String(s).toLowerCase() === lower);
        return canonical || null;
    }, [speciesTrimmed, pond]);

    const isMerge = !!existingMatch;

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (submitting) return;
        setError('');
        if (!speciesTrimmed) { setError('Species is required.'); return; }
        if (speciesTrimmed.length > 50) { setError('Species must be at most 50 characters.'); return; }
        const qty = Number(form.quantity);
        if (!Number.isFinite(qty) || qty <= 0) { setError('Quantity must be greater than 0.'); return; }
        if (!Number.isInteger(qty)) { setError('Quantity must be a whole number of fish.'); return; }
        if (form.averageWeightG !== '' && Number(form.averageWeightG) <= 0) {
            setError('Average weight must be greater than 0.'); return;
        }
        if (form.stage && form.stage.length > 30) {
            setError('Stage must be at most 30 characters.'); return;
        }
        if (form.stockedAt && isFutureLocal(form.stockedAt)) {
            setError('Stocking date cannot be in the future (local).'); return;
        }

        const payload = {
            species: speciesTrimmed,
            quantity: qty,
            averageWeightG: form.averageWeightG === '' ? null : Number(form.averageWeightG),
            stage: form.stage.trim() || null,
            stockedAt: form.stockedAt || null,
        };

        setSubmitting(true);
        try {
            const res = await api.post(`/fishery/ponds/${pond.id}/stock`, payload);
            onSaved?.(res.data);
        } catch (err) {
            setError(extractErrorMessage(err, 'Failed to add stock.'));
        } finally {
            setSubmitting(false);
        }
    };

    if (!pond) return null;

    return (
        <Dialog open={open} onOpenChange={(o) => !submitting && !o && onClose()}>
            <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Fish className="h-5 w-5 text-blue-600" /> Add Stock — {pond.name}
                    </DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                    {error && (
                        <div className="text-red-600 text-sm bg-red-50 p-2 rounded">{error}</div>
                    )}
                    {isMerge && (
                        <div className="rounded-md border border-blue-200 bg-blue-50 p-3 text-xs text-blue-900 flex items-start gap-2">
                            <Info className="h-4 w-4 mt-0.5 shrink-0" />
                            <span>
                                <strong>{existingMatch}</strong> already exists in this pond. Saving will
                                <strong> merge</strong> into the existing stock lot — the new average weight will
                                be a weighted average across both batches.
                            </span>
                        </div>
                    )}
                    <div className="space-y-2">
                        <label className="text-sm font-medium">Species</label>
                        <Input
                            type="text" required maxLength={50}
                            placeholder="e.g. Tilapia, Catfish, Carp"
                            value={form.species}
                            onChange={(e) => setForm({ ...form, species: e.target.value })}
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Quantity (fish)</label>
                            <Input
                                type="number" step="1" min="1" required
                                placeholder="e.g. 5000"
                                value={form.quantity}
                                onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">
                                Avg Weight (g) <span className="text-muted-foreground font-normal">optional</span>
                            </label>
                            <Input
                                type="number" step="any" min="0.01" placeholder="e.g. 250"
                                value={form.averageWeightG}
                                onChange={(e) => setForm({ ...form, averageWeightG: e.target.value })}
                            />
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium">
                                Stage <span className="text-muted-foreground font-normal">optional</span>
                            </label>
                            <Input
                                type="text" maxLength={30} list="pond-stage-options"
                                placeholder="e.g. GROWER"
                                value={form.stage}
                                onChange={(e) => setForm({ ...form, stage: e.target.value })}
                            />
                            <datalist id="pond-stage-options">
                                {COMMON_STAGES.map((s) => <option key={s} value={s} />)}
                            </datalist>
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">
                                Stocked At <span className="text-muted-foreground font-normal">optional</span>
                            </label>
                            <Input
                                type="date" max={todayLocal()}
                                value={form.stockedAt}
                                onChange={(e) => setForm({ ...form, stockedAt: e.target.value })}
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={submitting}>
                            {submitting ? 'Adding…' : (isMerge ? 'Merge into stock' : 'Add Stock')}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}