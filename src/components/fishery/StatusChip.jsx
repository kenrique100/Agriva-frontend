import { CheckCircle2, AlertCircle, Clock, PauseCircle } from 'lucide-react';
import { STATUS_LABEL } from '@/utils/fisheryStatus';

const VARIANT = {
    healthy:       { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', Icon: CheckCircle2 },
    needsSampling: { cls: 'bg-amber-50 text-amber-800 border-amber-200',      Icon: Clock },
    withdrawal:    { cls: 'bg-red-50 text-red-700 border-red-200',            Icon: AlertCircle },
    inactive:      { cls: 'bg-gray-100 text-gray-600 border-gray-200',        Icon: PauseCircle },
    optimal:       { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', Icon: CheckCircle2 },
    warning:       { cls: 'bg-amber-50 text-amber-800 border-amber-200',      Icon: AlertCircle },
    critical:      { cls: 'bg-red-50 text-red-700 border-red-200',            Icon: AlertCircle },
    unknown:       { cls: 'bg-gray-100 text-gray-600 border-gray-200',        Icon: PauseCircle },
};

const WATER_LABEL = {
    optimal:  'Optimal',
    warning:  'Warning',
    critical: 'Critical',
    unknown:  'Unknown',
};

export default function StatusChip({ status, label }) {
    const key = status ? String(status).toLowerCase() : 'inactive';
    const v = VARIANT[key] || VARIANT.inactive;
    const Icon = v.Icon;
    const text = label || STATUS_LABEL[key] || WATER_LABEL[key] || 'Unknown';
    return (
        <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${v.cls}`}>
            <Icon className="h-3 w-3" />
            {text}
        </span>
    );
}