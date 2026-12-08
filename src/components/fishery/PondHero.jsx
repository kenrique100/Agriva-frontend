import { MapPin, Ruler, Layers3, Waves, Edit, Trash2, MoreHorizontal, AlertTriangle, Clock, Fish } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import StatusChip from './StatusChip';
import { deriveFisheryStatus } from '@/utils/fisheryStatus';
import { daysBetween, todayLocal } from '@/utils/dates';
import { SAMPLE_STALE_DAYS } from '@/utils/fisheryStatus';

const fmtNum = (v) => (v == null ? '—' : Number(v).toLocaleString(undefined, { maximumFractionDigits: 2 }));

export default function PondHero({
                                     pond,
                                     isMaster,
                                     withdrawal,
                                     onEdit,
                                     onDelete,
                                     onToggleActive,
                                 }) {
    if (!pond) return null;
    const status = deriveFisheryStatus(pond);
    const pondTypeName = pond.pondTypeInfo?.displayName || pond.pondType || null;
    const stockQty = Number(pond.stock?.totalQuantity || 0);
    const biomassKg = (stockQty && pond.stock?.averageWeightG)
        ? (stockQty * Number(pond.stock.averageWeightG)) / 1000
        : null;

    // Alert banner logic
    let alert = null;
    if (withdrawal?.inWithdrawal) {
        alert = {
            tone: 'red',
            icon: AlertTriangle,
            text: `Withdrawal active — do not harvest or sell until ${new Date(withdrawal.endsOn).toLocaleDateString()}.`,
        };
    } else if (!pond.active) {
        alert = { tone: 'gray', icon: Clock, text: 'Pond is inactive. Reactivate before feeding or recording mortality.' };
    } else if (stockQty === 0) {
        alert = { tone: 'blue', icon: Fish, text: 'No fish in this pond yet — add stock from the Stock tab.' };
    } else if (pond.lastSampleAt) {
        const age = daysBetween(pond.lastSampleAt, todayLocal());
        if (age != null && age >= SAMPLE_STALE_DAYS) {
            alert = { tone: 'amber', icon: Clock, text: `Last sample was ${age} days ago — record a new sample to keep weights accurate.` };
        }
    }

    const alertStyles = {
        red:  'border-red-200 bg-red-50 text-red-900',
        amber:'border-amber-200 bg-amber-50 text-amber-900',
        blue: 'border-blue-200 bg-blue-50 text-blue-900',
        gray: 'border-gray-200 bg-gray-100 text-gray-800',
    };

    return (
        <div className="space-y-3">
            <div className="relative bg-gradient-to-br from-emerald-50 via-emerald-50 to-sky-50 rounded-2xl border shadow-sm p-6">
                <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2 flex-wrap">
                            <Waves className="h-6 w-6 text-blue-600" />
                            <h1 className="text-2xl font-bold tracking-tight text-gray-900">{pond.name}</h1>
                            <StatusChip status={status} />
                        </div>
                        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
                            <span className="inline-flex items-center gap-1">
                                <MapPin className="h-4 w-4" />
                                {pond.location || 'No location set'}
                            </span>
                            {pondTypeName && (
                                <span className="inline-flex items-center gap-1">
                                    <Waves className="h-4 w-4" /> {pondTypeName}
                                </span>
                            )}
                            {pond.surfaceAreaM2 != null && (
                                <span className="inline-flex items-center gap-1">
                                    <Layers3 className="h-4 w-4" /> {fmtNum(pond.surfaceAreaM2)} m²
                                </span>
                            )}
                            {pond.depthM != null && (
                                <span className="inline-flex items-center gap-1">
                                    <Ruler className="h-4 w-4" /> {fmtNum(pond.depthM)} m deep
                                </span>
                            )}
                        </div>
                    </div>
                    {isMaster && (
                        <div className="flex items-center gap-2">
                            <Button variant="outline" size="sm" onClick={onEdit}>
                                <Edit className="h-4 w-4 mr-1" /> Edit
                            </Button>
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="outline" size="icon" aria-label="More actions">
                                        <MoreHorizontal className="h-4 w-4" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                    <DropdownMenuItem onClick={onToggleActive}>
                                        {pond.active ? 'Deactivate pond' : 'Activate pond'}
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem onClick={onDelete} className="text-red-600">
                                        <Trash2 className="h-4 w-4 mr-2" /> Delete pond
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </div>
                    )}
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-5">
                    <Stat label="Fish" value={fmtNum(stockQty)} />
                    <Stat label="Avg weight"
                          value={pond.stock?.averageWeightG != null ? `${fmtNum(pond.stock.averageWeightG)} g` : '—'} />
                    <Stat label="Biomass" value={biomassKg != null ? `${fmtNum(biomassKg)} kg` : '—'} />
                    <Stat label="Species" value={(pond.stock?.species || []).join(', ') || '—'} small />
                </div>
            </div>

            {alert && (
                <div className={`rounded-lg border px-4 py-3 text-sm flex items-start gap-2 ${alertStyles[alert.tone]}`}>
                    <alert.icon className="h-4 w-4 mt-0.5 shrink-0" />
                    <span>{alert.text}</span>
                </div>
            )}
        </div>
    );
}

function Stat({ label, value, small }) {
    return (
        <div className="bg-white/60 rounded-lg px-3 py-2 border border-white/80">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{label}</p>
            <p className={`font-semibold ${small ? 'text-sm' : 'text-base'} tabular-nums truncate`} title={value}>
                {value}
            </p>
        </div>
    );
}