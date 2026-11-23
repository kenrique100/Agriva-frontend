export default function MiniBarList({ items = [], max, className = '' }) {
    const top = max ?? Math.max(...items.map((i) => Number(i.value) || 0), 1);
    if (!items.length) return <p className="text-xs text-gray-400">No data.</p>;
    return (
        <ul className={`space-y-3 ${className}`}>
            {items.map((it, i) => (
                <li key={i}>
                    <div className="flex justify-between items-center text-xs mb-1">
                        <span className="truncate pr-2 text-gray-700 font-medium">{it.label}</span>
                        <span className="shrink-0 font-semibold text-gray-900 tabular-nums">{it.display ?? it.value}</span>
                    </div>
                    <div className="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full rounded-full"
                             style={{ width: `${Math.min(100, ((Number(it.value) || 0) / top) * 100)}%`, background: it.color }} />
                    </div>
                </li>
            ))}
        </ul>
    );
}