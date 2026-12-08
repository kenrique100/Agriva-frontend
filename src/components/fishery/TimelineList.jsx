import EmptyState from '@/components/shared/EmptyState';

/**
 * Compact timeline. Caller supplies `renderItem(item)`, which must return
 * a full row (dot + content). Use the `TimelineRow` helper for consistency.
 */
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
        return <div className="text-center py-8 text-sm text-muted-foreground">Loading…</div>;
    }
    if (error) {
        return <div className="text-center py-8 text-sm text-red-500">{error}</div>;
    }
    if (!items || items.length === 0) {
        return <EmptyState icon={emptyIcon} title={emptyTitle} description={emptyDescription} />;
    }
    return (
        <ul className="space-y-3">
            {items.map((item, i) => (
                <li key={item.id || i}>{renderItem(item)}</li>
            ))}
        </ul>
    );
}

export function TimelineRow({ dotClass = 'bg-gray-400', leading, title, subtitle, actions, chip }) {
    return (
        <div className="flex items-start gap-3 py-2">
            <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${dotClass}`} aria-hidden />
            <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                    {leading}
                    <span className="font-medium text-sm text-gray-900">{title}</span>
                    {chip}
                </div>
                {subtitle && (
                    <div className="text-xs text-muted-foreground mt-0.5">{subtitle}</div>
                )}
            </div>
            {actions && <div className="shrink-0">{actions}</div>}
        </div>
    );
}