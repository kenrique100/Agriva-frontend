import { CheckCircle2, AlertCircle, Clock, PauseCircle } from 'lucide-react';
import { STATUS_LABEL } from '@/utils/fisheryStatus';

const VARIANT = {
    healthy:       { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', Icon: CheckCircle2 },
    needsSampling: { cls: 'bg-amber-50 text-amber-800 border-amber-200',      Icon: Clock },
    withdrawal:    { cls: 'bg-red-50 text-red-700 border-red-200',            Icon: AlertCircle },
    inactive:      { cls: 'bg-gray-100 text-gray-600 border-gray-200',        Icon: PauseCircle },
};

export default function StatusChip({ status, label }) {
    const v = VARIANT[status] || VARIANT.inactive;
    const Icon = v.Icon;
    return (
        <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${v.cls}`}>
            <Icon className="h-3 w-3" />
            {label || STATUS_LABEL[status] || 'Unknown'}
        </span>
    );
}