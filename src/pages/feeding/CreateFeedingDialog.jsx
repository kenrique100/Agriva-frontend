import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '@/services/api';
import { extractErrorMessage } from '@/utils/formatters';
import { useFarmStore } from '@/hooks/useProductions';
import { usePondOptions, useHouseOptions } from '@/hooks/useFeedings';
import { useFeatureFlags } from '@/context/FeatureFlagContext';
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Utensils, Fish, Egg, AlertCircle, CheckCircle2, RefreshCw,
    ExternalLink, Warehouse, AlertTriangle,
} from 'lucide-react';

const today = () => new Date().toISOString().split('T')[0];

export default function CreateFeedingDialog({ open, onClose, onSaved }) {
    const { isEnabled } = useFeatureFlags();
    const fisheryAvailable = isEnabled('fishery');
    const poultryAvailable = isEnabled('poultry');

    const [type, setType] = useState(fisheryAvailable ? 'FISHERY' : 'POULTRY');
    const [consumerId, setConsumerId] = useState('');
    const [quantityKg, setQuantityKg] = useState('');
    const [fedAt, setFedAt] = useState(today());
    const [notes, setNotes] = useState('');
    const [error, setError] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    // Live store balance — advisory only; server re-validates under a lock.
    const { data: store, loading: storeLoading, refetch: refetchStore } = useFarmStore();
    const availableKg = Number(store?.quantityOnHandKg ?? 0);

    // Consumer pickers (mutually exclusive)
    const {
        data: pondsRes, loading: pondsLoading, error: pondsError,
    } = usePondOptions(open && type === 'FISHERY' && fisheryAvailable);
    const {
        data: housesRes, loading: housesLoading, error: housesError,
    } = useHouseOptions(open && type === 'POULTRY' && poultryAvailable);

    const consumers = useMemo(() => {
        if (type === 'FISHERY') return pondsRes?.content || [];
        if (type === 'POULTRY') return housesRes?.content || [];
        return [];
    }, [type, pondsRes, housesRes]);

    const consumersLoading = type === 'FISHERY' ? pondsLoading : housesLoading;
    const consumersError   = type === 'FISHERY' ? pondsError  : housesError;

    // Reset when the dialog opens or the type switches
    useEffect(() => {
        if (open) {
            setType(fisheryAvailable ? 'FISHERY' : 'POULTRY');
            setConsumerId('');
            setQuantityKg('');
            setFedAt(today());
            setNotes('');
            setError(null);
        }
    }, [open, fisheryAvailable]);

    useEffect(() => {
        // Clear consumer when type switches so we never submit a mismatched pair
        setConsumerId('');
    }, [type]);

    const selectedConsumer = consumers.find((c) => c.id === consumerId) || null;

    const qtyNum = Number(quantityKg);
    const qtyValid = Number.isFinite(qtyNum) && qtyNum > 0;
    const insufficient = qtyValid && qtyNum > availableKg;
    const remainingAfter = qtyValid ? availableKg - qtyNum : null;

    const validate = () => {
        if (!type) return 'Consumer type is required.';
        if (!consumerId) return 'Select a consumer.';
        if (!qtyValid) return 'Quantity must be greater than 0.';
        if (!fedAt) return 'Feeding date is required.';
        if (new Date(fedAt) > new Date()) return 'Feeding date cannot be in the future.';
        return null;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (submitting) return;
        setError(null);

        const v = validate();
        if (v) { setError({ message: v }); return; }

        const payload = {
            consumerType: type,
            consumerId,
            quantityKg: qtyNum,
            fedAt,
            notes: notes.trim() || null,
        };

        setSubmitting(true);
        try {
            const res = await api.post('/feeding/feedings', payload);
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

        if (status === 422 && data?.errors?.requested != null) {
            // InsufficientFeedStoreException
            setError({
                message: data.message || 'Insufficient feed in store.',
                details: {
                    title: 'Insufficient feed in store',
                    required: data.errors.requested,
                    available: data.errors.available,
                    unit: data.errors.unit || 'KG',
                },
            });
            // Refresh store in case it changed
            refetchStore();
            return;
        }

        if (status === 422) {
            // UnregisteredConsumerTypeException OR ConsumerNotFoundInDomainException
            setError({ message: data?.message || 'Request rejected by server.' });
            return;
        }

        setError({ message: extractErrorMessage(err, 'Failed to record feeding.') });
    };

    const typeIsOnlyOne = !fisheryAvailable || !poultryAvailable;

    return (
        <Dialog open={open} onOpenChange={(o) => !submitting && !o && onClose()}>
            <DialogContent className="sm:max-w-[560px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Utensils className="h-5 w-5 text-primary-600" />
                        Record Feeding
                    </DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                    {error && <ErrorPanel error={error} />}

                    {/* Store balance */}
                    <div
                        className={`rounded-md border p-3 text-sm ${
                            insufficient
                                ? 'border-red-200 bg-red-50 text-red-900'
                                : 'border-emerald-200 bg-emerald-50 text-emerald-900'
                        }`}
                    >
                        <div className="flex items-center gap-2">
                            <Warehouse className={`h-4 w-4 ${insufficient ? 'text-red-600' : 'text-emerald-600'}`} />
                            <span>
                                Farm feed store:{' '}
                                <strong>
                                    {storeLoading ? '…' : `${availableKg.toLocaleString()} kg`}
                                </strong>{' '}
                                on hand
                            </span>
                        </div>
                    </div>

                    {/* Consumer type */}
                    <div className="space-y-2">
                        <label className="text-sm font-medium">Consumer Type</label>
                        {typeIsOnlyOne ? (
                            <div className="rounded-md border bg-muted/30 p-3 text-sm flex items-center gap-2">
                                {fisheryAvailable
                                    ? <><Fish className="h-4 w-4 text-blue-600" /> FISHERY</>
                                    : <><Egg className="h-4 w-4 text-orange-600" /> POULTRY</>}
                                <span className="text-xs text-muted-foreground ml-auto">
                                    Only one consumer type is enabled
                                </span>
                            </div>
                        ) : (
                            <div className="grid grid-cols-2 gap-2">
                                <TypeCard
                                    active={type === 'FISHERY'}
                                    onClick={() => setType('FISHERY')}
                                    disabled={!fisheryAvailable}
                                    icon={Fish}
                                    title="FISHERY"
                                    description="Feed a pond"
                                    tone="blue"
                                />
                                <TypeCard
                                    active={type === 'POULTRY'}
                                    onClick={() => setType('POULTRY')}
                                    disabled={!poultryAvailable}
                                    icon={Egg}
                                    title="POULTRY"
                                    description="Feed a house"
                                    tone="orange"
                                />
                            </div>
                        )}
                    </div>

                    {/* Consumer picker */}
                    <div className="space-y-2">
                        <label className="text-sm font-medium">
                            {type === 'FISHERY' ? 'Pond' : 'Poultry House'}
                        </label>

                        {consumersLoading ? (
                            <p className="text-xs text-muted-foreground">Loading consumers…</p>
                        ) : consumersError ? (
                            <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                                {consumersError}
                            </div>
                        ) : consumers.length === 0 ? (
                            <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 flex items-start gap-2">
                                <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
                                <span>
                                    No {type === 'FISHERY' ? 'ponds' : 'poultry houses'} yet.{' '}
                                    <Link
                                        to={type === 'FISHERY' ? '/fishery/ponds' : '/poultry/houses'}
                                        onClick={onClose}
                                        className="font-semibold text-primary-700 hover:underline inline-flex items-center gap-1"
                                    >
                                        Create one first <ExternalLink className="h-3 w-3" />
                                    </Link>
                                </span>
                            </div>
                        ) : (
                            <>
                                <select
                                    required
                                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                    value={consumerId}
                                    onChange={(e) => setConsumerId(e.target.value)}
                                >
                                    <option value="">— Select {type === 'FISHERY' ? 'pond' : 'house'} —</option>
                                    {consumers.map((c) => (
                                        <option key={c.id} value={c.id}>
                                            {c.name}{c.location ? ` — ${c.location}` : ''}
                                        </option>
                                    ))}
                                </select>
                                {consumers.length >= 100 && (
                                    <p className="text-[11px] text-muted-foreground">
                                        Showing first 100. Manage the full list from{' '}
                                        {type === 'FISHERY' ? 'the Ponds page' : 'the Houses page'}.
                                    </p>
                                )}
                            </>
                        )}
                    </div>

                    {/* Quantity + date */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Quantity (kg)</label>
                            <Input
                                type="number"
                                step="any"
                                min="0.0001"
                                required
                                placeholder="e.g. 25"
                                value={quantityKg}
                                onChange={(e) => setQuantityKg(e.target.value)}
                                disabled={!selectedConsumer}
                            />
                            {insufficient && (
                                <p className="text-[11px] text-red-700 font-medium flex items-center gap-1">
                                    <AlertCircle className="h-3 w-3" />
                                    Exceeds store balance. Server will reject.
                                </p>
                            )}
                            {qtyValid && !insufficient && remainingAfter != null && (
                                <p className="text-[11px] text-emerald-700">
                                    Store after: <strong>{remainingAfter.toLocaleString()} kg</strong>
                                </p>
                            )}
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Fed On</label>
                            <Input
                                type="date"
                                required
                                max={today()}
                                value={fedAt}
                                onChange={(e) => setFedAt(e.target.value)}
                            />
                        </div>
                    </div>

                    {/* Notes */}
                    <div className="space-y-2">
                        <label className="text-sm font-medium">
                            Notes <span className="text-muted-foreground font-normal">optional</span>
                        </label>
                        <textarea
                            rows={2}
                            maxLength={500}
                            className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm resize-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1"
                            placeholder="e.g. Morning ration, second feeding"
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                        />
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            disabled={
                                submitting
                                || !consumerId
                                || !qtyValid
                                || consumers.length === 0
                            }
                        >
                            {submitting ? 'Recording…' : 'Record Feeding'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

/* ---------------- helpers ---------------- */

function TypeCard({ active, onClick, disabled, icon: Icon, title, description, tone }) {
    const toneActive = tone === 'blue'
        ? 'border-blue-600 bg-blue-50 ring-1 ring-blue-200'
        : 'border-orange-600 bg-orange-50 ring-1 ring-orange-200';
    const toneIcon = tone === 'blue' ? 'text-blue-600' : 'text-orange-600';

    return (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled}
            className={`text-left rounded-lg border p-3 transition-colors ${
                disabled
                    ? 'opacity-40 cursor-not-allowed border-input bg-muted'
                    : active
                        ? toneActive
                        : 'border-input bg-background hover:bg-muted/50'
            }`}
        >
            <div className="flex items-center gap-2 mb-1">
                <Icon className={`h-4 w-4 ${active ? toneIcon : 'text-muted-foreground'}`} />
                <span className="text-sm font-semibold">{title}</span>
            </div>
            <p className="text-xs text-muted-foreground leading-snug">{description}</p>
        </button>
    );
}

function ErrorPanel({ error }) {
    return (
        <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">
            <p className="font-medium flex items-start gap-2">
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                {error.message}
            </p>
            {error.details && (
                <div className="mt-2 text-xs space-y-0.5 border-t border-red-200 pt-2">
                    {error.details.required != null && (
                        <div>
                            <span className="text-red-700">Requested:</span>{' '}
                            {error.details.required} {error.details.unit}
                        </div>
                    )}
                    {error.details.available != null && (
                        <div>
                            <span className="text-red-700">Available:</span>{' '}
                            {error.details.available} {error.details.unit}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}