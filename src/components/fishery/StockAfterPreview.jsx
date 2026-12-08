export default function StockAfterPreview({ current, delta }) {
    if (current == null) return null;
    const currentNum = Number(current) || 0;
    const deltaNum = Number(delta);
    if (!Number.isFinite(deltaNum) || deltaNum === 0) {
        return (
            <div className="rounded-md border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-700 flex justify-between">
                <span>Stock after:</span>
                <span className="font-semibold tabular-nums">{currentNum.toLocaleString()}</span>
            </div>
        );
    }
    const after = Math.max(0, currentNum + deltaNum);
    const positive = deltaNum > 0;
    return (
        <div className={`rounded-md border px-3 py-2 text-sm flex justify-between ${
            positive
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-amber-200 bg-amber-50 text-amber-900'
        }`}>
            <span>Stock after:</span>
            <span className="font-semibold tabular-nums">
                {after.toLocaleString()}{' '}
                <span className="font-normal opacity-80">
                    ({positive ? '+' : ''}{deltaNum.toLocaleString()})
                </span>
            </span>
        </div>
    );
}