import { MoreHorizontal, Eye, Edit, Trash2, Wrench } from 'lucide-react';
import { formatCurrency, formatDate, formatNumber } from '@/utils/formatters';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
    DataTable, DataTableHeader, DataTableHead, DataTableBody, DataTableRow, DataTableCell,
} from '@/components/shared/DataTable';
import EquipmentStatusBadge from './EquipmentStatusBadge';

const fmtMonths = (m) => {
    if (m == null) return '—';
    if (m < 12) return `${m} mo`;
    const years = m / 12;
    return Number.isInteger(years) ? `${years} yr` : `${m} mo`;
};

/**
 * @param {object} props
 * @param {Array}  props.equipment
 * @param {boolean} props.loading
 * @param {any}    props.error
 * @param {Map<string,string>} props.pondsMap  — pondId → name
 * @param {boolean} props.isMaster
 * @param {Function} props.onView
 * @param {Function} props.onEdit
 * @param {Function} props.onDelete
 */
export default function EquipmentTable({
                                           equipment,
                                           loading,
                                           error,
                                           pondsMap = new Map(),
                                           isMaster,
                                           onView,
                                           onEdit,
                                           onDelete,
                                       }) {
    const columnCount = isMaster ? 7 : 6;
    const isEmpty = !loading && !error && equipment.length === 0;

    return (
        <div className="rounded-xl border bg-white shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
                <DataTable>
                    <DataTableHeader>
                        <DataTableHead>Equipment</DataTableHead>
                        <DataTableHead>Pond</DataTableHead>
                        <DataTableHead align="right">Power</DataTableHead>
                        <DataTableHead align="right" className="hidden md:table-cell">Purchase</DataTableHead>
                        <DataTableHead className="hidden lg:table-cell">Depreciation</DataTableHead>
                        <DataTableHead>Next service</DataTableHead>
                        {isMaster && <DataTableHead align="right" className="w-[60px]">Actions</DataTableHead>}
                    </DataTableHeader>
                    <DataTableBody>
                        {loading ? (
                            <DataTableRow>
                                <DataTableCell colSpan={columnCount} className="text-center py-10 text-muted-foreground">
                                    Loading equipment…
                                </DataTableCell>
                            </DataTableRow>
                        ) : error ? (
                            <DataTableRow>
                                <DataTableCell colSpan={columnCount} className="text-center py-10 text-red-500">
                                    {typeof error === 'string' ? error : 'Failed to load equipment.'}
                                </DataTableCell>
                            </DataTableRow>
                        ) : isEmpty ? (
                            <DataTableRow>
                                <DataTableCell colSpan={columnCount} className="py-12">
                                    <div className="flex flex-col items-center text-center gap-2">
                                        <Wrench className="h-10 w-10 text-muted-foreground opacity-40" />
                                        <p className="text-sm text-muted-foreground">No equipment yet.</p>
                                    </div>
                                </DataTableCell>
                            </DataTableRow>
                        ) : equipment.map((e) => {
                            const pondName = e.pondId ? (pondsMap.get(e.pondId) || 'Pond') : 'Farm-wide';
                            return (
                                <DataTableRow
                                    key={e.id}
                                    onClick={() => onView?.(e)}
                                    className="cursor-pointer hover:bg-gray-50 transition-colors"
                                >
                                    <DataTableCell>
                                        <div className="font-semibold text-gray-900 break-words">{e.name}</div>
                                        <div className="mt-1">
                                            <span className="inline-flex items-center text-[11px] font-medium px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                                                {e.equipmentType}
                                            </span>
                                        </div>
                                    </DataTableCell>
                                    <DataTableCell>
                                        <span className={`text-xs ${e.pondId ? 'text-blue-700 font-medium' : 'text-gray-400 italic'}`}>
                                            {pondName}
                                        </span>
                                    </DataTableCell>
                                    <DataTableCell align="right" className="font-mono text-sm whitespace-nowrap">
                                        {e.powerKw != null ? `${formatNumber(e.powerKw, { maximumFractionDigits: 2 })} kW` : '—'}
                                    </DataTableCell>
                                    <DataTableCell align="right" className="hidden md:table-cell">
                                        {e.purchaseCost != null ? (
                                            <div>
                                                <div className="font-mono text-sm">
                                                    {formatCurrency(e.purchaseCost, e.purchaseCurrency || 'XAF')}
                                                </div>
                                                {e.purchaseDate && (
                                                    <div className="text-[11px] text-muted-foreground">
                                                        {formatDate(e.purchaseDate)}
                                                    </div>
                                                )}
                                            </div>
                                        ) : '—'}
                                    </DataTableCell>
                                    <DataTableCell className="hidden lg:table-cell text-sm">
                                        {e.depreciationMonths != null ? fmtMonths(e.depreciationMonths) : '—'}
                                    </DataTableCell>
                                    <DataTableCell>
                                        {e.nextServiceOn ? (
                                            <div className="space-y-1">
                                                <div className="text-sm whitespace-nowrap">{formatDate(e.nextServiceOn)}</div>
                                                <EquipmentStatusBadge nextServiceOn={e.nextServiceOn} />
                                            </div>
                                        ) : (
                                            <span className="text-muted-foreground text-sm">—</span>
                                        )}
                                    </DataTableCell>
                                    {isMaster && (
                                        <DataTableCell align="right" onClick={(ev) => ev.stopPropagation()}>
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" size="icon">
                                                        <MoreHorizontal className="h-4 w-4 text-gray-400" />
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end">
                                                    <DropdownMenuItem onClick={() => onView?.(e)}>
                                                        <Eye className="h-4 w-4 mr-2" /> View
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem onClick={() => onEdit?.(e)}>
                                                        <Edit className="h-4 w-4 mr-2" /> Edit
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem onClick={() => onDelete?.(e)} className="text-red-600">
                                                        <Trash2 className="h-4 w-4 mr-2" /> Delete
                                                    </DropdownMenuItem>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </DataTableCell>
                                    )}
                                </DataTableRow>
                            );
                        })}
                    </DataTableBody>
                </DataTable>
            </div>
        </div>
    );
}