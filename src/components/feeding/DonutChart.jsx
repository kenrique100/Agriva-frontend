import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

export default function DonutChart({ title, data, centerValue, centerSub }) {
    return (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
            <h3 className="text-sm font-bold text-gray-900 mb-4">{title}</h3>
            <div className="h-48 relative">
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <Pie
                            data={data}
                            cx="50%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={80}
                            paddingAngle={2}
                            dataKey="value"
                            stroke="none"
                        >
                            {data.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                        </Pie>
                        <Tooltip />
                    </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className="text-lg font-bold text-gray-900">{centerValue}</span>
                    <span className="text-[10px] text-gray-400 uppercase">{centerSub}</span>
                </div>
            </div>
            <div className="space-y-2 mt-4">
                {data.map((item, idx) => (
                    <div key={item.label} className="flex justify-between items-center text-xs">
                        <div className="flex items-center gap-2">
                            {item.icon ? (
                                <span className="text-gray-400">{item.icon}</span>
                            ) : (
                                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                            )}
                            <span className="text-gray-600">{item.label}</span>
                        </div>
                        <span className="font-semibold text-gray-900">
                            {typeof item.value === 'number' ? item.value.toLocaleString() : item.value}
                        </span>
                    </div>
                ))}
            </div>
        </div>
    );
}