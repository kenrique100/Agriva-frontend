import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from '@/components/ui/dialog';
import { useIsMobile } from '@/hooks/useIsMobile';

/**
 * Responsive bottom-sheet / dialog wrapper for quick-record forms.
 * - < 640px: slides up from the bottom with a drag handle
 * - >= 640px: centered dialog
 * The form's own `<form>` and `<DialogFooter>` should live inside `children`.
 */
export default function RecordSheet({ open, onOpenChange, title, description, children }) {
    const isMobile = useIsMobile();
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent
                className={
                    isMobile
                        ? 'fixed bottom-0 left-0 right-0 top-auto translate-x-0 translate-y-0 rounded-t-2xl rounded-b-none max-w-none max-h-[92vh] overflow-y-auto pb-[calc(env(safe-area-inset-bottom)+1rem)]'
                        : 'sm:max-w-[520px] max-h-[90vh] overflow-y-auto'
                }
            >
                {isMobile && (
                    <div className="mx-auto -mt-2 mb-3 h-1.5 w-12 rounded-full bg-gray-300" aria-hidden />
                )}
                <DialogHeader>
                    <DialogTitle>{title}</DialogTitle>
                    {description && <DialogDescription>{description}</DialogDescription>}
                </DialogHeader>
                <div className="pt-2">{children}</div>
            </DialogContent>
        </Dialog>
    );
}