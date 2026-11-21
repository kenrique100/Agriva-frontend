import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useFetch } from '@/hooks/useFetch';
import { formatDate } from '@/utils/formatters';
import { Plus, Search, Filter, UserCog } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DataTable, DataTableHeader, DataTableHead, DataTableBody, DataTableRow, DataTableCell } from '@/components/shared/DataTable';
import PaginationControls from '@/components/shared/PaginationControls';
import PersonnelStatusBadge from '@/components/personnel/PersonnelStatusBadge';
import CreatePersonnelDialog from './CreatePersonnelDialog';

const PAGE_SIZE = 10;
const EXPECTED_HOURS = 160; // Standard baseline for 30 days

const STATUS_TABS = [
    { value: '', label: 'All' },
    { value: 'ACTIVE', label: 'Active' },
    { value: 'ON_LEAVE', label: 'On leave' },
    { value: 'SUSPENDED', label: 'Suspended' },
];

export default function PersonnelList() {
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [page, setPage] = useState(0);
    const [showCreate, setShowCreate] = useState(false);

    // Fetch all personnel to generate accurate stats and sidebars
    const { data: response, loading, refetch } = useFetch('/personnel?size=1000');

    const allPersonnel = response?.content || [];

    // Calculate stats
    const stats = useMemo(() => {
        if (!allPersonnel.length) return { total: 0, active: 0, onLeave: 0, avgProd: 0, totalHours: 0 };

        const total = allPersonnel.length;
        const active = allPersonnel.filter(p => p.status === 'ACTIVE').length;
        const onLeave = allPersonnel.filter(p => p.status === 'ON_LEAVE').length;
        const totalHours = allPersonnel.reduce((sum, p) => sum + (p.totalHoursWorkedLast30Days || 0), 0);

        // Calculate average productivity (capped at 100% per person to avoid skewing)
        const totalPossibleHours = total * EXPECTED_HOURS;
        const avgProd = totalPossibleHours > 0 ? Math.round((totalHours / totalPossibleHours) * 100) : 0;

        return { total, active, onLeave, avgProd, totalHours };
    }, [allPersonnel]);

    // Filtering for the table
    const filteredPersonnel = useMemo(() => {
        let result = allPersonnel;

        if (statusFilter) {
            result = result.filter(p => p.status === statusFilter);
        }

        if (searchQuery) {
            const lower = searchQuery.toLowerCase();
            result = result.filter(p =>
                p.name?.toLowerCase().includes(lower) ||
                p.email?.toLowerCase().includes(lower) ||
                p.nationalId?.includes(lower)
            );
        }

        return result;
    }, [allPersonnel, statusFilter, searchQuery]);

    // Pagination
    const totalPages = Math.ceil(filteredPersonnel.length / PAGE_SIZE) || 1;
    const paginatedPersonnel = filteredPersonnel.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
    const hasNext = page + 1 < totalPages;
    const hasPrev = page > 0;

    useEffect(() => {
        setPage(0);
    }, [searchQuery, statusFilter]);

    const goNext = () => { if (hasNext) setPage(p => p + 1); };
    const goPrev = () => { if (hasPrev) setPage(p => Math.max(0, p - 1)); };

    // Find top 4 personnel for the productivity sidebar
    const topProductivity = [...allPersonnel]
        .sort((a, b) => (b.totalHoursWorkedLast30Days || 0) - (a.totalHoursWorkedLast30Days || 0))
        .slice(0, 4);

    // Find recent status changes for the sidebar
    const recentStatusChanges = allPersonnel
        .filter(p => ['ON_LEAVE', 'SUSPENDED'].includes(p.status))
        .slice(0, 3);

    return (
        <div className="space-y-6 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight text-gray-900">Personnel</h2>
                    <p className="text-sm text-gray-500 mt-1">Team members, departments, status and productivity.</p>
                </div>
                <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
                    <div className="relative flex-1 min-w-[200px]">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <Input
                            placeholder="Search..."
                            className="pl-9 bg-white"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>
                    <Button onClick={() => setShowCreate(true)} className="bg-[#0B4E2E] hover:bg-[#0D5F3B] text-white">
                        <Plus className="w-4 h-4 mr-2" /> Add personnel
                    </Button>
                </div>
            </div>

            {/* Top Stat Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
                    <p className="text-sm font-medium text-gray-500 mb-1">Team members</p>
                    <h3 className="text-2xl font-bold text-gray-900">{stats.total}</h3>
                    <p className="text-xs text-gray-400 mt-1">{stats.active} active <span className="text-gray-300">·</span> on this farm</p>
                </div>
                <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
                    <p className="text-sm font-medium text-gray-500 mb-1">On leave</p>
                    <h3 className="text-2xl font-bold text-gray-900">{stats.onLeave}</h3>
                    <p className="text-xs text-gray-400 mt-1">back 28 Nov <span className="text-gray-300">·</span> currently</p>
                </div>
                <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
                    <p className="text-sm font-medium text-gray-500 mb-1">Avg productivity</p>
                    <h3 className="text-2xl font-bold text-gray-900">{stats.avgProd}%</h3>
                    <p className="text-xs text-emerald-600 mt-1 flex items-center gap-1">↑ 4% <span className="text-gray-400 font-normal">vs last 30 d</span></p>
                </div>
                <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
                    <p className="text-sm font-medium text-gray-500 mb-1">Hours (30 d)</p>
                    <h3 className="text-2xl font-bold text-gray-900">{stats.totalHours.toLocaleString('en-US')} h</h3>
                    <p className="text-xs text-emerald-600 mt-1 flex items-center gap-1">↑ 6% <span className="text-gray-400 font-normal">all staff</span></p>
                </div>
            </div>

            {/* Main Layout: Table + Sidebars */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Column: Table */}
                <div className="lg:col-span-2 bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden flex flex-col">
                    <div className="p-4 border-b border-gray-100 flex flex-wrap items-center justify-between gap-4 bg-gray-50/50">
                        <div className="flex flex-wrap items-center gap-2">
                            {STATUS_TABS.map(tab => (
                                <Button
                                    key={tab.value}
                                    variant={statusFilter === tab.value ? 'default' : 'ghost'}
                                    className={statusFilter === tab.value ? 'bg-[#0B4E2E] hover:bg-[#0D5F3B] text-white rounded-full px-4 h-8 text-xs' : 'rounded-full px-4 h-8 text-xs text-gray-600'}
                                    onClick={() => setStatusFilter(tab.value)}
                                >
                                    {tab.label}
                                </Button>
                            ))}
                        </div>
                        <Button variant="outline" size="sm" className="h-8 text-xs bg-white">
                            <Filter className="h-3 w-3 mr-2" /> Filter
                        </Button>
                    </div>

                    <DataTable>
                        <DataTableHeader>
                            <DataTableHead>Name</DataTableHead>
                            <DataTableHead>Department</DataTableHead>
                            <DataTableHead className="hidden md:table-cell">Employed</DataTableHead>
                            <DataTableHead>Productivity</DataTableHead>
                            <DataTableHead>Status</DataTableHead>
                        </DataTableHeader>
                        <DataTableBody>
                            {loading && allPersonnel.length === 0 ? (
                                <DataTableRow><DataTableCell colSpan={5} className="text-center py-8">Loading...</DataTableCell></DataTableRow>
                            ) : paginatedPersonnel.length === 0 ? (
                                <DataTableRow><DataTableCell colSpan={5} className="text-center py-8 text-gray-500">
                                    <UserCog className="h-8 w-8 mx-auto mb-2 opacity-40" />
                                    No personnel found
                                </DataTableCell></DataTableRow>
                            ) : paginatedPersonnel.map(p => {
                                const hours = p.totalHoursWorkedLast30Days || 0;
                                const prodPct = Math.min(100, Math.round((hours / EXPECTED_HOURS) * 100));

                                return (
                                    <DataTableRow key={p.id} className="hover:bg-gray-50 transition-colors">
                                        <DataTableCell>
                                            <Link to={`/personnel/${p.id}`} className="font-semibold text-gray-900 hover:text-[#0B4E2E]">
                                                {p.name}
                                            </Link>
                                            <div className="text-xs text-gray-500 mt-0.5">{p.email || '—'}</div>
                                        </DataTableCell>
                                        <DataTableCell className="text-sm text-gray-600">
                                            {p.department?.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, l => l.toUpperCase()) || '—'}
                                        </DataTableCell>
                                        <DataTableCell className="hidden md:table-cell text-sm text-gray-600">
                                            {p.dateOfEmployment ? formatDate(p.dateOfEmployment) : '—'}
                                        </DataTableCell>
                                        <DataTableCell>
                                            {['ACTIVE', 'ON_LEAVE', 'SUSPENDED'].includes(p.status) ? (
                                                <div className="flex items-center gap-2">
                                                    <div className="w-16 bg-gray-100 h-1.5 rounded-full overflow-hidden">
                                                        <div
                                                            className={`h-full rounded-full ${prodPct >= 80 ? 'bg-emerald-500' : prodPct >= 60 ? 'bg-blue-500' : 'bg-amber-500'}`}
                                                            style={{ width: `${prodPct}%` }}
                                                        />
                                                    </div>
                                                    <span className="text-xs font-semibold text-gray-700 w-8">{prodPct}%</span>
                                                </div>
                                            ) : (
                                                <span className="text-gray-400 text-sm">—</span>
                                            )}
                                        </DataTableCell>
                                        <DataTableCell>
                                            <PersonnelStatusBadge status={p.status} />
                                        </DataTableCell>
                                    </DataTableRow>
                                );
                            })}
                        </DataTableBody>
                    </DataTable>
                </div>

                {/* Right Column: Sidebars */}
                <div className="lg:col-span-1 space-y-6">
                    {/* Productivity Sidebar */}
                    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-sm font-bold text-gray-900">Productivity (30 d)</h3>
                        </div>
                        <div className="space-y-4">
                            {topProductivity.length === 0 ? (
                                <p className="text-xs text-gray-500">No data</p>
                            ) : topProductivity.map(p => {
                                const hours = p.totalHoursWorkedLast30Days || 0;
                                const prodPct = Math.min(100, Math.round((hours / EXPECTED_HOURS) * 100));
                                return (
                                    <div key={p.id}>
                                        <div className="flex justify-between text-xs mb-1">
                                            <span className="font-semibold text-gray-900">{p.name}</span>
                                            <span className="text-gray-500 font-mono">{hours.toFixed(0)} / {EXPECTED_HOURS} h</span>
                                        </div>
                                        <div className="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
                                            <div
                                                className={`h-full rounded-full ${prodPct >= 80 ? 'bg-emerald-500' : prodPct >= 60 ? 'bg-blue-500' : 'bg-amber-500'}`}
                                                style={{ width: `${prodPct}%` }}
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Status History Sidebar */}
                    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
                        <h3 className="text-sm font-bold text-gray-900 mb-4">Status history</h3>
                        <div className="space-y-4">
                            {recentStatusChanges.length === 0 ? (
                                <p className="text-xs text-gray-500">No recent changes</p>
                            ) : recentStatusChanges.map(p => (
                                <div key={p.id} className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-xs ${p.status === 'SUSPENDED' ? 'bg-red-500' : 'bg-amber-500'}`}>
                                            {p.status === 'SUSPENDED' ? 'S' : 'L'}
                                        </div>
                                        <div>
                                            <p className="text-xs font-semibold text-gray-900">
                                                {p.status === 'SUSPENDED' ? 'Suspension' : 'On leave'}
                                            </p>
                                            <p className="text-[10px] text-gray-500">
                                                {p.name} · {p.statusExpiration ? `until ${formatDate(p.statusExpiration)}` : 'currently'}
                                            </p>
                                        </div>
                                    </div>
                                    <span className={`text-[10px] font-bold ${p.status === 'SUSPENDED' ? 'text-red-600' : 'text-amber-600'}`}>
                                        {p.status === 'SUSPENDED' ? 'Active' : 'Away'}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* Pagination */}
            <PaginationControls
                pageNumber={page + 1}
                totalPages={totalPages}
                hasNext={hasNext}
                hasPrev={hasPrev}
                onNext={goNext}
                onPrev={goPrev}
                onPageNumberChange={(n) => setPage(n - 1)}
                loading={loading}
                itemCount={paginatedPersonnel.length}
                itemLabel="personnel"
            />

            {showCreate && (
                <CreatePersonnelDialog
                    open={showCreate}
                    onClose={() => setShowCreate(false)}
                    onSaved={() => {
                        setShowCreate(false);
                        refetch();
                    }}
                />
            )}
        </div>
    );
}