import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../../services/api';

export default function RegisterMaster() {
    const [formData, setFormData] = useState({ email: '', username: '', password: '', farmName: '' });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            setError('');
            await api.post('/users/register/master', formData);
            navigate('/login');
        } catch (err) {
            setError(err.response?.data?.message || 'Registration failed. Check your inputs.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <form className="space-y-4" onSubmit={handleSubmit}>
            {error && (
                <div className="text-red-600 text-sm bg-red-50 p-3 rounded-lg border border-red-100">
                    {error}
                </div>
            )}

            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input
                    type="email"
                    required
                    className="input-field"
                    value={formData.email}
                    onChange={e => setFormData({...formData, email: e.target.value})}
                    placeholder="master@farm.com"
                />
            </div>

            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Username (Optional)</label>
                <input
                    type="text"
                    className="input-field"
                    value={formData.username}
                    onChange={e => setFormData({...formData, username: e.target.value})}
                    placeholder="johndoe"
                />
            </div>

            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                <input
                    type="password"
                    required
                    className="input-field"
                    value={formData.password}
                    onChange={e => setFormData({...formData, password: e.target.value})}
                    placeholder="Min. 6 characters"
                />
            </div>

            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Farm Name</label>
                <input
                    type="text"
                    required
                    className="input-field"
                    value={formData.farmName}
                    onChange={e => setFormData({...formData, farmName: e.target.value})}
                    placeholder="e.g. Green Valley Farms"
                />
            </div>

            <div className="pt-2">
                <button type="submit" disabled={loading} className="w-full btn-primary py-2.5">
                    {loading ? 'Registering...' : 'Register Farm'}
                </button>
            </div>

            <div className="text-sm text-center mt-4">
                <span className="text-gray-600">Already have an account? </span>
                <Link to="/login" className="font-medium text-primary-600 hover:text-primary-500">
                    Sign in
                </Link>
            </div>
        </form>
    );
}