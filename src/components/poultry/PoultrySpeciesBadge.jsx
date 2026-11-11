import { Badge } from '@/components/ui/badge';

const SPECIES_COLORS = {
    BROILER:  'bg-orange-100 text-orange-700 border-orange-200',
    LAYER:    'bg-amber-100 text-amber-700 border-amber-200',
    COCKEREL: 'bg-red-100 text-red-700 border-red-200',
    TURKEY:   'bg-rose-100 text-rose-700 border-rose-200',
    DUCK:     'bg-blue-100 text-blue-700 border-blue-200',
    OTHER:    'bg-slate-100 text-slate-700 border-slate-200',
};

export default function PoultrySpeciesBadge({ species }) {
    if (!species) return null;
    const tone = SPECIES_COLORS[species] || SPECIES_COLORS.OTHER;
    return (
        <Badge variant="outline" className={`text-xs font-semibold border ${tone}`}>
            {species}
        </Badge>
    );
}