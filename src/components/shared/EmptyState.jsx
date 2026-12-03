import { Inbox } from 'lucide-react';

export default function EmptyState({
                                       icon: Icon = Inbox,
                                       title = 'Nothing here yet',
                                       description,
                                       action,
                                       className = '',
                                   }) {
    return (
        <div className={`flex flex-col items-center justify-center py-10 text-center ${className}`}>
            <Icon className="h-8 w-8 mb-2 opacity-40 text-muted-foreground" />
            <p className="text-sm font-medium text-foreground">{title}</p>
            {description && (
                <p className="text-xs text-muted-foreground mt-1 max-w-sm">{description}</p>
            )}
            {action && <div className="mt-4">{action}</div>}
        </div>
    );
}