import { useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { uploadBulkFile } from '@/hooks/useFeedBulk';
import { extractErrorMessage } from '@/utils/formatters';

/**
 * Universal "Bulk upload" button.
 *
 * Handles every stream registered in `BULK_PATHS` (useFeedBulk.js):
 *   feeding streams → response { totalRows, queued,    failed, results[] }
 *   fields/crops   → response { totalRows, created,   failed, results[] }
 *   cropCycles     → response { totalRows, queued,    failed, results[] }
 *
 * Flash message adapts to whichever counter the backend actually returned.
 * `onUploaded(res)` also exposes the raw response so pages can react
 * (e.g. reset page, refetch a store card).
 */
export default function BulkUploadButton({ stream, onUploaded, onFlash }) {
    const ref = useRef(null);
    const [busy, setBusy] = useState(false);

    const onChange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setBusy(true);
        try {
            const res = await uploadBulkFile(stream, file);
            const { totalRows, created, queued, failed } = res || {};

            const total = totalRows ?? 0;
            const parts = [`Uploaded ${total} row${total === 1 ? '' : 's'}`];
            if (created != null && created > 0) parts.push(`${created} created`);
            if (queued  != null && queued  > 0) parts.push(`${queued} queued`);
            parts.push(`${failed ?? 0} failed`);

            onFlash?.({
                type: (failed ?? 0) > 0 ? 'error' : 'success',
                text: parts.join(' · ') + '.',
            });
            onUploaded?.(res);
        } catch (err) {
            onFlash?.({
                type: 'error',
                text: extractErrorMessage(err, 'Bulk upload failed.'),
            });
        } finally {
            setBusy(false);
            if (ref.current) ref.current.value = '';
        }
    };

    return (
        <>
            <input
                type="file"
                accept=".xlsx,.xls,.csv"
                className="hidden"
                ref={ref}
                onChange={onChange}
            />
            <Button
                variant="outline"
                className="bg-white"
                onClick={() => ref.current?.click()}
                disabled={busy}
            >
                <Upload className="h-4 w-4 mr-2" />
                {busy ? 'Uploading…' : 'Bulk upload'}
            </Button>
        </>
    );
}