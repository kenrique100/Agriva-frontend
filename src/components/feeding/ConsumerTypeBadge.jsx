import { Badge } from '@/components/ui/badge';
import { Fish, Egg, Bird } from 'lucide-react';

const COLORS = {
    FISHERY:   { tone: 'bg-blue-100 text-blue-700 border-blue-200',     Icon: Fish },
    POULTRY:   { tone: 'bg-orange-100 text-orange-700 border-orange-200', Icon: Egg },
    LIVESTOCK: { tone: 'bg-purple-100 text-purple-700 border-purple-200', Icon: Bird },
    OTHER:     { tone: 'bg-slate-100 text-slate-700 border-slate-200',   Icon: Bird },
};

export default function ConsumerTypeBadge({ type, withIcon = false }) {
    if (!type) return null;
    const { tone, Icon } = COLORS[type] || COLORS.OTHER;
    return (
        <Badge
            variant="outline"
            className={`inline-flex items-center gap-1 text-xs font-semibold border ${tone}`}
        >
            {withIcon && <Icon className="h-3 w-3" />}
            {type}
        </Badge>
    );
}