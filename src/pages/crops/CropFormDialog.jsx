import { useState, useEffect, useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sparkles, Loader2 } from 'lucide-react';
import api from '@/services/api';
import { extractErrorMessage } from '@/utils/formatters';
import { getCropNames, getVarietiesForCrop, isCommonCrop, CUSTOM_OPTION } from '@/data/cropCatalog';
import { useDaysToHarvestSuggestion } from '@/hooks/useCrops';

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

export default function CropFormDialog({ open, crop, onClose, onSaved }) {
    const isEdit = !!crop;

    const [name, setName] = useState('');
    const [customName, setCustomName] = useState('');
    const [variety, setVariety] = useState('');
    const [customVariety, setCustomVariety] = useState('');
    const [days, setDays] = useState('');
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    const {
        suggestion, loading: aiLoading, error: aiError,
        fetchSuggestion, reset: resetAi,
    } = useDaysToHarvestSuggestion();

    const cropNames = useMemo(() => getCropNames(), []);
    const varietyOptions = useMemo(
        () => (name && name !== CUSTOM_OPTION ? getVarietiesForCrop(name) : []),
        [name]
    );

    // Hydrate for edit
    useEffect(() => {
        if (!open) return;
        resetAi();
        setError('');
        if (isEdit) {
            const existingName = crop.name || '';
            const isCommon = isCommonCrop(existingName);
            setName(isCommon ? existingName : CUSTOM_OPTION);
            setCustomName(isCommon ? '' : existingName);
            setVariety(crop.variety || '');
            setCustomVariety('');
            setDays(crop.expectedDaysToHarvest != null ? String(crop.expectedDaysToHarvest) : '');
        } else {
            setName('');
            setCustomName('');
            setVariety('');
            setCustomVariety('');
            setDays('');
        }
    }, [open, crop, isEdit, resetAi]);

    useEffect(() => {
        if (!name) return;
        // If the currently selected variety is not in the new options and isn't custom, clear it.
        if (variety && variety !== CUSTOM_OPTION && !varietyOptions.includes(variety)) {
            setVariety('');
            setCustomVariety('');
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [name]);

    const effectiveName = name === CUSTOM_OPTION ? customName.trim() : name;
    const effectiveVariety = variety === CUSTOM_OPTION ? customVariety.trim() : variety;

    const handleSuggest = async () => {
        if (!effectiveName) {
            setError('Pick a crop name first');
            return;
        }
        setError('');
        resetAi();
        await fetchSuggestion({
            cropName: effectiveName,
            variety: effectiveVariety || undefined,
            cropId: isEdit ? crop.id : undefined,
        });
    };

    const applySuggestion = () => {
        if (suggestion?.suggestedDaysToHarvest) {
            setDays(String(suggestion.suggestedDaysToHarvest));
        }
    };

    const handleSave = async () => {
        setError('');
        if (!effectiveName) { setError('Crop name is required'); return; }
        const daysNum = parseInt(days, 10);
        if (!Number.isFinite(daysNum) || daysNum <= 0) {
            setError('Expected days to harvest must be a positive number');
            return;
        }
        setSaving(true);
        try {
            const body = {
                name: effectiveName,
                variety: effectiveVariety || undefined,
                expectedDaysToHarvest: daysNum,
            };
            if (isEdit) {
                await api.put(`/crops/catalog/${crop.id}`, body);
            } else {
                await api.post('/crops/catalog', body);
            }
            onSaved?.();
        } catch (err) {
            setError(extractErrorMessage(err, 'Failed to save crop'));
        } finally {
            setSaving(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="max-w-lg">
                <DialogHeader>
                    <DialogTitle>{isEdit ? 'Edit Crop' : 'Add Crop'}</DialogTitle>
                    <DialogDescription>
                        Pick a common crop name and variety. Let AI suggest the days to harvest,
                        or type your own before saving.
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 py-2">
                    {/* Crop name */}
                    <div>
                        <FieldLabel>Crop name</FieldLabel>
                        <Select value={name} onValueChange={setName}>
                            <SelectTrigger><SelectValue placeholder="Select a crop" /></SelectTrigger>
                            <SelectContent>
                                {cropNames.map(n => (
                                    <SelectItem key={n} value={n}>{n}</SelectItem>
                                ))}
                                <SelectItem value={CUSTOM_OPTION}>Other (custom)</SelectItem>
                            </SelectContent>
                        </Select>
                        {name === CUSTOM_OPTION && (
                            <Input
                                className="mt-2"
                                placeholder="Enter custom crop name"
                                value={customName}
                                onChange={e => setCustomName(e.target.value)}
                            />
                        )}
                    </div>

                    {/* Variety */}
                    <div>
                        <FieldLabel>Variety</FieldLabel>
                        {name === CUSTOM_OPTION ? (
                            <Input
                                placeholder="Enter variety"
                                value={customVariety}
                                onChange={e => setCustomVariety(e.target.value)}
                            />
                        ) : (
                            <>
                                <Select value={variety} onValueChange={setVariety} disabled={!name}>
                                    <SelectTrigger>
                                        <SelectValue placeholder={
                                            name ? 'Select a variety' : 'Pick a crop first'
                                        } />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {varietyOptions.map(v => (
                                            <SelectItem key={v} value={v}>{v}</SelectItem>
                                        ))}
                                        <SelectItem value={CUSTOM_OPTION}>Other (custom)</SelectItem>
                                    </SelectContent>
                                </Select>
                                {variety === CUSTOM_OPTION && (
                                    <Input
                                        className="mt-2"
                                        placeholder="Enter custom variety"
                                        value={customVariety}
                                        onChange={e => setCustomVariety(e.target.value)}
                                    />
                                )}
                            </>
                        )}
                    </div>

                    {/* Expected days to harvest + AI suggestion */}
                    <div>
                        <div className="flex items-end gap-2">
                            <div className="flex-1">
                                <FieldLabel>Expected days to harvest</FieldLabel>
                                <Input
                                    type="number"
                                    min="1"
                                    max="3650"
                                    value={days}
                                    onChange={e => setDays(e.target.value)}
                                    placeholder="e.g. 120"
                                />
                            </div>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={handleSuggest}
                                disabled={aiLoading || !effectiveName}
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
                                            {suggestion.suggestedDaysToHarvest} days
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

                    {error && <p className="text-sm text-red-600">{error}</p>}
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={onClose} disabled={saving}>Cancel</Button>
                    <Button onClick={handleSave} disabled={saving}>
                        {saving ? 'Saving…' : isEdit ? 'Save Changes' : 'Create Crop'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}