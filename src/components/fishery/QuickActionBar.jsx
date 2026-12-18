import {
    Utensils, Activity, TrendingUp, Stethoscope, Package, ArrowRightLeft,
    SlidersHorizontal, Droplet, FlaskConical, Fish, Wrench,
} from 'lucide-react';

const ACTIONS = [
    { key: 'add-stock', label: 'Add stock', description: 'Introduce fish', Icon: Fish, writeOnly: true, primary: true },
    { key: 'feed', label: 'Record feeding', description: 'Log feed given', Icon: Utensils },
    { key: 'sample', label: 'Growth sample', description: 'Record fish weight', Icon: TrendingUp },
    { key: 'mortality', label: 'Record mortality', description: 'Log fish losses', Icon: Activity },
    { key: 'treatment', label: 'Treatment records', description: 'Review treatments', Icon: Stethoscope },
    { key: 'water-reading', label: 'Water reading', description: 'Measure water quality', Icon: Droplet, waterOnly: true },
    { key: 'water-treatment', label: 'Water treatment', description: 'Log water care', Icon: FlaskConical, waterOnly: true },
    { key: 'harvest', label: 'Record harvest', description: 'Log harvested fish', Icon: Package, writeOnly: true },
    { key: 'equipment', label: 'Equipment', description: 'Manage pond equipment', Icon: Wrench },
];

const OVERFLOW = [
    { key: 'transfer', label: 'Transfer', Icon: ArrowRightLeft, writeOnly: true },
    { key: 'adjust', label: 'Adjust stock', Icon: SlidersHorizontal, writeOnly: true },
];

export default function QuickActionBar({
    isMaster,
    disabled,
    onAction,
    showTransfer = false,
    showAdjust = false,
    showWater = false,
    showEquipment = false,
}) {
    if (disabled) return null;
    const visible = ACTIONS.filter((action) => {
        if (action.waterOnly && !showWater) return false;
        if (action.key === 'equipment' && !showEquipment) return false;
        if (action.writeOnly && !isMaster) return false;
        return true;
    });
    const overflow = OVERFLOW.filter((action) => {
        if (action.key === 'transfer' && !showTransfer) return false;
        if (action.key === 'adjust' && !showAdjust) return false;
        return !action.writeOnly || isMaster;
    });

    return (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5" aria-label="Pond quick actions">
            <div className="mb-3 flex items-center justify-between gap-3">
                <div><h2 className="text-sm font-semibold text-slate-900">Quick actions</h2><p className="mt-0.5 text-xs text-slate-500">Common tasks for this pond</p></div>
                <span className="hidden text-xs text-slate-400 sm:inline">Available actions depend on your access</span>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
                {visible.map(({ key, label, description, Icon, primary }) => (
                    <button key={key} type="button" onClick={() => onAction(key)} title={description} className={primary
                        ? 'flex min-h-[68px] min-w-0 items-center gap-2.5 rounded-xl bg-emerald-800 px-3 py-3 text-left text-white shadow-sm transition hover:bg-emerald-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2'
                        : 'flex min-h-[68px] min-w-0 items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3 py-3 text-left text-slate-700 transition hover:border-emerald-200 hover:bg-emerald-50/60 hover:text-emerald-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2'}>
                        <span className={primary ? 'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/15' : 'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600'}><Icon className="h-4 w-4" /></span>
                        <span className="min-w-0"><span className="block break-words text-xs font-semibold leading-4 sm:text-sm">{label}</span><span className={primary ? 'mt-1 hidden text-[11px] text-emerald-100 sm:block' : 'mt-1 hidden text-[11px] text-slate-500 sm:block'}>{description}</span></span>
                    </button>
                ))}
                {overflow.map(({ key, label, Icon }) => (
                    <button key={key} type="button" onClick={() => onAction(key)} className="flex min-h-[68px] items-center gap-2.5 rounded-xl border border-dashed border-slate-300 px-3 py-3 text-left text-xs font-semibold text-slate-600 transition hover:border-slate-400 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100"><Icon className="h-4 w-4" /></span>{label}</button>
                ))}
            </div>
        </section>
    );
}
