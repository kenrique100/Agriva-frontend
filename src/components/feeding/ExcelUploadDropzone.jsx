import { useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import { uploadBulkFile } from '@/hooks/useFeedBulk';
import { extractErrorMessage } from '@/utils/formatters';
import { Button } from '@/components/ui/button';
import FlashBanner from '@/components/shared/FlashBanner';
import { Upload, Download, FileSpreadsheet } from 'lucide-react';

export default function ExcelUploadDropzone({
                                                stream,
                                                onUploaded,
                                                templateHeaders,
                                                templateSample,
                                                templateFilename,
                                                templateSheetName = 'Sheet1',
                                                accept = '.xlsx,.xls,.csv',
                                                disabled = false,
                                            }) {
    const inputRef = useRef(null);
    const [uploading, setUploading] = useState(false);
    const [dragging, setDragging] = useState(false);
    const [flash, setFlash] = useState(null);

    const handleUpload = async (file) => {
        if (!file || uploading || disabled) return;
        setFlash(null);
        setUploading(true);
        try {
            const result = await uploadBulkFile(stream, file);
            const {
                totalRows = 0,
                created = 0,
                queued = 0,
                failed = 0,
            } = result || {};

            // Sync streams (fields, crops) report `created`;
            // async streams (crop cycles, feeding) report `queued`.
            const succeeded = created + queued;
            const acceptedWord = created > 0 ? 'created' : 'queued';

            setFlash({
                type: failed > 0 ? 'error' : 'success',
                text:
                    `Uploaded ${totalRows} row${totalRows === 1 ? '' : 's'} — ` +
                    `${succeeded} ${acceptedWord}` +
                    (created > 0 && queued > 0 ? ` (${created} created, ${queued} queued)` : '') +
                    `, ${failed} failed.`,
            });
            onUploaded?.(result);
        } catch (err) {
            setFlash({
                type: 'error',
                text: extractErrorMessage(err, 'Upload failed.'),
            });
        } finally {
            setUploading(false);
            if (inputRef.current) inputRef.current.value = '';
        }
    };

    const onDrop = (e) => {
        e.preventDefault();
        setDragging(false);
        const file = e.dataTransfer?.files?.[0];
        if (file) handleUpload(file);
    };

    const onDragOver = (e) => {
        e.preventDefault();
        if (!uploading && !disabled) setDragging(true);
    };

    const onDragLeave = () => setDragging(false);

    const downloadTemplate = () => {
        if (!templateHeaders || !templateSample) return;
        const worksheet = XLSX.utils.aoa_to_sheet([templateHeaders, ...templateSample]);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, templateSheetName);
        XLSX.writeFile(workbook, templateFilename || 'template.xlsx');
    };

    return (
        <div className="space-y-3">
            <div
                onDragOver={onDragOver}
                onDragLeave={onDragLeave}
                onDrop={onDrop}
                className={`rounded-xl border-2 border-dashed p-6 text-center transition-colors ${
                    disabled
                        ? 'border-muted bg-muted/10 opacity-60'
                        : dragging
                            ? 'border-primary-500 bg-primary-50'
                            : 'border-input bg-muted/20 hover:bg-muted/30'
                }`}
            >
                <FileSpreadsheet className="h-10 w-10 mx-auto mb-3 text-muted-foreground opacity-50" />
                <p className="text-sm font-medium">
                    {disabled ? 'Upload disabled' : 'Drop an Excel file here'}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                    {disabled
                        ? 'You may not have permission to bulk-upload on this farm.'
                        : 'or'}
                </p>
                <Button
                    onClick={() => inputRef.current?.click()}
                    disabled={uploading || disabled}
                    variant="outline"
                    size="sm"
                    className="mt-3 min-h-11 sm:min-h-9"
                >
                    <Upload className="h-4 w-4 mr-1" />
                    {uploading ? 'Uploading…' : 'Choose File'}
                </Button>
                <input
                    ref={inputRef}
                    type="file"
                    accept={accept}
                    hidden
                    onChange={(e) => handleUpload(e.target.files?.[0])}
                />
            </div>

            <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Accepted: {accept}</span>
                {templateHeaders && (
                    <button
                        type="button"
                        onClick={downloadTemplate}
                        className="text-primary-700 hover:underline font-medium inline-flex items-center gap-1"
                    >
                        <Download className="h-3 w-3" /> Download template
                    </button>
                )}
            </div>

            <FlashBanner flash={flash} onClose={() => setFlash(null)} />
        </div>
    );
}