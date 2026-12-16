import { useEffect, useRef, useState } from 'react';
import api from '@/services/api';
import { extractErrorMessage } from '@/utils/formatters';
import { Button } from '@/components/ui/button';
import { DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { AlertCircle, Droplet } from 'lucide-react';
import RecordSheet from './RecordSheet';
import ChipPicker from './ChipPicker';

const SESSION_OPTIONS = [
    { value: 'MORNING',   label: 'Morning' },
    { value: 'AFTERNOON', label: 'Afternoon' },
    { value: 'EVENING',   label: 'Evening' },
    { value: 'NIGHT',     label: 'Night' },
];

const SOURCE_OPTIONS = [
    { value: 'MANUAL', label: 'Manual' },
    { value: 'SENSOR', label: 'Sensor' },
    { value: 'WELL',   label: 'Well' },
    { value: 'RIVER',  label: 'River' },
    { value: 'LAKE',   label: 'Lake' },
    { value: 'TAP',    label: 'Tap' },
    { value: 'RAIN',   label: 'Rain' },
    { value: 'OTHER',  label: 'Other' },
];

// Short labels — safe inside a 2-col grid at 320px.
const MEASUREMENTS = [
    { key: 'temperatureC',       label: 'Temp',  unit: '°C'   },
    { key: 'dissolvedOxygenMgL', label: 'DO',    unit: 'mg/L' },
    { key: 'ph',                 label: 'pH',    unit: ''     },
    { key: 'ammoniaMgL',         label: 'NH₃',   unit: 'mg/L' },
    { key: 'nitriteMgL',         label: 'NO₂',   unit: 'mg/L' },
    { key: 'nitrateMgL',         label: 'NO₃',   unit: 'mg/L' },
    { key: 'alkalinityMgL',      label: 'Alk.',  unit: 'mg/L' },
    { key: 'hardnessMgL',        label: 'Hard.', unit: 'mg/L' },
    { key: 'salinityPpt',        label: 'Sal.',  unit: 'ppt'  },
    { key: 'turbidityNtu',       label: 'Turb.', unit: 'NTU'  },
];

function nowLocalDateTime() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function WaterReadingForm({ open, onClose, onSaved, pondId, pondName }) {
    const [measuredAt, setMeasuredAt] = useState(nowLocalDateTime());
    const [session, setSession] = useState('MORNING');
    const [source, setSource] = useState('MANUAL');
    const [values, setValues] = useState({});
    const [notes, setNotes] = useState('');
    const [error, setError] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    const wasOpenRef = useRef(false);
    useEffect(() => {
        if (open && !wasOpenRef.current) {
            setMeasuredAt(nowLocalDateTime());
            setSession('MORNING');
            setSource('MANUAL');
            setValues({});
            setNotes('');
            setError(null);
        }
        wasOpenRef.current = open;
    }, [open]);

    const setValue = (key, v) => setValues((prev) => ({ ...prev, [key]: v }));

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (submitting) return;
        setError(null);

        if (!measuredAt) return setError({ message: 'Measurement time is required.' });
        const measuredDate = new Date(measuredAt);
        if (Number.isNaN(measuredDate.getTime())) return setError({ message: 'Invalid measurement time.' });
        if (measuredDate > new Date()) return setError({ message: 'Measurement time cannot be in the future.' });

        const entries = Object.entries(values).filter(([, v]) => v !== '' && v != null);
        if (entries.length === 0) {
            return setError({ message: 'Enter at least one measurement value.' });
        }

        const payload = {
            measuredAt: `${measuredAt}:00`,
            session,
            source,
            notes: notes.trim() || undefined,
        };

        for (const [key, raw] of entries) {
            const n = Number(raw);
            if (!Number.isFinite(n)) return setError({ message: `Invalid numeric value for ${key}.` });
            if (n < 0) return setError({ message: `Values cannot be negative (${key}).` });
            payload[key] = n;
        }

        setSubmitting(true);
        try {
            const res = await api.post(`/fishery/ponds/${pondId}/water/readings`, payload);
            onSaved?.(res.data);
        } catch (err) {
            setError({ message: extractErrorMessage(err, 'Failed to record reading.') });
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <RecordSheet
            open={open}
            onOpenChange={(o) => !submitting && !o && onClose()}
            title={`Record Water Reading — ${pondName || ''}`}
            description="Log water quality parameters for this pond."
        >
            <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                    <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800 flex items-start gap-2">
                        <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                        <span>{error.message}</span>
                    </div>
                )}

                <div className="space-y-2">
                    <label className="text-sm font-medium">Measured at</label>
                    <Input
                        type="datetime-local"
                        required
                        value={measuredAt}
                        onChange={(e) => setMeasuredAt(e.target.value)}
                        max={nowLocalDateTime()}
                        className="w-full"
                    />
                </div>

                <ChipPicker
                    label="Session"
                    columns={2}
                    options={SESSION_OPTIONS}
                    value={session}
                    onChange={setSession}
                />

                <ChipPicker
                    label="Source"
                    columns={2}
                    options={SOURCE_OPTIONS}
                    value={source}
                    onChange={setSource}
                />

                <div className="space-y-2">
                    <label className="text-sm font-medium">Measurements</label>
                    <p className="text-xs text-muted-foreground">
                        Enter any parameters you measured. Leave the rest blank.
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-3">
                        {MEASUREMENTS.map((m) => (
                            <div key={m.key} className="space-y-1 min-w-0">
                                <label
                                    className="block text-[11px] sm:text-xs text-muted-foreground truncate"
                                    title={`${m.label}${m.unit ? ` (${m.unit})` : ''}`}
                                >
                                    {m.label}{m.unit ? ` (${m.unit})` : ''}
                                </label>
                                <Input
                                    type="number"
                                    step="any"
                                    min="0"
                                    inputMode="decimal"
                                    value={values[m.key] ?? ''}
                                    onChange={(e) => setValue(m.key, e.target.value)}
                                    placeholder="—"
                                    className="h-9 sm:h-10 px-2 sm:px-3"
                                />
                            </div>
                        ))}
                    </div>
                </div>

                <div className="space-y-2">
                    <label className="text-sm font-medium">
                        Notes <span className="text-muted-foreground font-normal">optional</span>
                    </label>
                    <Input
                        type="text"
                        maxLength={500}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Observations, weather, etc."
                    />
                </div>

                <DialogFooter className="pt-2">
                    <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
                        Cancel
                    </Button>
                    <Button type="submit" disabled={submitting} className="min-h-[50px] flex-1 sm:flex-none">
                        <Droplet className="h-4 w-4 mr-1" />
                        {submitting ? 'Recording…' : 'Record Reading'}
                    </Button>
                </DialogFooter>
            </form>
        </RecordSheet>
    );
}