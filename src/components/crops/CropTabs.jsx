import { useNavigate, useLocation } from 'react-router-dom';

const TABS = [
    { label: 'Cycles', value: '/crops/cycles' },
    { label: 'Fields', value: '/crops/fields' },
    { label: 'Crop catalog', value: '/crops/catalog' },
    { label: 'Harvests', value: '/crops/harvests' },
];

export default function CropTabs() {
    const navigate = useNavigate();
    const location = useLocation();

    return (
        <div className="flex overflow-x-auto border-b border-gray-200 mb-6">
            {TABS.map(tab => {
                const isActive = location.pathname === tab.value || (tab.value === '/crops/cycles' && location.pathname.startsWith('/crops/cycles/'));
                return (
                    <button
                        key={tab.label}
                        onClick={() => navigate(tab.value)}
                        className={`whitespace-nowrap py-3 px-4 text-sm font-medium border-b-2 transition-colors ${
                            isActive
                                ? 'border-[#0B4E2E] text-[#0B4E2E]'
                                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                        }`}
                    >
                        {tab.label}
                    </button>
                );
            })}
        </div>
    );
}