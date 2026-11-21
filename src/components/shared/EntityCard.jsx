import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

export default function EntityCard({
                                       icon: Icon,
                                       title,
                                       subtitle,
                                       badgeText,
                                       badgeVariant = "default",
                                       fields = [],
                                       progress = 0,
                                       progressLabel = "Progress",
                                       progressColor = "bg-emerald-500",
                                       onClick
                                   }) {
    return (
        <div
            onClick={onClick}
            className={cn(
                "bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex flex-col gap-4",
                onClick && "cursor-pointer hover:border-gray-300 transition-colors"
            )}
        >
            {/* Header */}
            <div className="flex justify-between items-start">
                <div className="flex items-center gap-2">
                    {Icon && <Icon className="h-5 w-5 text-gray-400" />}
                    <div>
                        <h4 className="text-sm font-bold text-gray-900">{title}</h4>
                        {subtitle && <p className="text-xs text-gray-500">{subtitle}</p>}
                    </div>
                </div>
                {badgeText && (
                    <Badge variant={badgeVariant} className="text-[10px] uppercase tracking-wider px-2 py-0.5">
                        {badgeText}
                    </Badge>
                )}
            </div>

            {/* Mini Grid */}
            {fields.length > 0 && (
                <div className="grid grid-cols-3 gap-2 py-2 border-t border-b border-gray-50">
                    {fields.map((f, i) => (
                        <div key={i}>
                            <p className="text-[10px] text-gray-400 font-medium uppercase tracking-wider">{f.label}</p>
                            <p className="text-xs font-semibold text-gray-800 mt-0.5">{f.value}</p>
                        </div>
                    ))}
                </div>
            )}

            {/* Progress Bar */}
            <div>
                <div className="flex justify-between items-center mb-1.5">
                    <span className="text-[10px] font-medium text-gray-500">{progressLabel}</span>
                    <span className="text-[10px] font-bold text-gray-700">{progress}%</span>
                </div>
                <div className="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
                    <div
                        className={cn("h-full rounded-full", progressColor)}
                        style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
                    />
                </div>
            </div>
        </div>
    );
}