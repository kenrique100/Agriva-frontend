import { useState, useEffect, useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sparkles, Loader2 } from 'lucide-react';
import api from '@/services/api';
import { extractErrorMessage, formatDate } from '@/utils/formatters';
import { useCrops, useFields, useHarvestDateSuggestion } from '@/hooks/useCrops';

function FieldLabel({ children, htmlFor }) {
    return (
        <label
            htmlFor={htmlFor}
            className="mb-1.5 block text-sm font-medium leading-none text-gray-900 dark:text-gray-100"
        >
            {children}
        </label>
    );
}

/** Safely add N days to a yyyy-MM-dd string. Returns '' on invalid input. */
function addDays(dateStr, days) {
    if (!dateStr) return '';
    const d = new Date(`${dateStr}T00:00:00`);
    if (Number.isNaN(d.getTime())) return '';
    const n = Number.isFinite(Number(days)) ? Number(days) : 90;
    d.setDate(d.getDate() + n);
    return d.toISOString().slice(0, 10);
}

/** Coerce a yyyy-MM-dd string or Date into a Date for formatDate(). */
function toDate(value) {
    if (!value) return null;
    if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
    const d = new Date(`${value}T00:00:00`);
    return Number.isNaN(d.getTime()) ? null : d;
}

export default function CreateCycleDialog({ open, onClose, onSaved }) {
    const { data: crops } = useCrops();
    const { data: fields } = useFields();

    const [fieldId, setFieldId] = useState('');
    const [cropId, setCropId] = useState('');
    const [plantingDate, setPlantingDate] = useState('');
    const [expectedHarvestDate, setExpectedHarvestDate] = useState('');
    const [notes, setNotes] = useState('');
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    const {
        suggestion, loading: aiLoading, error: aiError,
        fetchSuggestion, reset: resetAi,
    } = useHarvestDateSuggestion();

    // Reset when the dialog opens
    useEffect(() => {
        if (!open) return;
        setFieldId('');
        setCropId('');
        setPlantingDate('');
        setExpectedHarvestDate('');
        setNotes('');
        setError('');
        resetAi();
    }, [open, resetAi]);

    // Clear AI suggestion when inputs change
    useEffect(() => { resetAi(); }, [cropId, plantingDate, fieldId, resetAi]);

    const selectedCrop = useMemo(
        () => crops?.find(c => c.id === cropId),
        [crops, cropId]
    );

    // Auto-computed fallback when user hasn't overridden
    const autoHarvestDate = useMemo(() => {
        if (!selectedCrop || !plantingDate) return '';
        return addDays(plantingDate, selectedCrop.expectedDaysToHarvest ?? 90);
    }, [selectedCrop, plantingDate]);

    const handleSuggest = async () => {
        if (!cropId || !plantingDate) {
            setError('Pick a crop and planting date first');
            return;
        }
        setError('');
        resetAi();
        await fetchSuggestion({
            cropName: selectedCrop?.name,
            variety: selectedCrop?.variety,
            plantingDate,
            fieldId: fieldId || undefined,
            cropId,
        });
    };

    const applySuggestion = () => {
        if (suggestion?.suggestedHarvestDate) {
            setExpectedHarvestDate(suggestion.suggestedHarvestDate);
        }
    };

    const handleSave = async () => {
        setError('');
        if (!fieldId || !cropId || !plantingDate) {
            setError('Field, crop and planting date are required');
            return;
        }
        if (expectedHarvestDate && expectedHarvestDate < plantingDate) {
            setError('Expected harvest date cannot be before planting date');
            return;
        }
        setSaving(true);
        try {
            const body = {
                fieldId,
                cropId,
                plantingDate,
                notes: notes || undefined,
                // Only send override when the user explicitly set one
                expectedHarvestDate: expectedHarvestDate || undefined,
            };
            await api.post('/crops/cycles', body);
            onSaved?.();
        } catch (err) {
            setError(extractErrorMessage(err, 'Failed to create cycle'));
        } finally {
            setSaving(false);
        }
    };

    const effectiveHarvest = expectedHarvestDate || autoHarvestDate;
    const suggestedDateObj = suggestion ? toDate(suggestion.suggestedHarvestDate) : null;

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="max-w-lg">
                <DialogHeader>
                    <DialogTitle>New Crop Cycle</DialogTitle>
                    <DialogDescription>
                        Choose the field, crop and planting date. AI can suggest the expected
                        harvest date — you can still override it before saving.
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 py-2">
                    <div>
                        <FieldLabel>Field</FieldLabel>
                        <Select value={fieldId} onValueChange={setFieldId}>
                            <SelectTrigger><SelectValue placeholder="Select a field" /></SelectTrigger>
                            <SelectContent>
                                {(fields || []).map(f => (
                                    <SelectItem key={f.id} value={f.id}>
                                        {f.name}
                                        {f.sizeHectares ? ` · ${f.sizeHectares} ha` : ''}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div>
                        <FieldLabel>Crop</FieldLabel>
                        <Select value={cropId} onValueChange={setCropId}>
                            <SelectTrigger><SelectValue placeholder="Select a crop" /></SelectTrigger>
                            <SelectContent>
                                {(crops || []).map(c => (
                                    <SelectItem key={c.id} value={c.id}>
                                        {c.name}{c.variety ? ` · ${c.variety}` : ''}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div>
                        <FieldLabel>Planting date</FieldLabel>
                        <Input
                            type="date"
                            value={plantingDate}
                            onChange={e => setPlantingDate(e.target.value)}
                        />
                    </div>

                    <div>
                        <FieldLabel>Expected harvest date</FieldLabel>
                        <div className="flex items-end gap-2">
                            <div className="flex-1">
                                <Input
                                    type="date"
                                    value={effectiveHarvest || ''}
                                    onChange={e => setExpectedHarvestDate(e.target.value)}
                                />
                                {!expectedHarvestDate && autoHarvestDate && (
                                    <p className="text-[11px] text-muted-foreground mt-1">
                                        Auto from crop defaults. Edit to override.
                                    </p>
                                )}
                            </div>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={handleSuggest}
                                disabled={aiLoading || !cropId || !plantingDate}
                            >
                                {aiLoading
                                    ? <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                                    : <Sparkles className="h-4 w-4 mr-1" />}
                                AI Suggest
                            </Button>
                        </div>

                        {aiError && (
                            <p className="text-xs text-red-600 mt-2">{aiError}</p>
                        )}

                        {suggestion && (
                            <div className="mt-2 rounded-md border-l-4 border-blue-500 bg-blue-50 p-3 text-sm">
                                <div className="flex justify-between items-start gap-2">
                                    <div className="flex-1">
                                        <p className="font-semibold text-blue-900 flex items-center gap-1">
                                            <Sparkles className="h-3.5 w-3.5" /> AI suggestion
                                        </p>
                                        <p className="text-blue-900 mt-1 font-medium">
                                            {suggestedDateObj
                                                ? formatDate(suggestedDateObj)
                                                : suggestion.suggestedHarvestDate}
                                            {' '}· {suggestion.suggestedDaysToHarvest} days
                                        </p>
                                        {suggestion.rationale && (
                                            <p className="text-xs text-blue-700 mt-1">
                                                {suggestion.rationale}
                                            </p>
                                        )}
                                        <p className="text-[11px] text-blue-600 mt-1">
                                            Confidence: {suggestion.confidence} ·
                                            {' '}{suggestion.provider}/{suggestion.model}
                                        </p>
                                    </div>
                                    <Button size="sm" variant="outline" onClick={applySuggestion}>
                                        Use
                                    </Button>
                                </div>
                            </div>
                        )}
                    </div>

                    <div>
                        <FieldLabel>
                            Notes <span className="text-muted-foreground font-normal">(optional)</span>
                        </FieldLabel>
                        <Input
                            value={notes}
                            onChange={e => setNotes(e.target.value)}
                            placeholder="Any initial notes about this cycle"
                        />
                    </div>

                    {error && <p className="text-sm text-red-600">{error}</p>}
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={onClose} disabled={saving}>Cancel</Button>
                    <Button onClick={handleSave} disabled={saving}>
                        {saving ? 'Creating…' : 'Create Cycle'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}