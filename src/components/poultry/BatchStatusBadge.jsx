import { Badge } from '@/components/ui/badge';
import { CheckCircle2, XCircle, Skull } from 'lucide-react';

const STATUS_META = {
    ACTIVE: {
        classes: 'bg-emerald-100 text-emerald-700 border-emerald-200',
        Icon: CheckCircle2,
    },
    CLOSED: {
        classes: 'bg-slate-100 text-slate-700 border-slate-200',
        Icon: XCircle,
    },
    CULLED: {
        classes: 'bg-red-100 text-red-700 border-red-200',
        Icon: Skull,
    },
};

export default function BatchStatusBadge({ status }) {
    if (!status) return null;
    const meta = STATUS_META[status] || STATUS_META.CLOSED;
    const { classes, Icon } = meta;
    return (
        <Badge variant="outline" className={`inline-flex items-center gap-1 text-xs font-semibold border ${classes}`}>
            <Icon className="h-3 w-3" />
            {status}
        </Badge>
    );
}