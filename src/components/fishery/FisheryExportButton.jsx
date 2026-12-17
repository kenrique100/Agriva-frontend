import { useState } from 'react';
import { Download, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { useFisheryExports } from '@/hooks/useFisheryExports';
import ExportDateRangeDialog from './ExportDateRangeDialog';

export default function FisheryExportButton({
                                                endpoint,
                                                label = 'Export CSV',
                                                title,
                                                description,
                                                size = 'sm',
                                                variant = 'outline',
                                                className = '',
                                                onSuccess,
                                                onError,
                                            }) {
    const [dialogOpen, setDialogOpen] = useState(false);
    const [errorDialog, setErrorDialog] = useState(null);
    const { loading, exportCsv } = useFisheryExports();

    const handleConfirm = async ({ from, to }) => {
        try {
            const result = await exportCsv({ endpoint, from, to });
            setDialogOpen(false);
            onSuccess?.(result);
        } catch (err) {
            setDialogOpen(false);
            const message = err?.message || 'Failed to export.';
            if (onError) {
                onError(message);
            } else {
                setErrorDialog(message);
            }
        }
    };

    return (
        <>
            <Button
                variant={variant}
                size={size}
                onClick={() => setDialogOpen(true)}
                disabled={loading}
                className={className}
            >
                <Download className="h-4 w-4 mr-1.5" />
                {loading ? 'Exporting…' : label}
            </Button>

            <ExportDateRangeDialog
                open={dialogOpen}
                onClose={() => !loading && setDialogOpen(false)}
                onConfirm={handleConfirm}
                loading={loading}
                title={title || `Export ${label}`}
                description={description}
            />

            <Dialog open={!!errorDialog} onOpenChange={(o) => !o && setErrorDialog(null)}>
                <DialogContent className="sm:max-w-[420px]">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-red-700">
                            <AlertCircle className="h-5 w-5" /> Export failed
                        </DialogTitle>
                    </DialogHeader>
                    <p className="text-sm text-red-800 break-words">{errorDialog}</p>
                    <DialogFooter>
                        <Button onClick={() => setErrorDialog(null)}>Close</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}