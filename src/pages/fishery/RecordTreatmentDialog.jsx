import { useEffect, useState } from 'react';
import api from '@/services/api';
import { extractErrorMessage } from '@/utils/formatters';
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Stethoscope, AlertCircle } from 'lucide-react';

const today = () => new Date().toISOString().split('T')[0];

const COMMON_UNITS = ['mg/L', 'g/kg', 'ml/L', 'ppm', 'g', 'ml'];

export default function RecordTreatmentDialog({
                                                  open,
                                                  onClose,
                                                  onSaved,
                                                  pondId,
                                                  pondName,
                                              }) {
    const [medicationName, setMedicationName] = useState('');
    const [dosage, setDosage] = useState('');
    const [dosageUnit, setDosageUnit] = useState('mg/L');
    const [administeredAt, setAdministeredAt] = useState(today());
    const [withdrawalDays, setWithdrawalDays] = useState('');
    const [notes, setNotes] = useState('');
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (open) {
            setMedicationName('');
            setDosage('');
            setDosageUnit('mg/L');
            setAdministeredAt(today());
            setWithdrawalDays('');
            setNotes('');
            setError('');
        }
    }, [open]);

    const validate = () => {
        if (!medicationName.trim()) return 'Medication name is required.';
        if (medicationName.trim().length > 100) return 'Medication name must be at most 100 characters.';

        const d = Number(dosage);
        if (!Number.isFinite(d) || d <= 0) return 'Dosage must be greater than 0.';

        if (!dosageUnit.trim()) return 'Dosage unit is required.';
        if (dosageUnit.length > 20) return 'Dosage unit must be at most 20 characters.';

        if (!administeredAt) return 'Administration date is required.';
        if (new Date(administeredAt) > new Date()) return 'Administration date cannot be in the future.';

        if (withdrawalDays !== '') {
            const w = Number(withdrawalDays);
            if (!Number.isInteger(w) || w < 0) return 'Withdrawal days must be a non-negative whole number.';
        }

        return null;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (submitting) return;
        setError('');

        const v = validate();
        if (v) { setError(v); return; }

        const payload = {
            medicationName: medicationName.trim(),
            dosage: Number(dosage),
            dosageUnit: dosageUnit.trim(),
            administeredAt,
            withdrawalDays: withdrawalDays === '' ? null : Number(withdrawalDays),
            notes: notes.trim() || null,
        };

        setSubmitting(true);
        try {
            const res = await api.post(`/fishery/ponds/${pondId}/treatments`, payload);
            onSaved?.(res.data);
        } catch (err) {
            setError(extractErrorMessage(err, 'Failed to record treatment.'));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={(o) => !submitting && !o && onClose()}>
            <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Stethoscope className="h-5 w-5 text-violet-600" />
                        Record Treatment — {pondName}
                    </DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                    {error && (
                        <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800 flex items-start gap-2">
                            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                            <span>{error}</span>
                        </div>
                    )}

                    <div className="space-y-2">
                        <label className="text-sm font-medium">Medication Name</label>
                        <Input
                            type="text"
                            required
                            maxLength={100}
                            placeholder="e.g. Oxytetracycline"
                            value={medicationName}
                            onChange={(e) => setMedicationName(e.target.value)}
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Dosage</label>
                            <Input
                                type="number"
                                step="any"
                                min="0.0001"
                                required
                                placeholder="e.g. 10"
                                value={dosage}
                                onChange={(e) => setDosage(e.target.value)}
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Unit</label>
                            <Input
                                type="text"
                                required
                                maxLength={20}
                                list="treatment-unit-options"
                                value={dosageUnit}
                                onChange={(e) => setDosageUnit(e.target.value)}
                            />
                            <datalist id="treatment-unit-options">
                                {COMMON_UNITS.map((u) => <option key={u} value={u} />)}
                            </datalist>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Administered On</label>
                            <Input
                                type="date"
                                required
                                max={today()}
                                value={administeredAt}
                                onChange={(e) => setAdministeredAt(e.target.value)}
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">
                                Withdrawal (days){' '}
                                <span className="text-muted-foreground font-normal">optional</span>
                            </label>
                            <Input
                                type="number"
                                step="1"
                                min="0"
                                placeholder="e.g. 14"
                                value={withdrawalDays}
                                onChange={(e) => setWithdrawalDays(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium">
                            Notes <span className="text-muted-foreground font-normal">optional</span>
                        </label>
                        <textarea
                            rows={2}
                            maxLength={500}
                            className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm resize-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1"
                            placeholder="e.g. Prophylactic treatment following a mortality spike"
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                        />
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={submitting}>
                            {submitting ? 'Recording…' : 'Record Treatment'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}