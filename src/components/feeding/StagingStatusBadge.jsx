import { Badge } from '@/components/ui/badge';
import {
    Clock, RefreshCw, CheckCircle2, XCircle,
} from 'lucide-react';

const META = {
    PENDING: {
        tone: 'bg-slate-100 text-slate-700 border-slate-200',
        Icon: Clock,
    },
    RETRYING: {
        tone: 'bg-amber-100 text-amber-700 border-amber-200',
        Icon: RefreshCw,
    },
    MOVED: {
        tone: 'bg-emerald-100 text-emerald-700 border-emerald-200',
        Icon: CheckCircle2,
    },
    FAILED: {
        tone: 'bg-red-100 text-red-700 border-red-200',
        Icon: XCircle,
    },
};

export default function StagingStatusBadge({ status }) {
    if (!status) return null;
    const meta = META[status] || META.PENDING;
    const { tone, Icon } = meta;
    return (
        <Badge
            variant="outline"
            className={`inline-flex items-center gap-1 text-xs font-semibold border ${tone}`}
        >
            <Icon className="h-3 w-3" />
            {status}
        </Badge>
    );
}