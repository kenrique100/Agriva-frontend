import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../../services/api';

export default function RegisterMaster() {
    const [formData, setFormData] = useState({ email: '', username: '', password: '', farmName: '' });
    const [error, setError] = useState('');
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            setError('');
            await api.post('/users/register/master', formData);
            navigate('/login');
        } catch (err) {
            setError(err.response?.data?.message || 'Registration failed. Check your inputs.');
        }
    };

    return (
        <form className="space-y-4" onSubmit={handleSubmit}>
            {error && <div className="text-red-600 text-sm bg-red-50 p-2 rounded">{error}</div>}
            <div>
                <label className="block text-sm font-medium text-gray-700">Email</label>
                <input type="email" required className="input-field mt-1" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700">Username</label>
                <input type="text" className="input-field mt-1" value={formData.username} onChange={e => setFormData({...formData, username: e.target.value})} />
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700">Password</label>
                <input type="password" required className="input-field mt-1" value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} />
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700">Farm Name</label>
                <input type="text" required className="input-field mt-1" value={formData.farmName} onChange={e => setFormData({...formData, farmName: e.target.value})} />
            </div>
            <button type="submit" className="w-full btn-primary mt-4">Register Farm</button>
            <div className="text-sm text-center mt-2">
                <Link to="/login" className="text-primary-600 hover:text-primary-500">Already have an account? Sign in</Link>
            </div>
        </form>
    );
}