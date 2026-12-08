import { Minus, Plus } from 'lucide-react';

export default function Stepper({ value, onChange, min = 1, max, step = 1, unit, label }) {
    const n = Number(value) || 0;
    const clamp = (v) => {
        const next = Number(v);
        if (!Number.isFinite(next)) return min;
        if (next < min) return min;
        if (max != null && next > max) return max;
        return next;
    };
    const dec = () => onChange(clamp(n - step));
    const inc = () => onChange(clamp(n + step));

    return (
        <div className="space-y-2">
            {label && <label className="text-sm font-medium">{label}</label>}
            <div className="flex items-stretch gap-2">
                <button
                    type="button"
                    onClick={dec}
                    aria-label="Decrease"
                    className="h-12 w-12 shrink-0 rounded-md border bg-white text-gray-700 flex items-center justify-center hover:bg-gray-50 active:scale-95 transition"
                >
                    <Minus className="h-4 w-4" />
                </button>
                <div className="relative flex-1">
                    <input
                        type="number"
                        inputMode="numeric"
                        className="w-full h-12 rounded-md border border-input bg-background px-3 pr-10 text-center text-lg font-semibold tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1"
                        value={value}
                        min={min}
                        max={max}
                        step={step}
                        onChange={(e) => onChange(e.target.value)}
                    />
                    {unit && (
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                            {unit}
                        </span>
                    )}
                </div>
                <button
                    type="button"
                    onClick={inc}
                    aria-label="Increase"
                    className="h-12 w-12 shrink-0 rounded-md border bg-white text-gray-700 flex items-center justify-center hover:bg-gray-50 active:scale-95 transition"
                >
                    <Plus className="h-4 w-4" />
                </button>
            </div>
            {max != null && (
                <p className="text-[11px] text-muted-foreground">
                    Available: <strong>{Number(max).toLocaleString()}</strong>
                </p>
            )}
        </div>
    );
}