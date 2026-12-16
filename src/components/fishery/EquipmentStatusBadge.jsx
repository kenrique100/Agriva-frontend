import { AlertTriangle, CheckCircle2, Clock, MinusCircle } from 'lucide-react';

export const SERVICE_DUE_DAYS = 30;

/** Days from today until nextServiceOn. Negative = overdue. null = no date. */
export function daysUntilService(nextServiceOn) {
    if (!nextServiceOn) return null;
    const dateStr = typeof nextServiceOn === 'string' ? nextServiceOn.slice(0, 10) : null;
    if (!dateStr) return null;
    const target = new Date(`${dateStr}T00:00:00`);
    if (Number.isNaN(target.getTime())) return null;
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.round((target - today) / 86400000);
}

/** @returns {'OVERDUE'|'DUE_SOON'|'OK'|'NO_DATE'} */
export function getServiceState(nextServiceOn) {
    const days = daysUntilService(nextServiceOn);
    if (days == null) return 'NO_DATE';
    if (days < 0) return 'OVERDUE';
    if (days <= SERVICE_DUE_DAYS) return 'DUE_SOON';
    return 'OK';
}

const VARIANT = {
    OVERDUE:  { cls: 'bg-red-50 text-red-700 border-red-200',           Icon: AlertTriangle, label: 'Overdue' },
    DUE_SOON: { cls: 'bg-amber-50 text-amber-800 border-amber-200',     Icon: Clock,         label: 'Due soon' },
    OK:       { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', Icon: CheckCircle2, label: 'On track' },
    NO_DATE:  { cls: 'bg-gray-100 text-gray-600 border-gray-200',        Icon: MinusCircle,   label: 'No date' },
};

export default function EquipmentStatusBadge({ nextServiceOn, showLabel = true }) {
    const state = getServiceState(nextServiceOn);
    const v = VARIANT[state];
    const Icon = v.Icon;
    return (
        <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${v.cls}`}>
            <Icon className="h-3 w-3" />
            {showLabel && v.label}
        </span>
    );
}