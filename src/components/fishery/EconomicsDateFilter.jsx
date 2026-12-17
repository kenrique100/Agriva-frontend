import { useState } from 'react';
import { Calendar } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { todayLocal } from '@/utils/dates';

const PRESETS = [
    { key: '7d',        label: 'Last 7 days' },
    { key: '30d',       label: 'Last 30 days' },
    { key: 'month',     label: 'This month' },
    { key: 'lastmonth', label: 'Last month' },
    { key: 'custom',    label: 'Custom' },
];

function ymd(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function daysAgo(n) {
    const d = new Date();
    d.setDate(d.getDate() - n);
    return ymd(d);
}

function computeRange(preset) {
    const today = todayLocal();
    if (preset === '7d')  return { from: daysAgo(7),  to: today };
    if (preset === '30d') return { from: daysAgo(30), to: today };
    if (preset === 'month') {
        const d = new Date();
        return { from: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`, to: today };
    }
    if (preset === 'lastmonth') {
        const d = new Date();
        const firstPrev = new Date(d.getFullYear(), d.getMonth() - 1, 1);
        const lastPrev = new Date(d.getFullYear(), d.getMonth(), 0);
        return { from: ymd(firstPrev), to: ymd(lastPrev) };
    }
    return null;
}

/**
 * @param {object} props
 * @param {string} props.from
 * @param {string} props.to
 * @param {Function} props.onChange — ({ from, to }) => void
 * @param {boolean} [props.disabled]
 */
export default function EconomicsDateFilter({ from, to, onChange, disabled = false }) {
    const [preset, setPreset] = useState('30d');

    const handlePreset = (key) => {
        setPreset(key);
        if (key !== 'custom') {
            const r = computeRange(key);
            if (r) onChange(r);
        }
    };

    const handleFrom = (v) => {
        setPreset('custom');
        onChange({ from: v, to });
    };
    const handleTo = (v) => {
        setPreset('custom');
        onChange({ from, to: v });
    };

    const invalid = !!(from && to && from > to);

    return (
        <div className="rounded-xl border bg-white p-4 shadow-sm space-y-3">
            <div className="flex gap-2 flex-wrap" role="group" aria-label="Date range preset">
                {PRESETS.map((p) => (
                    <button
                        key={p.key}
                        type="button"
                        disabled={disabled}
                        aria-pressed={preset === p.key}
                        onClick={() => handlePreset(p.key)}
                        className={`px-3 h-9 rounded-full border text-xs font-medium transition ${
                            preset === p.key
                                ? 'bg-primary-600 text-white border-primary-600'
                                : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                        } disabled:opacity-50 disabled:cursor-not-allowed`}
                    >
                        {p.label}
                    </button>
                ))}
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex-1 min-w-0">
                    <label className="block text-xs font-medium text-muted-foreground mb-1">From</label>
                    <div className="relative">
                        <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                            type="date"
                            className="pl-9"
                            value={from}
                            max={to || todayLocal()}
                            disabled={disabled}
                            onChange={(e) => handleFrom(e.target.value)}
                        />
                    </div>
                </div>
                <div className="flex-1 min-w-0">
                    <label className="block text-xs font-medium text-muted-foreground mb-1">To</label>
                    <div className="relative">
                        <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                            type="date"
                            className="pl-9"
                            value={to}
                            min={from}
                            max={todayLocal()}
                            disabled={disabled}
                            onChange={(e) => handleTo(e.target.value)}
                        />
                    </div>
                </div>
            </div>

            {invalid && (
                <p className="text-xs text-red-600">From must be on or before To.</p>
            )}
        </div>
    );
}