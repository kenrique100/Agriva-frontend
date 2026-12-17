import {
    AlertCircle, CheckCircle2, Clock, Loader2, Sparkles,
    Ban, Factory, CheckCheck,
} from 'lucide-react';

const VARIANT = {
    PENDING:    { cls: 'bg-amber-50 text-amber-800 border-amber-200',       Icon: Loader2,      label: 'Pending',    spin: true },
    PROCESSING: { cls: 'bg-blue-50 text-blue-700 border-blue-200',          Icon: Loader2,      label: 'Processing', spin: true },
    GENERATED:  { cls: 'bg-blue-50 text-blue-700 border-blue-200',          Icon: Sparkles,     label: 'Generated' },
    VALIDATED:  { cls: 'bg-cyan-50 text-cyan-700 border-cyan-200',          Icon: CheckCircle2, label: 'Validated' },
    APPROVED:   { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', Icon: CheckCheck,   label: 'Approved' },
    REJECTED:   { cls: 'bg-gray-100 text-gray-600 border-gray-200',         Icon: Ban,          label: 'Rejected' },
    FAILED:     { cls: 'bg-red-50 text-red-700 border-red-200',             Icon: AlertCircle,  label: 'Failed' },
    PRODUCED:   { cls: 'bg-emerald-50 text-emerald-800 border-emerald-300', Icon: Factory,      label: 'Produced' },
};

const FALLBACK = { cls: 'bg-gray-100 text-gray-600 border-gray-200', Icon: Clock, label: 'Unknown' };

export default function AiForecastStatusBadge({ status, showLabel = true }) {
    const key = String(status || '').toUpperCase();
    const v = VARIANT[key] || FALLBACK;
    const Icon = v.Icon;
    return (
        <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${v.cls}`}>
            <Icon className={`h-3 w-3 ${v.spin ? 'animate-spin' : ''}`} />
            {showLabel && v.label}
        </span>
    );
}