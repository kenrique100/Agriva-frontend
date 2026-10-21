import { Badge } from "@/components/ui/badge";

const COLORS = {
    PENDING: 'bg-amber-100 text-amber-700 border-amber-200',
    PROCESSED: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    FAILED: 'bg-red-100 text-red-700 border-red-200',
    CANCELLED: 'bg-gray-100 text-gray-600 border-gray-200',
};

export default function SalaryStatusBadge({ status }) {
    if (!status) return null;
    return (
        <Badge variant="outline" className={`text-xs font-semibold uppercase tracking-wide border ${COLORS[status] || ''}`}>
            {status}
        </Badge>
    );
}