import { useEffect, useMemo, useState } from 'react';
import api from '@/services/api';
import { useFetch } from '@/hooks/useFetch';
import { useProduceFromForecast } from '@/hooks/useForecasts';
import { extractErrorMessage, fmtKg } from '@/utils/formatters';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Package, Sparkles } from 'lucide-react';

export default function CreateProductionDialog({
                                                   open,
                                                   onClose,
                                                   forecast = null,
                                                   formulationId: presetFormulationId = null,
                                                   bagSizeKg = 50,
                                                   onSaved,
                                               }) {
    const isFromForecast = !!forecast;
    const { produce, submitting: producing, error: produceErr } = useProduceFromForecast();

    const [formulationId, setFormulationId] = useState(presetFormulationId || '');
    const [producedKg, setProducedKg] = useState('');
    const [productionDate, setProductionDate] = useState(todayIso());
    const [formulationName, setFormulationName] = useState('');
    const [notes, setNotes] = useState('');
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    // Load formulation options only when standalone
    const formulationsRes = useFetch(
        (!isFromForecast && open) ? '/feeding/formulations?page=0&size=100' : null
    );
    const formulationOptions = useMemo(
        () => formulationsRes?.data?.content || [], [formulationsRes?.data]);

    useEffect(() => {
        if (!open) return;
        setError('');
        setSubmitting(false);
        setNotes('');
        setProductionDate(todayIso());
        if (isFromForecast) {
            // Pre-fill with forecast recommendation (editable)
            setProducedKg(forecast?.totalFeedKg ? String(forecast.totalFeedKg) : '');
            setFormulationName('');
            setFormulationId('');
        } else {
            setProducedKg('');
            setFormulationName('');
            setFormulationId(presetFormulationId || '');
        }
    }, [open, forecast, isFromForecast, presetFormulationId]);

    const kgNum = producedKg === '' ? null : Number(producedKg);
    const bagPreview = useMemo(() => {
        if (kgNum == null || !Number.isFinite(kgNum) || kgNum <= 0) return null;
        const size = Number(bagSizeKg) || 50;
        const fullBags = Math.floor(kgNum / size);
        const remainder = +(kgNum - fullBags * size).toFixed(4);
        return { fullBags, remainder };
    }, [kgNum, bagSizeKg]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (kgNum == null || !Number.isFinite(kgNum) || kgNum <= 0) {
            return setError('Produced kg must be positive.');
        }
        if (!productionDate) {
            return setError('Production date is required.');
        }
        const today = todayIso();
        if (productionDate > today) {
            return setError('Production date cannot be in the future.');
        }

        setSubmitting(true);
        try {
            if (isFromForecast) {
                const result = await produce(forecast.id, {
                    formulationName: formulationName.trim() || undefined,
                    producedKg: kgNum,
                    productionDate,
                    notes: notes.trim() || undefined,
                });
                onSaved?.(result.feedBatch, result);
            } else {
                if (!formulationId) {
                    setSubmitting(false);
                    return setError('Please select a formulation.');
                }
                const { data } = await api.post('/feeding/productions', {
                    formulationId,
                    producedKg: kgNum,
                    productionDate,
                    notes: notes.trim() || undefined,
                });
                onSaved?.(data);
            }
        } catch (err) {
            setError(extractErrorMessage(err, 'Failed to produce feed.'));
        } finally {
            setSubmitting(false);
        }
    };

    const busy = submitting || producing;

    return (
        <Dialog open={open} onOpenChange={(o) => !busy && !o && onClose()}>
            <DialogContent className="sm:max-w-[520px]">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        {isFromForecast
                            ? <><Sparkles className="h-5 w-5 text-emerald-600" /> Produce from Forecast</>
                            : <><Package className="h-5 w-5 text-primary-600" /> Record Production</>}
                    </DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4 pt-2">
                    {(error || produceErr) && (
                        <div className="text-sm bg-red-50 text-red-700 border border-red-200 rounded p-2">
                            {error || produceErr}
                        </div>
                    )}

                    {isFromForecast ? (
                        <div className="rounded-md bg-emerald-50 border border-emerald-200 p-3 text-sm space-y-1">
                            <div className="flex justify-between text-emerald-900">
                                <span>Species:</span>
                                <span className="font-semibold">{forecast?.species}</span>
                            </div>
                            <div className="flex justify-between text-emerald-900">
                                <span>Recommended feed:</span>
                                <span className="font-semibold">{fmtKg(forecast?.totalFeedKg)}</span>
                            </div>
                            <p className="text-[11px] text-emerald-700 pt-1">
                                A new formulation will be derived automatically from this forecast,
                                then a batch will be produced — in one atomic step.
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-1">
                            <label className="text-sm font-medium">Formulation</label>
                            <select
                                className="w-full h-9 rounded-md border border-gray-200 px-3 text-sm bg-white outline-none"
                                value={formulationId}
                                onChange={(e) => setFormulationId(e.target.value)}
                                disabled={!!presetFormulationId}
                            >
                                <option value="">Select a formulation…</option>
                                {formulationOptions.map((f) => (
                                    <option key={f.id} value={f.id}>
                                        {f.name} · {f.targetSpecies} · {fmtKg(f.totalKg)}
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}

                    {isFromForecast && (
                        <div className="space-y-1">
                            <label className="text-sm font-medium">
                                Formulation name <span className="text-gray-400 text-xs">(optional — auto-generated if blank)</span>
                            </label>
                            <Input value={formulationName}
                                   onChange={(e) => setFormulationName(e.target.value)}
                                   maxLength={100}
                                   placeholder={forecast ? `${forecast.species} Feed …` : ''} />
                        </div>
                    )}

                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                            <label className="text-sm font-medium">Produced (kg)</label>
                            <Input type="number" step="any" min="0.0001" value={producedKg}
                                   onChange={(e) => setProducedKg(e.target.value)} autoFocus />
                        </div>
                        <div className="space-y-1">
                            <label className="text-sm font-medium">Production date</label>
                            <Input type="date" value={productionDate}
                                   max={todayIso()}
                                   onChange={(e) => setProductionDate(e.target.value)} />
                        </div>
                    </div>

                    {bagPreview && (
                        <div className="rounded-md bg-muted/50 border p-3 text-sm text-gray-700 flex justify-between">
                            <span>Bags preview ({bagSizeKg} kg):</span>
                            <span className="font-semibold">
                                {bagPreview.fullBags} bags + {bagPreview.remainder} kg bulk
                            </span>
                        </div>
                    )}

                    <div className="space-y-1">
                        <label className="text-sm font-medium">Notes <span className="text-gray-400 text-xs">(optional)</span></label>
                        <Input value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} />
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={onClose} disabled={busy}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={busy}
                                className="bg-[#0B4E2E] hover:bg-[#0D5F3B] text-white">
                            {busy ? 'Producing…' : (isFromForecast ? 'Produce Feed' : 'Record Production')}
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