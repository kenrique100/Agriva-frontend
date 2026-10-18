import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function Login() {
    const [emailOrUsername, setEmailOrUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const { login } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            setError('');
            await login(emailOrUsername, password);
            navigate('/dashboard');
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to login');
        }
    };

    return (
        <form className="space-y-6" onSubmit={handleSubmit}>
            {error && <div className="text-red-600 text-sm text-center bg-red-50 p-2 rounded">{error}</div>}
            <div>
                <label className="block text-sm font-medium text-gray-700">Email or Username</label>
                <input type="text" required className="input-field mt-1" value={emailOrUsername} onChange={(e) => setEmailOrUsername(e.target.value)} />
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700">Password</label>
                <input type="password" required className="input-field mt-1" value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            <button type="submit" className="w-full btn-primary">Sign in</button>
            <div className="text-sm text-center">
                <Link to="/register" className="text-primary-600 hover:text-primary-500">Don't have a farm? Register as a Master</Link>
            </div>
        </form>
    );
}