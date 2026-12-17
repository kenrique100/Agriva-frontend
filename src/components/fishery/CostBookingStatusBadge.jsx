import { AlertCircle, CheckCircle2, Clock } from 'lucide-react';

const VARIANT = {
    UNBOOKED: { cls: 'bg-amber-50 text-amber-800 border-amber-200',   Icon: Clock,        label: 'Unbooked' },
    BOOKED:   { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', Icon: CheckCircle2, label: 'Booked' },
    FAILED:   { cls: 'bg-red-50 text-red-700 border-red-200',         Icon: AlertCircle,  label: 'Failed' },
};

export default function CostBookingStatusBadge({ status }) {
    const v = VARIANT[String(status || '').toUpperCase()] || VARIANT.UNBOOKED;
    const Icon = v.Icon;
    return (
        <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${v.cls}`}>
            <Icon className="h-3 w-3" />
            {v.label}
        </span>
    );
}