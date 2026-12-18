import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

export function DataTable({ children, className }) {
    return (
        <div className={cn("w-full overflow-x-auto rounded-xl border border-gray-100 bg-white shadow-sm", className)}>
            <Table className="w-full text-left">
                {children}
            </Table>
        </div>
    );
}

export function DataTableHeader({ children, className, actions }) {
    return (
        <TableHeader className={cn("bg-white border-b border-gray-100", className)}>
            <TableRow className="hover:bg-transparent">
                {children}
                {actions && (
                    <TableHead className="text-right py-3 px-4">
                        {actions}
                    </TableHead>
                )}
            </TableRow>
        </TableHeader>
    );
}

export function DataTableHead({ children, className, align = "left" }) {
    return (
        <TableHead className={cn(
            "h-10 px-4 text-[11px] font-bold text-gray-400 uppercase tracking-wider",
            align === "right" && "text-right",
            align === "center" && "text-center",
            className
        )}>
            {children}
        </TableHead>
    );
}

export function DataTableBody({ children }) {
    return <TableBody className="[&_tr:last-child]:border-0">{children}</TableBody>;
}

export function DataTableRow({ children, className, onClick }) {
    return (
        <TableRow
            onClick={onClick}
            className={cn(
                "border-b border-gray-50 hover:bg-gray-50/50 transition-colors cursor-default",
                onClick && "cursor-pointer",
                className
            )}
        >
            {children}
        </TableRow>
    );
}

export function DataTableCell({ children, className, align = "left", ...props }) {
    return (
        <TableCell {...props} className={cn(
            "px-4 py-3 text-sm text-gray-700",
            align === "right" && "text-right",
            align === "center" && "text-center",
            className
        )}>
            {children}
        </TableCell>
    );
}