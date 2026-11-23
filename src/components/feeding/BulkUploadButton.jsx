import { useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { uploadBulkFile } from '@/hooks/useFeedBulk';
import { extractErrorMessage } from '@/utils/formatters';

export default function BulkUploadButton({ stream, onUploaded, onFlash }) {
    const ref = useRef(null);
    const [busy, setBusy] = useState(false);

    const onChange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setBusy(true);
        try {
            const res = await uploadBulkFile(stream, file);
            const { totalRows, queued, failed } = res || {};
            onFlash?.({ type: 'success',
                text: totalRows != null ? `Uploaded ${totalRows} rows. Queued ${queued ?? 0}, failed ${failed ?? 0}.` : 'Upload submitted.' });
            onUploaded?.();
        } catch (err) {
            onFlash?.({ type: 'error', text: extractErrorMessage(err, 'Bulk upload failed.') });
        } finally {
            setBusy(false);
            if (ref.current) ref.current.value = '';
        }
    };

    return (
        <>
            <input type="file" accept=".xlsx,.xls,.csv" className="hidden" ref={ref} onChange={onChange} />
            <Button variant="outline" className="bg-white" onClick={() => ref.current?.click()} disabled={busy}>
                <Upload className="h-4 w-4 mr-2" /> {busy ? 'Uploading…' : 'Bulk upload'}
            </Button>
        </>
    );
}