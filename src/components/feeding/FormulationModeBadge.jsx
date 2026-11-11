import { Badge } from '@/components/ui/badge';
import { Calculator, ListChecks } from 'lucide-react';

/**
 * Visual distinction for the two formulation modes.
 * - ALGORITHM: violet (calculator-driven, template-based)
 * - CUSTOM:    slate   (hand-picked lines)
 */
export default function FormulationModeBadge({ mode }) {
    if (!mode) return null;

    const isAlgorithm = mode === 'ALGORITHM';
    const Icon = isAlgorithm ? Calculator : ListChecks;
    const tone = isAlgorithm
        ? 'bg-violet-100 text-violet-700 border-violet-200'
        : 'bg-slate-100 text-slate-700 border-slate-200';

    return (
        <Badge
            variant="outline"
            className={`inline-flex items-center gap-1 text-xs font-semibold border ${tone}`}
        >
            <Icon className="h-3 w-3" />
            {mode}
        </Badge>
    );
}