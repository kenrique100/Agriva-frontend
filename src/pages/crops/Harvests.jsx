import { useState, useEffect } from 'react';
import { useCropCycles } from '@/hooks/useCrops';
import { formatDate } from '@/utils/formatters';
import { Search, Filter } from 'lucide-react';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DataTable, DataTableHeader, DataTableHead, DataTableBody, DataTableRow, DataTableCell } from '@/components/shared/DataTable';
import PaginationControls from '@/components/shared/PaginationControls';
import CropTabs from '@/components/crops/CropTabs';
import api from '@/services/api';

const PAGE_SIZE = 10;

export default function Harvests() {
    const { data: cycles, loading: loadingCycles } = useCropCycles();
    const [harvests, setHarvests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [page, setPage] = useState(0);

    useEffect(() => {
        if (!cycles || cycles.length === 0) {
            setLoading(false);
            return;
        }

        const fetchAllHarvests = async () => {
            setLoading(true);
            // Fetch harvests for all cycles (can optimize later by only fetching harvested ones)
            const promises = cycles.map(c =>
                api.get(`/crops/cycles/${c.id}/harvests`)
                    .then(res => res.data.map(h => ({
                        ...h,
                        cropName: c.cropName,
                        fieldName: c.fieldName,
                        cycleStatus: c.status
                    })))
                    .catch(() => [])
            );

            const results = await Promise.all(promises);
            const flat = results.flat().sort((a, b) => new Date(b.harvestDate) - new Date(a.harvestDate));
            setHarvests(flat);
            setLoading(false);
        };

        fetchAllHarvests();
    }, [cycles]);

    const filtered = harvests.filter(h =>
        h.cropName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        h.fieldName.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const totalPages = Math.ceil(filtered.length / PAGE_SIZE) || 1;
    const paginated = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
    const hasNext = page + 1 < totalPages;
    const hasPrev = page > 0;

    return (
        <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
            <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight text-gray-900">Harvests</h2>
                    <p className="text-sm text-gray-500 mt-1">View all recorded harvests across your farm.</p>
                </div>
                <div className="flex flex-wrap items-center gap-3 w-full xl:w-auto">
                    <div className="relative flex-1 min-w-[200px]">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <Input
                            placeholder="Search by crop or field..."
                            className="pl-9 bg-white"
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <Button variant="outline" className="bg-white">
                        <Filter className="h-4 w-4 mr-2" /> Filter
                    </Button>
                </div>
            </div>

            <CropTabs />

            <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
                <DataTable>
                    <DataTableHeader>
                        <DataTableHead>Crop Cycle</DataTableHead>
                        <DataTableHead>Harvest Date</DataTableHead>
                        <DataTableHead align="right">Quantity</DataTableHead>
                        <DataTableHead>Grade</DataTableHead>
                        <DataTableHead align="right">Income Status</DataTableHead>
                    </DataTableHeader>
                    <DataTableBody>
                        {loading || loadingCycles ? (
                            <DataTableRow><DataTableCell colSpan={5} className="text-center py-8">Loading harvests...</DataTableCell></DataTableRow>
                        ) : paginated.length === 0 ? (
                            <DataTableRow><DataTableCell colSpan={5} className="text-center py-8 text-gray-500">No harvests recorded yet.</DataTableCell></DataTableRow>
                        ) : paginated.map(h => (
                            <DataTableRow key={h.id} className="hover:bg-gray-50">
                                <DataTableCell>
                                    <div className="font-semibold text-gray-900">{h.cropName} - {h.fieldName}</div>
                                </DataTableCell>
                                <DataTableCell className="text-gray-500">{formatDate(h.harvestDate)}</DataTableCell>
                                <DataTableCell align="right" className="font-medium text-gray-900">{h.quantity} {h.unit}</DataTableCell>
                                <DataTableCell className="text-gray-500">{h.qualityGrade || '—'}</DataTableCell>
                                <DataTableCell align="right">
                                    {h.linkedIncomeId ? (
                                        <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200">Linked</Badge>
                                    ) : (
                                        <Badge variant="secondary" className="bg-gray-100 text-gray-500">Not linked</Badge>
                                    )}
                                </DataTableCell>
                            </DataTableRow>
                        ))}
                    </DataTableBody>
                </DataTable>
            </div>

            <PaginationControls
                pageNumber={page + 1}
                totalPages={totalPages}
                hasNext={hasNext}
                hasPrev={hasPrev}
                onNext={() => setPage(p => p + 1)}
                onPrev={() => setPage(p => p - 1)}
                onPageNumberChange={(n) => setPage(n - 1)}
                loading={loading}
                itemCount={paginated.length}
                itemLabel="harvest"
            />
        </div>
    );
}