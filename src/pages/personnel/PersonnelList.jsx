import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useFetch } from '@/hooks/useFetch';
import { formatDate } from '@/utils/formatters';
import { Plus, Search, Eye, UserCog } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import PersonnelStatusBadge from '@/components/personnel/PersonnelStatusBadge';

const STATUS_FILTERS = ['', 'ACTIVE', 'ON_LEAVE', 'SUSPENDED', 'TERMINATED'];

export default function PersonnelList() {
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const url = statusFilter ? `/personnel?status=${statusFilter}` : '/personnel';
    const { data: response, loading } = useFetch(url);

    const personnel = response?.content || [];
    const filtered = personnel.filter(p =>
        p.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.nationalId?.includes(searchQuery)
    );

    return (
        <div className="space-y-6">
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

            <div className="rounded-md border bg-white shadow-sm overflow-x-auto">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Name</TableHead>
                            <TableHead>Department</TableHead>
                            <TableHead>Employment</TableHead>
                            <TableHead>Hours (30d)</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            <TableRow><TableCell colSpan={6} className="text-center py-8">Loading...</TableCell></TableRow>
                        ) : filtered.length === 0 ? (
                            <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                                <UserCog className="h-8 w-8 mx-auto mb-2 opacity-40" />
                                No personnel yet — add a sub-user to get started
                            </TableCell></TableRow>
                        ) : filtered.map(p => (
                            <TableRow key={p.id}>
                                <TableCell>
                                    <Link to={`/personnel/${p.id}`} className="font-medium text-gray-900 hover:text-primary-600">
                                        {p.name}
                                    </Link>
                                    <div className="text-xs text-gray-500">{p.email || '—'}</div>
                                </TableCell>
                                <TableCell className="text-sm">{p.department?.replace(/_/g, ' ') || '—'}</TableCell>
                                <TableCell className="text-sm">{p.dateOfEmployment ? formatDate(p.dateOfEmployment) : '—'}</TableCell>
                                <TableCell className="text-sm font-medium">{p.totalHoursWorkedLast30Days?.toFixed(1) || '0.0'} h</TableCell>
                                <TableCell><PersonnelStatusBadge status={p.status} /></TableCell>
                                <TableCell className="text-right">
                                    <div className="flex justify-end gap-2">
                                        <Link to={`/personnel/${p.id}`}>
                                            <Button variant="ghost" size="icon"><Eye className="h-4 w-4" /></Button>
                                        </Link>
                                    </div>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
        </div>
    );
}