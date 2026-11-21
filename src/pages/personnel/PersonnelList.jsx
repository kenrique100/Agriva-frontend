import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { usePersonnelList } from '@/hooks/usePersonnel';
import { formatDate } from '@/utils/formatters';
import { Plus, Search, Eye, UserCog } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DataTable, DataTableHeader, DataTableHead, DataTableBody, DataTableRow, DataTableCell } from '@/components/shared/DataTable';
import PaginationControls from '@/components/shared/PaginationControls';
import PersonnelStatusBadge from '@/components/personnel/PersonnelStatusBadge';

const STATUS_FILTERS = ['', 'ACTIVE', 'ON_LEAVE', 'SUSPENDED', 'TERMINATED'];
const PAGE_SIZE = 20;

export default function PersonnelList() {
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [page, setPage] = useState(0);

    const { data: response, loading } = usePersonnelList(statusFilter, page, PAGE_SIZE);

    const personnel = response?.content || [];
    const hasNext = response?.hasNext === true;
    const hasPrev = response?.hasPrevious === true;
    const totalPages = response?.totalPages ?? 1;

    useEffect(() => {
        setPage(0);
    }, [statusFilter]);

    useEffect(() => {
        if (response && page > 0 && page >= totalPages) {
            setPage(Math.max(0, totalPages - 1));
        }
    }, [response, page, totalPages]);

    const goNext = () => { if (hasNext) setPage(p => p + 1); };
    const goPrev = () => { if (hasPrev) setPage(p => Math.max(0, p - 1)); };

    const filtered = personnel.filter(p =>
        p.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.nationalId?.includes(searchQuery)
    );

    return (
        <div className="space-y-6 p-4 sm:p-6 lg:p-8">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">Personnel</h2>
                    <p className="text-sm text-gray-500 mt-1">
                        Every MASTER and SUB_USER is automatically a personnel record. Edit HR details inline.
                    </p>
                </div>
                <div className="flex gap-2 w-full sm:w-auto">
                    <Link to="/farm/users" className="flex-1 sm:flex-none">
                        <Button className="bg-primary-600 hover:bg-primary-700 w-full">
                            <Plus className="w-4 h-4 mr-2" /> Add Sub-User
                        </Button>
                    </Link>
                </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input placeholder="Search by name, email, national ID..." className="pl-10"
                           value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
                </div>
                <select className="h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
                        value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                    {STATUS_FILTERS.map(s => <option key={s} value={s}>{s || 'All statuses'}</option>)}
                </select>
            </div>

            <DataTable>
                <DataTableHeader>
                    <DataTableHead>Name</DataTableHead>
                    <DataTableHead>Department</DataTableHead>
                    <DataTableHead className="hidden md:table-cell">Employment</DataTableHead>
                    <DataTableHead className="hidden sm:table-cell">Hours (30d)</DataTableHead>
                    <DataTableHead>Status</DataTableHead>
                    <DataTableHead align="right">Actions</DataTableHead>
                </DataTableHeader>
                <DataTableBody>
                    {loading && personnel.length === 0 ? (
                        <DataTableRow><DataTableCell colSpan={6} className="text-center py-8">Loading...</DataTableCell></DataTableRow>
                    ) : filtered.length === 0 ? (
                        <DataTableRow><DataTableCell colSpan={6} className="text-center py-8 text-gray-500">
                            <UserCog className="h-8 w-8 mx-auto mb-2 opacity-40" />
                            No personnel found
                        </DataTableCell></DataTableRow>
                    ) : filtered.map(p => (
                        <DataTableRow key={p.id}>
                            <DataTableCell>
                                <Link to={`/personnel/${p.id}`} className="font-medium text-gray-900 hover:text-primary-600">
                                    {p.name}
                                </Link>
                                <div className="text-xs text-gray-500">{p.email || '—'}</div>
                            </DataTableCell>
                            <DataTableCell className="text-sm">{p.department?.replace(/_/g, ' ') || '—'}</DataTableCell>
                            <DataTableCell className="hidden md:table-cell text-sm">{p.dateOfEmployment ? formatDate(p.dateOfEmployment) : '—'}</DataTableCell>
                            <DataTableCell className="hidden sm:table-cell text-sm font-medium">{p.totalHoursWorkedLast30Days?.toFixed(1) || '0.0'} h</DataTableCell>
                            <DataTableCell><PersonnelStatusBadge status={p.status} /></DataTableCell>
                            <DataTableCell align="right">
                                <div className="flex justify-end gap-2">
                                    <Link to={`/personnel/${p.id}`}>
                                        <Button variant="ghost" size="icon"><Eye className="h-4 w-4" /></Button>
                                    </Link>
                                </div>
                            </DataTableCell>
                        </DataTableRow>
                    ))}
                </DataTableBody>
            </DataTable>

            <PaginationControls
                pageNumber={page + 1}
                totalPages={totalPages}
                hasNext={hasNext}
                hasPrev={hasPrev}
                onNext={goNext}
                onPrev={goPrev}
                onPageNumberChange={(n) => setPage(n - 1)}
                loading={loading}
                itemCount={filtered.length}
                itemLabel="personnel"
            />
        </div>
    );
}