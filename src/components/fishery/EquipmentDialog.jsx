import { useEffect, useRef, useState } from 'react';
import api from '@/services/api';
import { extractErrorMessage } from '@/utils/formatters';
import { todayLocal, isFutureLocal } from '@/utils/dates';
import { CURRENCIES } from '@/utils/currencies';
import { Button } from '@/components/ui/button';
import { DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { AlertCircle, Wrench } from 'lucide-react';
import RecordSheet from './RecordSheet';

const EQUIPMENT_TYPES = [
    'AERATOR', 'WATER_PUMP', 'FEEDER', 'FILTER', 'GENERATOR',
    'NET', 'SCALE', 'OXYGEN_METER', 'TEMPERATURE_PROBE', 'HEATER', 'OTHER',
];

const initialForm = {
    name: '',
    equipmentType: '',
    pondId: '',
    powerKw: '',
    purchaseCost: '',
    purchaseCurrency: 'XAF',
    purchaseDate: '',
    depreciationMonths: '',
    nextServiceOn: '',
};

export default function EquipmentDialog({ open, onClose, onSaved, equipment, ponds = [] }) {
    const isEdit = !!equipment?.id;
    const [form, setForm] = useState(initialForm);
    const [error, setError] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    const wasOpenRef = useRef(false);
    useEffect(() => {
        if (open && !wasOpenRef.current) {
            if (isEdit) {
                setForm({
                    name: equipment.name ?? '',
                    equipmentType: equipment.equipmentType ?? '',
                    pondId: equipment.pondId ?? '',
                    powerKw: equipment.powerKw ?? '',
                    purchaseCost: equipment.purchaseCost ?? '',
                    purchaseCurrency: equipment.purchaseCurrency ?? 'XAF',
                    purchaseDate: equipment.purchaseDate ?? '',
                    depreciationMonths: equipment.depreciationMonths ?? '',
                    nextServiceOn: equipment.nextServiceOn ?? '',
                });
            } else {
                setForm({ ...initialForm });
            }
            setError(null);
        }
        wasOpenRef.current = open;
    }, [open, isEdit, equipment]);

    const setField = (k, v) => setForm((prev) => ({ ...prev, [k]: v }));

    // Backend update() cannot clear pondId once set — disable "Farm-wide" option for
    // pond-linked records. Changing to a different pond is allowed.
    const lockedPondAssociation = isEdit && !!equipment?.pondId;

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (submitting) return;
        setError(null);

        if (!form.name.trim()) return setError({ message: 'Name is required.' });
        if (!form.equipmentType.trim()) return setError({ message: 'Equipment type is required.' });

        if (form.powerKw !== '' && (Number.isNaN(Number(form.powerKw)) || Number(form.powerKw) < 0)) {
            return setError({ message: 'Power (kW) must be a non-negative number.' });
        }
        if (form.purchaseCost !== '' && (Number.isNaN(Number(form.purchaseCost)) || Number(form.purchaseCost) < 0)) {
            return setError({ message: 'Purchase cost must be a non-negative number.' });
        }
        if (form.depreciationMonths !== '') {
            const dm = Number(form.depreciationMonths);
            if (!Number.isInteger(dm) || dm < 0) {
                return setError({ message: 'Depreciation period must be a whole number of months (0 or more).' });
            }
        }
        if (form.purchaseDate && isFutureLocal(form.purchaseDate)) {
            return setError({ message: 'Purchase date cannot be in the future.' });
        }

        const payload = {
            pondId: form.pondId || null,
            name: form.name.trim(),
            equipmentType: form.equipmentType.trim(),
            powerKw: form.powerKw === '' ? null : Number(form.powerKw),
            purchaseCost: form.purchaseCost === '' ? null : Number(form.purchaseCost),
            purchaseCurrency: form.purchaseCurrency ? form.purchaseCurrency.toUpperCase() : null,
            purchaseDate: form.purchaseDate || null,
            depreciationMonths: form.depreciationMonths === '' ? null : Number(form.depreciationMonths),
            nextServiceOn: form.nextServiceOn || null,
        };

        setSubmitting(true);
        try {
            if (isEdit) {
                await api.put(`/fishery/equipment/${equipment.id}`, payload);
            } else {
                await api.post('/fishery/equipment', payload);
            }
            onSaved?.();
        } catch (err) {
            setError({ message: extractErrorMessage(err, 'Failed to save equipment.') });
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <RecordSheet
            open={open}
            onOpenChange={(o) => !submitting && !o && onClose()}
            title={isEdit ? `Edit Equipment — ${equipment?.name || ''}` : 'Add Equipment'}
            description="Register equipment used in your fishery operations."
        >
            <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                    <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800 flex items-start gap-2">
                        <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                        <span>{error.message}</span>
                    </div>
                )}

                <div className="space-y-2">
                    <label className="text-sm font-medium">Name</label>
                    <Input
                        type="text"
                        required
                        maxLength={120}
                        value={form.name}
                        onChange={(e) => setField('name', e.target.value)}
                        placeholder="e.g. Pond A Aerator 1"
                        autoFocus
                    />
                </div>

                <div className="space-y-2">
                    <label className="text-sm font-medium">Equipment type</label>
                    <Input
                        type="text"
                        required
                        list="equipment-type-suggestions"
                        maxLength={40}
                        value={form.equipmentType}
                        onChange={(e) => setField('equipmentType', e.target.value)}
                        placeholder="e.g. AERATOR"
                    />
                    <datalist id="equipment-type-suggestions">
                        {EQUIPMENT_TYPES.map((t) => <option key={t} value={t} />)}
                    </datalist>
                </div>

                <div className="space-y-2">
                    <label className="text-sm font-medium">
                        Pond <span className="text-muted-foreground font-normal">optional</span>
                    </label>
                    <select
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                        value={form.pondId}
                        onChange={(e) => setField('pondId', e.target.value)}
                        disabled={lockedPondAssociation}
                    >
                        <option value="">— Farm-wide (no pond) —</option>
                        {ponds.map((p) => (
                            <option key={p.id} value={p.id}>{p.name}</option>
                        ))}
                    </select>
                    {lockedPondAssociation && (
                        <p className="text-[11px] text-muted-foreground">
                            A pond-linked record cannot be unlinked via edit — you can still change to a different pond.
                        </p>
                    )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2 min-w-0">
                        <label className="text-sm font-medium">Power (kW)</label>
                        <Input
                            type="number"
                            step="any"
                            min="0"
                            inputMode="decimal"
                            value={form.powerKw}
                            onChange={(e) => setField('powerKw', e.target.value)}
                            placeholder="e.g. 1.5"
                        />
                    </div>
                    <div className="space-y-2 min-w-0">
                        <label className="text-sm font-medium">Depreciation (months)</label>
                        <Input
                            type="number"
                            step="1"
                            min="0"
                            inputMode="numeric"
                            value={form.depreciationMonths}
                            onChange={(e) => setField('depreciationMonths', e.target.value)}
                            placeholder="e.g. 60"
                        />
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2 min-w-0">
                        <label className="text-sm font-medium">Purchase cost</label>
                        <Input
                            type="number"
                            step="0.01"
                            min="0"
                            inputMode="decimal"
                            value={form.purchaseCost}
                            onChange={(e) => setField('purchaseCost', e.target.value)}
                            placeholder="e.g. 250000"
                        />
                    </div>
                    <div className="space-y-2 min-w-0">
                        <label className="text-sm font-medium">Currency</label>
                        <select
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                            value={form.purchaseCurrency}
                            onChange={(e) => setField('purchaseCurrency', e.target.value)}
                        >
                            {CURRENCIES.map((c) => (
                                <option key={c.code} value={c.code}>{c.code} - {c.label}</option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2 min-w-0">
                        <label className="text-sm font-medium">Purchase date</label>
                        <Input
                            type="date"
                            max={todayLocal()}
                            value={form.purchaseDate}
                            onChange={(e) => setField('purchaseDate', e.target.value)}
                        />
                    </div>
                    <div className="space-y-2 min-w-0">
                        <label className="text-sm font-medium">Next service</label>
                        <Input
                            type="date"
                            value={form.nextServiceOn}
                            onChange={(e) => setField('nextServiceOn', e.target.value)}
                        />
                    </div>
                </div>

                <DialogFooter className="pt-2">
                    <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
                        Cancel
                    </Button>
                    <Button type="submit" disabled={submitting} className="min-h-[50px] flex-1 sm:flex-none">
                        <Wrench className="h-4 w-4 mr-1" />
                        {submitting ? 'Saving…' : (isEdit ? 'Save Changes' : 'Add Equipment')}
                    </Button>
                </DialogFooter>
            </form>
        </RecordSheet>
    );
}