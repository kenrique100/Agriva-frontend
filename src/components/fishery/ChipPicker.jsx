/**
 * Reusable single-select chip group.
 * @param {Array<{ value: string|number, label: string, subLabel?: string }>} options
 */
export default function ChipPicker({ options, value, onChange, label, columns = 2 }) {
    return (
        <div className="space-y-2">
            {label && <label className="text-sm font-medium">{label}</label>}
            <div className={`grid gap-2`} style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
                {options.map((opt) => {
                    const selected = String(opt.value) === String(value);
                    return (
                        <button
                            key={opt.value}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => onChange(opt.value)}
                            className={`flex flex-col items-start px-3 py-2 rounded-lg border text-left text-sm font-medium transition ${
                                selected
                                    ? 'bg-primary-50 border-primary-500 text-primary-900'
                                    : 'bg-white border-gray-200 text-gray-700 hover:border-gray-300 hover:bg-gray-50'
                            }`}
                        >
                            <span className="truncate w-full">{opt.label}</span>
                            {opt.subLabel && (
                                <span className="text-[11px] text-muted-foreground font-normal truncate w-full">
                                    {opt.subLabel}
                                </span>
                            )}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}