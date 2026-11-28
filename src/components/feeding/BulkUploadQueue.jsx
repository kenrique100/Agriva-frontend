import { FileClock, CheckCircle2, XCircle } from 'lucide-react';
import { useStagingStats } from '@/hooks/useFeedBulk';

/**
 * Shows the state of the current bulk-upload staging queue for a stream.
 *
 * Endpoint is resolved by `useStagingStats` from `useFeedBulk.js`:
 *   ingredients  → /feeding/staging/ingredients/stats
 *   formulations → /feeding/staging/formulations/stats
 *   productions  → /feeding/staging/productions/stats
 *   feedings     → /feeding/staging/feedings/stats
 *   cropCycles   → /crops/cycles/staging/stats
 */
export default function BulkUploadQueue({ stream }) {
    const { data: stats } = useStagingStats(stream);

    const pending  = stats?.PENDING  ?? 0;
    const retrying = stats?.RETRYING ?? 0;
    const moved    = stats?.MOVED    ?? 0;
    const failed   = stats?.FAILED   ?? 0;

    return (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
            <div className="flex justify-between items-center mb-4">
                <h3 className="text-sm font-bold text-gray-900">Bulk upload queue</h3>
                <button
                    type="button"
                    className="text-xs text-emerald-600 font-medium hover:underline flex items-center gap-1"
                >
                    Staging &gt;
                </button>
            </div>
            <div className="space-y-4">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-amber-50 flex items-center justify-center text-amber-600">
                            <FileClock className="h-4 w-4" />
                        </div>
                        <div>
                            <p className="text-sm font-semibold text-gray-900">Rows pending</p>
                            <p className="text-xs text-gray-500">Waiting to be validated</p>
                        </div>
                    </div>
                    <span className="font-bold text-gray-900">{pending + retrying}</span>
                </div>

                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-600">
                            <CheckCircle2 className="h-4 w-4" />
                        </div>
                        <div>
                            <p className="text-sm font-semibold text-gray-900">Rows moved</p>
                            <p className="text-xs text-gray-500">Validated and posted</p>
                        </div>
                    </div>
                    <span className="font-bold text-gray-900">{moved}</span>
                </div>

                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-red-50 flex items-center justify-center text-red-600">
                            <XCircle className="h-4 w-4" />
                        </div>
                        <div>
                            <p className="text-sm font-semibold text-gray-900">Rows failed</p>
                            <p className="text-xs text-gray-500">Needs correction</p>
                        </div>
                    </div>
                    <span className="font-bold text-gray-900">{failed}</span>
                </div>
            </div>
        </div>
    );
}