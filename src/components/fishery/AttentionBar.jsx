export default function AttentionBar({ summary, onFilterAttention }) {
    if (!summary) return null;

    const inWithdrawal = summary.pondsInWithdrawal ?? 0;
    const needsSampling = summary.pondsWithoutRecentSample ?? 0;

    if (inWithdrawal === 0 && needsSampling === 0) return null;

    return (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 flex items-center gap-2 flex-wrap">
            <span className="text-xs font-semibold uppercase tracking-wider text-amber-800">
                Attention
            </span>
            {inWithdrawal > 0 && (
                <button
                    type="button"
                    className="px-2.5 py-1 rounded-full bg-amber-100 hover:bg-amber-200 text-xs font-medium transition"
                    onClick={onFilterAttention}
                >
                    {inWithdrawal} pond{inWithdrawal === 1 ? '' : 's'} in withdrawal
                </button>
            )}
            {needsSampling > 0 && (
                <button
                    type="button"
                    className="px-2.5 py-1 rounded-full bg-amber-100 hover:bg-amber-200 text-xs font-medium transition"
                    onClick={onFilterAttention}
                >
                    {needsSampling} pond{needsSampling === 1 ? '' : 's'} due for sampling
                </button>
            )}
        </div>
    );
}