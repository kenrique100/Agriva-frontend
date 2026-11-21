import { cn } from "@/lib/utils";

export default function PageHeader({
                                       title,
                                       subtitle,
                                       actions,
                                       tabs,
                                       activeTab,
                                       onTabChange
                                   }) {
    return (
        <div className="flex flex-col gap-4 mb-6">
            {/* Top Row: Title & Actions */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 tracking-tight">{title}</h1>
                    {subtitle && <p className="text-sm text-gray-500 mt-1">{subtitle}</p>}
                </div>
                {actions && (
                    <div className="flex items-center gap-2 w-full sm:w-auto">
                        {actions}
                    </div>
                )}
            </div>

            {/* Sub-navigation Tabs (Optional) */}
            {tabs && tabs.length > 0 && (
                <div className="flex items-center gap-6 border-b border-gray-200 mt-2 overflow-x-auto scrollbar-hide">
                    {tabs.map((tab) => (
                        <button
                            key={tab.value}
                            onClick={() => onTabChange(tab.value)}
                            className={cn(
                                "pb-3 text-sm font-medium transition-colors border-b-2 whitespace-nowrap",
                                activeTab === tab.value
                                    ? "border-[#0B4E2E] text-[#0B4E2E]"
                                    : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                            )}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}