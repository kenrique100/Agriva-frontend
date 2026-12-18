import { MapPin, Ruler, Layers3, Waves, Edit, Trash2, MoreHorizontal, AlertTriangle, Clock, Fish, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import StatusChip from './StatusChip';
import { deriveFisheryStatus, SAMPLE_STALE_DAYS } from '@/utils/fisheryStatus';
import { daysBetween, todayLocal } from '@/utils/dates';

const fmtNum = (value) => value == null ? '—' : Number(value).toLocaleString(undefined, { maximumFractionDigits: 2 });

export default function PondHero({ pond, isMaster, withdrawal, onEdit, onDelete, onToggleActive }) {
    if (!pond) return null;
    const status = deriveFisheryStatus(pond);
    const pondTypeName = pond.pondTypeInfo?.displayName || pond.pondType || 'Pond';
    const stockQty = Number(pond.stock?.totalQuantity || 0);
    const averageWeight = pond.stock?.averageWeightG;
    const biomassKg = stockQty > 0 && averageWeight != null ? (stockQty * Number(averageWeight)) / 1000 : null;
    const species = (pond.stock?.species || []).filter(Boolean);

    let alert = null;
    if (withdrawal?.inWithdrawal) {
        alert = { tone: 'red', icon: AlertTriangle, title: 'Withdrawal period active', text: `Do not harvest or sell fish until ${new Date(withdrawal.endsOn).toLocaleDateString()}.` };
    } else if (!pond.active) {
        alert = { tone: 'slate', icon: Clock, title: 'Pond is inactive', text: 'Reactivate this pond before recording new operations.' };
    } else if (stockQty === 0) {
        alert = { tone: 'blue', icon: Fish, title: 'No fish in this pond', text: 'Add an initial stock to start tracking pond performance.' };
    } else if (pond.lastSampleAt) {
        const age = daysBetween(pond.lastSampleAt, todayLocal());
        if (age != null && age >= SAMPLE_STALE_DAYS) alert = { tone: 'amber', icon: Clock, title: 'Growth sample is overdue', text: `The last growth sample was ${age} days ago. Record a new sample to keep biomass estimates current.` };
    }

    const alertTone = {
        red: 'border-red-200 bg-red-50 text-red-900',
        amber: 'border-amber-200 bg-amber-50 text-amber-900',
        blue: 'border-sky-200 bg-sky-50 text-sky-900',
        slate: 'border-slate-200 bg-slate-50 text-slate-800',
    };

    return (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="bg-gradient-to-br from-emerald-50 via-white to-sky-50 px-4 py-5 sm:px-6 sm:py-6">
                <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2.5">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800"><Waves className="h-5 w-5" /></span>
                            <div className="min-w-0">
                                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-emerald-800">Fishery · Pond overview</p>
                                <h1 className="mt-0.5 break-words text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">{pond.name}</h1>
                            </div>
                            <StatusChip status={status} />
                        </div>
                        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-600">
                            <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4 text-slate-400" />{pond.location || 'Location not set'}</span>
                            <span className="inline-flex items-center gap-1.5"><Waves className="h-4 w-4 text-slate-400" />{pondTypeName}</span>
                            {pond.surfaceAreaM2 != null && <span className="inline-flex items-center gap-1.5"><Layers3 className="h-4 w-4 text-slate-400" />{fmtNum(pond.surfaceAreaM2)} m²</span>}
                            {pond.depthM != null && <span className="inline-flex items-center gap-1.5"><Ruler className="h-4 w-4 text-slate-400" />{fmtNum(pond.depthM)} m depth</span>}
                        </div>
                    </div>
                    {isMaster && (
                        <div className="flex w-full shrink-0 gap-2 sm:w-auto">
                            <Button variant="outline" onClick={onEdit} className="min-h-11 flex-1 border-slate-300 bg-white sm:flex-none"><Edit className="mr-2 h-4 w-4" />Edit pond</Button>
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild><Button variant="outline" size="icon" className="h-11 w-11 shrink-0 border-slate-300 bg-white" aria-label="More pond actions"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                    <DropdownMenuItem onClick={onToggleActive}>{pond.active ? 'Deactivate pond' : 'Activate pond'}</DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem onClick={onDelete} className="text-red-600"><Trash2 className="mr-2 h-4 w-4" />Delete pond</DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </div>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-2 gap-px border-t border-slate-200 bg-slate-200 sm:grid-cols-4">
                <Metric label="Fish in pond" value={fmtNum(stockQty)} detail="Current headcount" icon={Fish} />
                <Metric label="Average weight" value={averageWeight != null ? `${fmtNum(averageWeight)} g` : '—'} detail="Latest sample" icon={TrendingUpIcon} />
                <Metric label="Estimated biomass" value={biomassKg != null ? `${fmtNum(biomassKg)} kg` : '—'} detail="Based on current stock" icon={CheckCircle2} />
                <Metric label="Species" value={species.length ? species.join(', ') : '—'} detail="Recorded in stock" icon={Waves} compact />
            </div>

            {alert && (
                <div className={`flex items-start gap-3 border-t px-4 py-3.5 text-sm sm:px-6 ${alertTone[alert.tone]}`} role="status">
                    <alert.icon className="mt-0.5 h-5 w-5 shrink-0" />
                    <div className="min-w-0"><p className="font-semibold">{alert.title}</p><p className="mt-0.5 leading-relaxed opacity-90">{alert.text}</p></div>
                </div>
            )}
        </section>
    );
}

function Metric({ label, value, detail, icon: Icon, compact = false }) {
    return (
        <div className="min-w-0 bg-white px-3 py-4 sm:px-5">
            <div className="flex items-center gap-2 text-slate-500"><Icon className="h-4 w-4 shrink-0" /><p className="truncate text-[11px] font-semibold uppercase tracking-[0.1em]">{label}</p></div>
            <p className={`mt-2 break-words font-bold tracking-tight text-slate-950 tabular-nums ${compact ? 'text-base sm:text-lg' : 'text-xl sm:text-2xl'}`} title={String(value)}>{value}</p>
            <p className="mt-1 text-xs text-slate-500">{detail}</p>
        </div>
    );
}

function TrendingUpIcon(props) {
    return <span {...props} aria-hidden="true">↗</span>;
}
