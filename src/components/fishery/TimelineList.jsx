import EmptyState from '@/components/shared/EmptyState';

export default function TimelineList({
    items,
    loading,
    error,
    emptyIcon,
    emptyTitle = 'Nothing yet',
    emptyDescription,
    renderItem,
}) {
    if (loading) {
        return (
            <div className="space-y-3" aria-busy="true">
                {[1, 2, 3].map((item) => <div key={item} className="flex animate-pulse items-start gap-3 rounded-xl border border-slate-100 p-4"><span className="mt-1 h-3 w-3 rounded-full bg-slate-200" /><div className="min-w-0 flex-1 space-y-2"><div className="h-3 w-2/5 rounded bg-slate-200" /><div className="h-3 w-3/5 rounded bg-slate-100" /></div></div>)}
            </div>
        );
    }
    if (error) {
        return <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{typeof error === 'string' ? error : 'We could not load these records. Try again.'}</div>;
    }
    if (!items || items.length === 0) {
        return <div className="rounded-xl border border-slate-200 bg-white p-2"><EmptyState icon={emptyIcon} title={emptyTitle} description={emptyDescription} /></div>;
    }
    return (
        <ul className="space-y-2.5">
            {items.map((item, index) => <li key={item.id || index}>{renderItem(item)}</li>)}
        </ul>
    );
}

export function TimelineRow({ dotClass = 'bg-slate-400', leading, title, subtitle, actions, chip }) {
    return (
        <article className="flex min-w-0 items-start gap-3 rounded-xl border border-slate-200 bg-white p-3 transition-colors hover:border-slate-300 sm:gap-4 sm:p-4">
            <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ring-4 ring-slate-50 ${dotClass}`} aria-hidden="true" />
            <div className="min-w-0 flex-1">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                    {leading}
                    <span className="break-words text-sm font-semibold leading-5 text-slate-900">{title}</span>
                    {chip}
                </div>
                {subtitle && <div className="mt-1.5 break-words text-xs leading-5 text-slate-500">{subtitle}</div>}
            </div>
            {actions && <div className="shrink-0">{actions}</div>}
        </article>
    );
}
