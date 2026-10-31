import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function ConfirmDialog({
                                          open,
                                          onClose,
                                          onConfirm,
                                          title,
                                          description,
                                          confirmText = 'DELETE',
                                          buttonLabel = 'Confirm',
                                          destructive = true,
                                          submitting = false,
                                      }) {
    const [typed, setTyped] = useState('');

    useEffect(() => { if (open) setTyped(''); }, [open]);

    const canConfirm = typed === confirmText;

    return (
        <Dialog open={open} onOpenChange={(o) => !submitting && !o && onClose()}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader><DialogTitle>{title}</DialogTitle></DialogHeader>
                <div className="space-y-3 pt-2">
                    <p className="text-sm text-muted-foreground">{description}</p>
                    <p className="text-xs text-muted-foreground">
                        Type <strong className="text-foreground font-mono">{confirmText}</strong> to confirm.
                    </p>
                    <Input
                        autoFocus
                        value={typed}
                        onChange={(e) => setTyped(e.target.value)}
                        placeholder={confirmText}
                        disabled={submitting}
                    />
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={onClose} disabled={submitting}>Cancel</Button>
                    <Button
                        variant={destructive ? 'destructive' : 'default'}
                        onClick={onConfirm}
                        disabled={!canConfirm || submitting}
                    >
                        {submitting ? 'Working…' : buttonLabel}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}