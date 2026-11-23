import { useEffect, useState } from 'react';
import { useUpdateForecast } from '@/hooks/useForecasts';
import { extractErrorMessage } from '@/utils/formatters';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Calculator } from 'lucide-react';

const NUM = (v) => (v === '' || v === null || v === undefined) ? null : Number(v);

export default function EditForecastDialog({ open, forecast, onClose, onSaved }) {
    const { update, submitting, error: apiError } = useUpdateForecast();
    const [error, setError] = useState('');
    const [form, setForm] = useState(null);

    useEffect(() => {
        if (open && forecast) {
            setForm({
                species: forecast.species || '',
                numberOfHead: forecast.numberOfHead ?? '',
                initialWeightKg: forecast.initialWeightKg ?? '',
                targetWeightKg: forecast.targetWeightKg ?? '',
                waterTemperatureC: forecast.waterTemperatureC ?? '',
                targetCpValue: forecast.targetCpValue ?? '',
            });
            setError('');
        }
    }, [open, forecast]);

    if (!form) return null;

    const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (!form.species.trim()) return setError('Species is required.');
        const head = NUM(form.numberOfHead);
        if (!head || head <= 0) return setError('Number of head must be positive.');
        const initial = NUM(form.initialWeightKg);
        const target = NUM(form.targetWeightKg);
        if (!initial || initial <= 0) return setError('Initial weight must be positive.');
        if (!target || target <= 0) return setError('Target weight must be positive.');
        if (target <= initial) return setError('Target weight must be greater than initial weight.');
        const temp = NUM(form.waterTemperatureC);
        if (temp != null && (temp < 1 || temp > 45)) return setError('Water temperature must be between 1 and 45 °C.');
        const cp = NUM(form.targetCpValue);
        if (cp != null && (cp < 0.01 || cp > 100)) return setError('Target CP must be between 0.01 and 100.');

        try {
            const payload = {
                species: form.species.trim(),
                numberOfHead: head,
                initialWeightKg: initial,
                targetWeightKg: target,
                waterTemperatureC: temp,
                targetCpValue: cp,
                // Preserve template — not user-editable in this dialog.
                formulaTemplateId: forecast.formulaTemplateId || undefined,
                // If the backend later exposes forecast.version, this will start working
                // automatically; until then the server falls back to a pessimistic lock.
                expectedVersion: forecast.version ?? undefined,
            };
            const updated = await update(forecast.id, payload);
            onSaved?.(updated);
        } catch (err) {
            setError(extractErrorMessage(err, 'Failed to update forecast.'));
        }
    };

    return (
        <Dialog open={open} onOpenChange={(o) => !submitting && !o && onClose()}>
            <DialogContent className="sm:max-w-[520px]">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Calculator className="h-5 w-5 text-primary-600" />
                        Edit Forecast
                    </DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4 pt-2">
                    {(error || apiError) && (
                        <div className="text-sm bg-red-50 text-red-700 border border-red-200 rounded p-2">
                            {error || apiError}
                        </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="sm:col-span-2">
                            <label className="text-sm font-medium">Species</label>
                            <Input value={form.species} onChange={set('species')} maxLength={50} />
                        </div>
                        <div>
                            <label className="text-sm font-medium">Number of head</label>
                            <Input type="number" min="1" step="1" value={form.numberOfHead} onChange={set('numberOfHead')} />
                        </div>
                        <div>
                            <label className="text-sm font-medium">Initial weight (kg)</label>
                            <Input type="number" min="0.0001" step="any" value={form.initialWeightKg} onChange={set('initialWeightKg')} />
                        </div>
                        <div>
                            <label className="text-sm font-medium">Target weight (kg)</label>
                            <Input type="number" min="0.0001" step="any" value={form.targetWeightKg} onChange={set('targetWeightKg')} />
                        </div>
                        <div>
                            <label className="text-sm font-medium">Water temp (°C, optional)</label>
                            <Input type="number" min="1" max="45" step="any" value={form.waterTemperatureC} onChange={set('waterTemperatureC')} />
                        </div>
                        <div className="sm:col-span-2">
                            <label className="text-sm font-medium">Target CP %, optional</label>
                            <Input type="number" min="0.01" max="100" step="any" value={form.targetCpValue} onChange={set('targetCpValue')} />
                        </div>
                    </div>

                    <p className="text-xs text-gray-500">
                        Updating re-runs the forecaster. The forecast is locked once a formulation or
                        batch references it.
                    </p>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={submitting}>
                            {submitting ? 'Saving…' : 'Save changes'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}