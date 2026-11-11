import { Construction, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

/**
 * Friendly "feature not available" panel.
 *
 * variant = 'disabled'  → 404 / feature flag off  (blue/neutral tone)
 * variant = 'unwired'   → 501 / calculator missing (amber tone)
 */
export default function FeatureNotAvailable({
                                                title = 'Feature not available',
                                                message = 'This feature is not enabled on this server.',
                                                variant = 'disabled',
                                                showBackButton = true,
                                                backTo = '/dashboard',
                                                backLabel = 'Back to Dashboard',
                                            }) {
    const isUnwired = variant === 'unwired';
    const Icon = isUnwired ? Construction : ShieldAlert;
    const tone = isUnwired
        ? 'border-amber-200 bg-amber-50 text-amber-900'
        : 'border-slate-200 bg-slate-50 text-slate-800';

    return (
        <div className={`max-w-xl mx-auto mt-8 rounded-xl border ${tone} p-6`}>
            <div className="flex items-start gap-3">
                <Icon className="h-6 w-6 mt-0.5 shrink-0" />
                <div className="flex-1">
                    <h2 className="text-base font-bold">{title}</h2>
                    <p className="text-sm mt-1 leading-relaxed">{message}</p>
                    {showBackButton && (
                        <Link to={backTo}>
                            <Button variant="outline" size="sm" className="mt-4">
                                {backLabel}
                            </Button>
                        </Link>
                    )}
                </div>
            </div>
        </div>
    );
}