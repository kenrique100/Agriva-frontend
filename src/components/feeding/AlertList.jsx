import { AlertCircle } from 'lucide-react';

export default function AlertList({ items, emptyText = "No alerts." }) {
    if (!items || items.length === 0) {
        return <p className="text-sm text-gray-500">{emptyText}</p>;
    }

    return (
        <div className="space-y-4">
            {items.map((item, i) => (
                <div key={i} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                            item.iconColor || 'bg-red-50 text-red-600'
                        }`}>
                            {item.icon || <AlertCircle className="h-4 w-4" />}
                        </div>
                        <div>
                            <p className="text-sm font-semibold text-gray-900">{item.name}</p>
                            <p className="text-xs text-gray-500">{item.sub}</p>
                        </div>
                    </div>
                    <span className="text-sm font-bold text-gray-900">{item.value}</span>
                </div>
            ))}
        </div>
    );
}