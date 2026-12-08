import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';

const FILTERS = [
    { key: 'all',      label: 'All' },
    { key: 'attn',     label: 'Needs attention' },
    { key: 'active',   label: 'Active' },
    { key: 'inactive', label: 'Inactive' },
];

export default function PondFilters({
                                        filter,
                                        search,
                                        onFilterChange,
                                        onSearchChange,
                                    }) {
    return (
        <div className="flex flex-col md:flex-row md:items-center gap-3">
            <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                    className="pl-9"
                    placeholder="Search ponds by name or location…"
                    value={search}
                    onChange={(e) => onSearchChange(e.target.value)}
                    aria-label="Search ponds"
                />
            </div>
            <div className="flex gap-2 flex-wrap" role="group" aria-label="Filter ponds">
                {FILTERS.map(({ key, label }) => (
                    <button
                        key={key}
                        type="button"
                        aria-pressed={filter === key}
                        onClick={() => onFilterChange(key)}
                        className={`px-3 h-9 rounded-full border text-xs font-medium transition ${
                            filter === key
                                ? 'bg-primary-600 text-white border-primary-600'
                                : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                        }`}
                    >
                        {label}
                    </button>
                ))}
            </div>
        </div>
    );
}