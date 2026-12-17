import { useEffect, useMemo, useState } from 'react';
import api from '@/services/api';
import { extractErrorMessage, fmtKg } from '@/utils/formatters';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Package } from 'lucide-react';

function uuid() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
    }
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0;
        const v = c === 'x' ? r : (r & 0x3) | 0x8;
        return v.toString(16);
    });
}

export default function AiFormulationForecastProduceDialog({ open, forecast, onClose, onSaved }) {
    const [formulationName, setFormulationName] = useState('');
    const [producedKg, setProducedKg] = useState('');
    const [productionDate, setProductionDate] = useState(todayIso());
    const [notes, setNotes] = useState('');
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const [idempotencyKey, setIdempotencyKey] = useState(() => uuid());

    const formulatedKg = useMemo(() => {
        const lines = forecast?.lines || [];
        return lines.reduce((s, l) => s + Number(l.calculatedQuantityKg || 0), 0);
    }, [forecast]);

    useEffect(() => {
        if (!open) return;
        setError('');
        setFormulationName(forecast?.formulationName || '');
        setProducedKg(formulatedKg > 0 ? String(formulatedKg) : (forecast?.targetQuantityKg ?? ''));
        setProductionDate(todayIso());
        setNotes('');
        setIdempotencyKey(uuid());
    }, [open, forecast, formulatedKg]);

    if (!forecast) return null;

    const kg = Number(producedKg);
    const validKg = Number.isFinite(kg) && kg > 0;

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        if (!validKg) { setError('Produced kg must be greater than 0.'); return; }
        if (productionDate > todayIso()) { setError('Production date cannot be in the future.'); return; }

        setBusy(true);
        try {
            const { data } = await api.post(
                `/feeding/formulation-forecasts/${forecast.id}/produce-feed`,
                {
                    formulationName: formulationName.trim() || undefined,
                    producedKg: kg,
                    productionDate,
                    notes: notes.trim() || undefined,
                },
                { headers: { 'Idempotency-Key': idempotencyKey } }
            );
            onSaved?.(data);
        } catch (err) {
            setError(extractErrorMessage(err, 'Failed to produce feed.'));
        } finally {
            setBusy(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={(o) => !busy && !o && onClose()}>
            <DialogContent className="sm:max-w-[520px]">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Package className="h-5 w-5 text-emerald-600" />
                        Produce Feed from AI Forecast
                    </DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4 pt-2">
                    {error && (
                        <div className="text-sm bg-red-50 text-red-700 border border-red-200 rounded p-2">
                            {error}
                        </div>
                    )}

                    <div className="rounded-md bg-emerald-50 border border-emerald-200 p-3 text-sm space-y-1">
                        <div className="flex justify-between text-emerald-900">
                            <span>Species:</span>
                            <span className="font-semibold">{forecast.species}</span>
                        </div>
                        <div className="flex justify-between text-emerald-900">
                            <span>AI formulated feed:</span>
                            <span className="font-semibold">{fmtKg(formulatedKg)}</span>
                        </div>
                        <p className="text-[11px] text-emerald-700 pt-1">
                            A CUSTOM formulation will be created from the AI's ingredient lines, then a
                            production batch will be produced — in one atomic step. Both appear under
                            Formulations and Production respectively.
                        </p>
                    </div>

                    <div className="space-y-1">
                        <label className="text-sm font-medium">
                            Formulation name{' '}
                            <span className="text-gray-400 text-xs">(optional — auto-generated if blank)</span>
                        </label>
                        <Input value={formulationName}
                               onChange={(e) => setFormulationName(e.target.value)}
                               maxLength={100}
                               placeholder={`${forecast.species} AI Feed`} />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                            <label className="text-sm font-medium">Produced (kg)</label>
                            <Input type="number" step="any" min="0.0001"
                                   value={producedKg}
                                   onChange={(e) => setProducedKg(e.target.value)}
                                   autoFocus />
                        </div>
                        <div className="space-y-1">
                            <label className="text-sm font-medium">Production date</label>
                            <Input type="date" value={productionDate}
                                   max={todayIso()}
                                   onChange={(e) => setProductionDate(e.target.value)} />
                        </div>
                    </div>

                    <div className="space-y-1">
                        <label className="text-sm font-medium">
                            Notes <span className="text-gray-400 text-xs">(optional)</span>
                        </label>
                        <Input value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} />
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={onClose} disabled={busy}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={busy || !validKg}
                                className="bg-[#0B4E2E] hover:bg-[#0D5F3B] text-white">
                            {busy ? 'Producing…' : 'Produce Feed'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

function todayIso() {
    return new Date().toISOString().slice(0, 10);
}