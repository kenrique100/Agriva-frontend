import { useEffect, useRef, useState } from 'react';
import api from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { extractErrorMessage } from '@/utils/formatters';
import { Button } from '@/components/ui/button';
import { DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { AlertCircle, FlaskConical } from 'lucide-react';
import RecordSheet from './RecordSheet';
import ChipPicker from './ChipPicker';

const TREATMENT_TYPES = [
    { value: 'LIME',                   label: 'Lime' },
    { value: 'SALT',                   label: 'Salt' },
    { value: 'POTASSIUM_PERMANGANATE', label: 'Potassium permanganate' },
    { value: 'CHLORINE',               label: 'Chlorine' },
    { value: 'PROBIOTIC',              label: 'Probiotic' },
    { value: 'HERBICIDE',              label: 'Herbicide' },
    { value: 'OTHER',                  label: 'Other' },
];

function nowLocalDateTime() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function WaterTreatmentForm({ open, onClose, onSaved, pondId, pondName }) {
    const { user } = useAuth();
    const defaultCurrency = user?.preferredCurrency || 'XAF';

    const [treatmentType, setTreatmentType] = useState('LIME');
    const [productName, setProductName] = useState('');
    const [dose, setDose] = useState('');
    const [doseUnit, setDoseUnit] = useState('');
    const [purpose, setPurpose] = useState('');
    const [appliedAt, setAppliedAt] = useState(nowLocalDateTime());
    const [withdrawalDays, setWithdrawalDays] = useState('');
    const [costAmount, setCostAmount] = useState('');
    const [costCurrency, setCostCurrency] = useState(defaultCurrency);
    const [error, setError] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    const wasOpenRef = useRef(false);
    useEffect(() => {
        if (open && !wasOpenRef.current) {
            setTreatmentType('LIME');
            setProductName('');
            setDose('');
            setDoseUnit('');
            setPurpose('');
            setAppliedAt(nowLocalDateTime());
            setWithdrawalDays('');
            setCostAmount('');
            setCostCurrency(defaultCurrency);
            setError(null);
        }
        wasOpenRef.current = open;
    }, [open, defaultCurrency]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (submitting) return;
        setError(null);

        if (!treatmentType) return setError({ message: 'Treatment type is required.' });
        if (!appliedAt) return setError({ message: 'Applied time is required.' });
        const appliedDate = new Date(appliedAt);
        if (Number.isNaN(appliedDate.getTime())) return setError({ message: 'Invalid applied time.' });
        if (appliedDate > new Date()) return setError({ message: 'Applied time cannot be in the future.' });

        const payload = {
            treatmentType,
            productName: productName.trim() || undefined,
            dose: dose === '' ? undefined : Number(dose),
            doseUnit: doseUnit.trim() || undefined,
            purpose: purpose.trim() || undefined,
            appliedAt: `${appliedAt}:00`,
        };

        if (withdrawalDays !== '') {
            const wd = Number(withdrawalDays);
            if (!Number.isFinite(wd) || wd < 0) {
                return setError({ message: 'Withdrawal days must be a non-negative number.' });
            }
            if (wd > 0) payload.withdrawalDays = wd;
        }

        if (costAmount !== '') {
            const amount = Number(costAmount);
            if (!Number.isFinite(amount) || amount < 0) {
                return setError({ message: 'Cost amount must be a valid non-negative number.' });
            }
            payload.cost = { amount, currency: (costCurrency || defaultCurrency).toUpperCase() };
        }

        setSubmitting(true);
        try {
            const res = await api.post(`/fishery/ponds/${pondId}/water/treatments`, payload);
            onSaved?.(res.data);
        } catch (err) {
            setError({ message: extractErrorMessage(err, 'Failed to record water treatment.') });
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <RecordSheet
            open={open}
            onOpenChange={(o) => !submitting && !o && onClose()}
            title={`Record Water Treatment — ${pondName || ''}`}
            description="Log a water treatment product applied to this pond."
        >
            <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                    <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800 flex items-start gap-2">
                        <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                        <span>{error.message}</span>
                    </div>
                )}

                <ChipPicker
                    label="Treatment type"
                    columns={2}
                    options={TREATMENT_TYPES}
                    value={treatmentType}
                    onChange={setTreatmentType}
                />

                <div className="space-y-2">
                    <label className="text-sm font-medium">
                        Product name <span className="text-muted-foreground font-normal">optional</span>
                    </label>
                    <Input
                        type="text"
                        maxLength={120}
                        value={productName}
                        onChange={(e) => setProductName(e.target.value)}
                        placeholder="e.g. Aqua-Cal"
                    />
                </div>

                <div className="grid grid-cols-2 gap-2 sm:gap-3">
                    <div className="space-y-1 min-w-0">
                        <label className="text-sm font-medium">
                            Dose <span className="text-muted-foreground font-normal">opt.</span>
                        </label>
                        <Input
                            type="number"
                            step="any"
                            min="0"
                            inputMode="decimal"
                            value={dose}
                            onChange={(e) => setDose(e.target.value)}
                            placeholder="e.g. 5"
                        />
                    </div>
                    <div className="space-y-1 min-w-0">
                        <label className="text-sm font-medium">
                            Unit <span className="text-muted-foreground font-normal">opt.</span>
                        </label>
                        <Input
                            type="text"
                            maxLength={20}
                            value={doseUnit}
                            onChange={(e) => setDoseUnit(e.target.value)}
                            placeholder="kg, L, g…"
                        />
                    </div>
                </div>

                <div className="space-y-2">
                    <label className="text-sm font-medium">
                        Purpose <span className="text-muted-foreground font-normal">optional</span>
                    </label>
                    <Input
                        type="text"
                        maxLength={200}
                        value={purpose}
                        onChange={(e) => setPurpose(e.target.value)}
                        placeholder="e.g. Raise pH, algae control"
                    />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3">
                    <div className="space-y-1 min-w-0">
                        <label className="text-sm font-medium">Applied at</label>
                        <Input
                            type="datetime-local"
                            required
                            value={appliedAt}
                            onChange={(e) => setAppliedAt(e.target.value)}
                            max={nowLocalDateTime()}
                            className="w-full"
                        />
                    </div>
                    <div className="space-y-1 min-w-0">
                        <label className="text-sm font-medium">
                            Withdrawal days <span className="text-muted-foreground font-normal">opt.</span>
                        </label>
                        <Input
                            type="number"
                            step="1"
                            min="0"
                            inputMode="numeric"
                            value={withdrawalDays}
                            onChange={(e) => setWithdrawalDays(e.target.value)}
                            placeholder="e.g. 7"
                        />
                    </div>
                </div>

                <div className="space-y-2">
                    <label className="text-sm font-medium">
                        Cost <span className="text-muted-foreground font-normal">optional</span>
                    </label>
                    <div className="grid grid-cols-[1fr_88px] gap-2">
                        <Input
                            type="number"
                            step="any"
                            min="0"
                            inputMode="decimal"
                            value={costAmount}
                            onChange={(e) => setCostAmount(e.target.value)}
                            placeholder="Amount"
                        />
                        <Input
                            type="text"
                            maxLength={3}
                            value={costCurrency}
                            onChange={(e) => setCostCurrency(e.target.value)}
                            placeholder="XAF"
                            className="uppercase text-center"
                        />
                    </div>
                </div>

                <DialogFooter className="pt-2">
                    <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
                        Cancel
                    </Button>
                    <Button type="submit" disabled={submitting} className="min-h-[50px] flex-1 sm:flex-none">
                        <FlaskConical className="h-4 w-4 mr-1" />
                        {submitting ? 'Recording…' : 'Record Treatment'}
                    </Button>
                </DialogFooter>
            </form>
        </RecordSheet>
    );
}