import { Badge } from "@/components/ui/badge";

const COLORS = {
    PENDING: 'bg-gray-100 text-gray-600 border-gray-200',
    IN_PROGRESS: 'bg-blue-100 text-blue-700 border-blue-200',
    STOPPED: 'bg-amber-100 text-amber-700 border-amber-200',
    SUBMITTED: 'bg-indigo-100 text-indigo-700 border-indigo-200',
    COMPLETED: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    UNCOMPLETED: 'bg-orange-100 text-orange-700 border-orange-200',
    CANCELLED: 'bg-gray-200 text-gray-500 border-gray-300',
};

export default function TaskStatusBadge({ status, isValidated }) {
    if (!status) return null;
    return (
        <div className="flex items-center gap-1">
            <Badge variant="outline" className={`text-xs font-semibold uppercase tracking-wide border ${COLORS[status] || ''}`}>
                {status.replace(/_/g, ' ')}
            </Badge>
            {isValidated && <Badge variant="outline" className="text-xs border-emerald-200 bg-emerald-50 text-emerald-700">✓</Badge>}
        </div>
    );
}