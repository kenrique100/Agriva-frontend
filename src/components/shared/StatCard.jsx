import { ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { cn } from "@/lib/utils.js";

export default function StatCard({
                                     title,
                                     value,
                                     trend,
                                     trendUp = true,
                                     icon: Icon,
                                     className
                                 }) {
    return (
        <div className={cn("bg-white rounded-xl border border-gray-100 shadow-sm p-5 flex flex-col justify-between", className)}>
            <div className="flex justify-between items-start mb-2">
                <p className="text-sm font-medium text-gray-500">{title}</p>
                {Icon && (
                    <div className="h-8 w-8 rounded-lg bg-gray-50 flex items-center justify-center">
                        <Icon className="h-4 w-4 text-gray-400" />
                    </div>
                )}
            </div>
            <div>
                <h3 className="text-2xl font-bold text-gray-900 tracking-tight">{value}</h3>
                {trend && (
                    <p className={cn(
                        "text-xs font-medium flex items-center gap-1 mt-2",
                        trendUp ? "text-emerald-600" : "text-red-600"
                    )}>
                        {trendUp ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                        {trend}
                    </p>
                )}
            </div>
        </div>
    );
}