import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Utensils, Shield, FlaskConical } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/Button';
import type { UserRole } from '../features/donations/types/donation';

const demoRoles: { role: UserRole; label: string; description: string; icon: React.ReactNode }[] = [
  {
    role: 'PROVIDER',
    label: 'Food Provider',
    description: 'Hotels, restaurants, canteens, bakeries',
    icon: <Utensils className="size-5 text-emerald-400" />,
  },
  {
    role: 'RECIPIENT',
    label: 'Recipient Organisation',
    description: 'NGOs, shelters, food banks',
    icon: <FlaskConical className="size-5 text-blue-400" />,
  },
  {
    role: 'ADMIN',
    label: 'Admin',
    description: 'Platform administrator',
    icon: <Shield className="size-5 text-violet-400" />,
  },
];

export function LoginPage() {
  const { login, loginAsDemo, isDemo } = useAuth();
  const navigate = useNavigate();

  // Supabase auth form
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [error, setError]       = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  async function handleSupabaseLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setIsLoading(false);
    }
  }

  function handleDemoLogin(role: UserRole) {
    loginAsDemo(role);
    if (role === 'PROVIDER') navigate('/provider');
    else if (role === 'RECIPIENT') navigate('/recipient');
    else navigate('/admin');
  }

  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center size-14 rounded-2xl bg-emerald-600 shadow-2xl shadow-emerald-900/50 mb-4">
            <Utensils className="size-7 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-gray-100 tracking-tight">
            Re<span className="text-emerald-400">plate</span>
          </h1>
          <p className="text-gray-500 text-sm mt-1">Smart Surplus Food Redistribution</p>
        </div>

        {/* Demo Mode section */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 mb-4">
          <div className="flex items-center gap-2 mb-1">
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-900/40 text-amber-300 border border-amber-800">
              🧪 Demo Mode
            </span>
          </div>
          <p className="text-xs text-gray-500 mb-4">
            Sign in instantly with demo data. No credentials required.
          </p>

          <div className="space-y-2">
            {demoRoles.map(({ role, label, description, icon }) => (
              <button
                key={role}
                id={`demo-login-${role.toLowerCase()}`}
                onClick={() => handleDemoLogin(role)}
                className="w-full flex items-center gap-4 p-3 rounded-xl bg-gray-800 hover:bg-gray-750 border border-gray-700 hover:border-gray-600 transition-colors text-left"
              >
                <div className="size-9 rounded-lg bg-gray-700 flex items-center justify-center shrink-0">
                  {icon}
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-200">{label}</p>
                  <p className="text-xs text-gray-500">{description}</p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Supabase auth section */}
        {!isDemo && (
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
            <h2 className="text-sm font-semibold text-gray-300 mb-4">Sign in with Supabase</h2>
            <form onSubmit={handleSupabaseLogin} className="space-y-3">
              <div>
                <label htmlFor="email" className="form-label">Email</label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="form-input"
                  placeholder="you@example.com"
                  required
                />
              </div>
              <div>
                <label htmlFor="password" className="form-label">Password</label>
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="form-input"
                  placeholder="••••••••"
                  required
                />
              </div>
              {error && (
                <p className="text-xs text-red-400">{error}</p>
              )}
              <Button type="submit" size="md" className="w-full" isLoading={isLoading}>
                Sign in
              </Button>
            </form>
          </div>
        )}

        {isDemo && (
          <p className="text-center text-xs text-gray-600 mt-4">
            Supabase not configured — running in demo mode.
            See <code className="font-mono text-[10px] bg-gray-800 px-1 rounded">.env.example</code> to enable live mode.
          </p>
        )}
      </div>
    </div>
  );
}
