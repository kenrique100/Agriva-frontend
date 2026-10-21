import { Badge } from "@/components/ui/badge";

const COLORS = {
    ACTIVE: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    INACTIVE: 'bg-gray-100 text-gray-600 border-gray-200',
    ON_LEAVE: 'bg-amber-100 text-amber-700 border-amber-200',
    SUSPENDED: 'bg-red-100 text-red-700 border-red-200',
    TERMINATED: 'bg-red-800 text-white border-red-800',
};

export default function PersonnelStatusBadge({ status }) {
    if (!status) return null;
    return (
        <Badge variant="outline" className={`text-xs font-semibold uppercase tracking-wide border ${COLORS[status] || ''}`}>
            {status.replace(/_/g, ' ')}
        </Badge>
    );
}