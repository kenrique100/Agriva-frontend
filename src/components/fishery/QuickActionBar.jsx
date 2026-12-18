import { Utensils, Activity, TrendingUp, Stethoscope, Package, Droplet, FlaskConical, Fish } from 'lucide-react';

const ACTIONS = [
    { key: 'add-stock', label: 'Add stock', Icon: Fish, writeOnly: true, primary: true },
    { key: 'feed', label: 'Record feeding', Icon: Utensils },
    { key: 'mortality', label: 'Record mortality', Icon: Activity },
    { key: 'sample', label: 'Record growth sample', Icon: TrendingUp },
    { key: 'treatment', label: 'Record treatment', Icon: Stethoscope },
    { key: 'water-reading', label: 'Water reading', Icon: Droplet, waterOnly: true },
    { key: 'water-treatment', label: 'Water treatment', Icon: FlaskConical, waterOnly: true },
    { key: 'harvest', label: 'Record harvest', Icon: Package, writeOnly: true },
];

export default function QuickActionBar({ isMaster, disabled, onAction, showWater = false }) {
    if (disabled) return null;
    const visible = ACTIONS.filter((action) => (!action.waterOnly || showWater) && (!action.writeOnly || isMaster));
    if (!visible.length) return null;

    return (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5" aria-label="Pond quick actions">
            <div className="mb-3 flex items-center justify-between gap-3">
                <div>
                    <h2 className="text-sm font-semibold text-slate-900">Quick actions</h2>
                    <p className="mt-0.5 text-xs text-slate-500">Common tasks for this pond</p>
                </div>
                <span className="hidden text-xs text-slate-400 sm:inline">Actions depend on your access</span>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
                {visible.map(({ key, label, Icon, primary }) => (
                    <button key={key} type="button" onClick={() => onAction(key)} className={primary
                        ? 'flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary-800 px-3 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-700 focus-visible:ring-offset-2'
                        : 'flex min-h-12 items-center justify-start gap-2 rounded-xl border border-slate-200 bg-white px-3 py-3 text-left text-sm font-medium text-slate-700 transition hover:border-emerald-200 hover:bg-emerald-50/70 hover:text-emerald-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-700 focus-visible:ring-offset-2'}>
                        <span className={primary ? 'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/15' : 'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600'}><Icon className="h-4 w-4" /></span>
                        <span className="min-w-0 leading-tight">{label}</span>
                    </button>
                ))}
            </div>
        </section>
    );
}
