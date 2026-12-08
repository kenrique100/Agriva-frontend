import { useEffect, useMemo, useRef, useState } from 'react';
import api from '@/services/api';
import { extractErrorMessage } from '@/utils/formatters';
import { todayLocal, isFutureLocal } from '@/utils/dates';
import { Button } from '@/components/ui/button';
import { DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { AlertCircle, AlertTriangle } from 'lucide-react';
import RecordSheet from './RecordSheet';
import Stepper from './Stepper';
import ChipPicker from './ChipPicker';
import StockAfterPreview from './StockAfterPreview';

const CAUSES = [
    { value: '',           label: 'Unknown' },
    { value: 'Low oxygen', label: 'Low oxygen' },
    { value: 'Disease',    label: 'Disease' },
    { value: 'Predator',   label: 'Predator' },
];

export default function MortalityForm({ open, onClose, onSaved, pondId, pondName, stockRows = [] }) {
    const [species, setSpecies] = useState('');
    const [quantity, setQuantity] = useState('');
    const [recordedAt, setRecordedAt] = useState(todayLocal());
    const [cause, setCause] = useState('');
    const [error, setError] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    const availableSpecies = useMemo(
        () => (stockRows || []).filter((s) => Number(s.quantity) > 0),
        [stockRows]
    );

    const wasOpenRef = useRef(false);
    useEffect(() => {
        if (open && !wasOpenRef.current) {
            setSpecies(availableSpecies[0]?.species || '');
            setQuantity('');
            setRecordedAt(todayLocal());
            setCause('');
            setError(null);
        }
        wasOpenRef.current = open;
    }, [open, availableSpecies]);

    const selected = availableSpecies.find((s) => s.species === species);
    const available = Number(selected?.quantity ?? 0);
    const qtyNum = Number(quantity);
    const valid = Number.isFinite(qtyNum) && Number.isInteger(qtyNum) && qtyNum > 0 && qtyNum <= available;

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (submitting) return;
        setError(null);
        if (!species) return setError({ message: 'Species is required.' });
        if (!Number.isInteger(qtyNum) || qtyNum <= 0) return setError({ message: 'Quantity must be a whole number greater than 0.' });
        if (qtyNum > available) return setError({ message: `Exceeds available stock (${available}).` });
        if (!recordedAt) return setError({ message: 'Date is required.' });
        if (isFutureLocal(recordedAt)) return setError({ message: 'Date cannot be in the future.' });

        setSubmitting(true);
        try {
            const res = await api.post(`/fishery/ponds/${pondId}/mortality`, {
                species, quantity: qtyNum, recordedAt, suspectedCause: cause || null,
            });
            onSaved?.(res.data);
        } catch (err) {
            const status = err.response?.status;
            const data = err.response?.data;
            if (status === 422 && data?.errors) {
                setError({
                    message: data.message || 'Insufficient stock.',
                    details: data.errors,
                });
            } else {
                setError({ message: extractErrorMessage(err, 'Failed to record mortality.') });
            }
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <RecordSheet
            open={open}
            onOpenChange={(o) => !submitting && !o && onClose()}
            title={`Record Mortality — ${pondName || ''}`}
            description="Fish lost since the previous record."
        >
            {availableSpecies.length === 0 ? (
                <div className="space-y-4">
                    <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 flex items-start gap-2">
                        <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
                        <span>This pond has no live stock. Add stock first.</span>
                    </div>
                    <DialogFooter><Button variant="outline" onClick={onClose}>Close</Button></DialogFooter>
                </div>
            ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                    {error && <ErrorPanel error={error} />}

                    <ChipPicker
                        label="Species"
                        columns={availableSpecies.length > 1 ? 2 : 1}
                        options={availableSpecies.map((s) => ({
                            value: s.species,
                            label: s.species,
                            subLabel: `${Number(s.quantity).toLocaleString()} in stock`,
                        }))}
                        value={species}
                        onChange={setSpecies}
                    />

                    <Stepper
                        label="Quantity lost"
                        value={quantity}
                        onChange={setQuantity}
                        min={1}
                        max={available}
                        step={1}
                        unit="fish"
                    />
                    <div className="flex flex-wrap gap-2">
                        {[1, 5, 10, 25].map((n) => (
                            <button
                                key={n}
                                type="button"
                                onClick={() => setQuantity(String(Math.min(available, (Number(quantity) || 0) + n)))}
                                className="px-3 py-1 rounded-full border bg-white text-xs font-medium hover:bg-gray-50"
                            >
                                +{n}
                            </button>
                        ))}
                        <button
                            type="button"
                            onClick={() => setQuantity(String(available))}
                            className="px-3 py-1 rounded-full border bg-white text-xs font-medium hover:bg-gray-50"
                        >
                            All
                        </button>
                    </div>

                    <StockAfterPreview current={available} delta={-(qtyNum || 0)} />

                    <ChipPicker
                        label="Likely cause"
                        columns={2}
                        options={CAUSES}
                        value={cause}
                        onChange={setCause}
                    />

                    <div className="space-y-2">
                        <label className="text-sm font-medium">Date</label>
                        <Input
                            type="date"
                            max={todayLocal()}
                            value={recordedAt}
                            onChange={(e) => setRecordedAt(e.target.value)}
                        />
                    </div>

                    <DialogFooter className="pt-2">
                        <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>Cancel</Button>
                        <Button type="submit" disabled={submitting || !valid} className="min-h-[50px] flex-1 sm:flex-none">
                            {submitting ? 'Recording…' : 'Record Mortality'}
                        </Button>
                    </DialogFooter>
                </form>
            )}
        </RecordSheet>
    );
}

function ErrorPanel({ error }) {
    return (
        <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">
            <p className="font-medium flex items-start gap-2">
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" /> {error.message}
            </p>
            {error.details && (
                <div className="mt-2 text-xs space-y-0.5 border-t border-red-200 pt-2">
                    {error.details.species && <div><span className="text-red-700">Species:</span> {error.details.species}</div>}
                    {error.details.requested != null && <div><span className="text-red-700">Requested:</span> {error.details.requested}</div>}
                    {error.details.available != null && <div><span className="text-red-700">Available:</span> {error.details.available}</div>}
                </div>
            )}
        </div>
    );
}