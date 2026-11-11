import { useBatchFcr } from '@/hooks/usePoultryMetrics';
import FcrCard from '@/components/poultry/FcrCard';

export default function PoultryFcrTab({ batch }) {
    const { data, loading, error, refetch } = useBatchFcr(batch?.id);

    return (
        <div className="space-y-4">
            <div>
                <h3 className="text-base font-semibold">Feed Conversion Ratio</h3>
                <p className="text-sm text-muted-foreground mt-0.5">
                    Computed live from the Feeding hub's feed deliveries to this house since batch arrival.
                    Feed consumption is not duplicated on this module.
                </p>
            </div>

            <FcrCard
                data={data}
                loading={loading}
                error={error}
                onRefresh={refetch}
            />
        </div>
    );
}