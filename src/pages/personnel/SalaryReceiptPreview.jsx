import { useEffect, useState } from 'react';
import api from '@/services/api';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";

export default function SalaryReceiptPreview({ salaryId, onClose }) {
    const [pdfUrl, setPdfUrl] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        let cancelled = false;
        let objectUrl = null;

        (async () => {
            setLoading(true);
            try {
                const response = await api.get(`/salaries/${salaryId}/receipt/pdf`, {
                    params: { preview: true },
                    responseType: 'blob',
                });
                if (cancelled) return;
                const blob = new Blob([response.data], { type: 'application/pdf' });
                objectUrl = window.URL.createObjectURL(blob);
                setPdfUrl(objectUrl);
            } catch (err) {
                if (!cancelled) setError('Failed to load receipt');
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();

        return () => {
            cancelled = true;
            if (objectUrl) window.URL.revokeObjectURL(objectUrl); // FIX: Clean up the exact URL created
        };
    }, [salaryId]);

    const download = async () => {
        try {
            const response = await api.get(`/salaries/${salaryId}/receipt/pdf`, {
                params: { preview: false },
                responseType: 'blob',
            });
            const blob = new Blob([response.data], { type: 'application/pdf' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `salary_receipt_${salaryId}.pdf`;
            a.click();
            window.URL.revokeObjectURL(url);
        } catch (err) {
            alert('Download failed');
        }
    };

    return (
        <Dialog open onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="sm:max-w-3xl max-h-[90vh] flex flex-col p-0">
                <DialogHeader className="p-4 border-b">
                    <DialogTitle>Salary Receipt Preview</DialogTitle>
                </DialogHeader>
                <div className="flex-1 overflow-hidden bg-gray-100 min-h-[500px]">
                    {loading && <div className="flex items-center justify-center h-full text-gray-500">Loading…</div>}
                    {error && <div className="flex items-center justify-center h-full text-red-500">{error}</div>}
                    {pdfUrl && <iframe src={pdfUrl} title="Salary Receipt" className="w-full h-full min-h-[600px]" />}
                </div>
                <div className="p-4 border-t flex justify-end gap-2">
                    <Button variant="outline" onClick={onClose}>Close</Button>
                    <Button onClick={download}><Download className="h-4 w-4 mr-1" /> Download</Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}