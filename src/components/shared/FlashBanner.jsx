import { CheckCircle2, AlertCircle, X } from 'lucide-react';

/**
 * Standard success/error banner used across the app.
 *
 * @param {object|null} flash     { type: 'success'|'error', text: string } or null
 * @param {Function}    onClose   called when the X is clicked
 */
export default function FlashBanner({ flash, onClose }) {
    if (!flash) return null;

    const isSuccess = flash.type === 'success';
    const tone = isSuccess
        ? 'border-green-200 bg-green-50 text-green-800'
        : 'border-red-200 bg-red-50 text-red-800';

    return (
        <div
            role="status"
            className={`flex items-start gap-2 rounded-md border px-4 py-3 text-sm ${tone}`}
        >
            {isSuccess
                ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                : <AlertCircle  className="mt-0.5 h-4 w-4 shrink-0" />}
            <span className="flex-1 whitespace-pre-wrap">{flash.text}</span>
            {onClose && (
                <button
                    onClick={onClose}
                    className="text-current/70 hover:text-current"
                    aria-label="Dismiss"
                >
                    <X className="h-4 w-4" />
                </button>
            )}
        </div>
    );
}