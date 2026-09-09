import { useAuth } from '../../context/AuthContext';
import { Database, UserCheck, Shield, Utensils } from 'lucide-react';

export function Header() {
  const { user, isDemo, toggleDemoMode, currentUserRole } = useAuth();

  const getRoleBadge = () => {
    switch (currentUserRole) {
      case 'FOOD_PROVIDER':
        return <span className="text-xs bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2 py-0.5 rounded-full font-medium">Donor</span>;
      case 'RECIPIENT_NGO':
        return <span className="text-xs bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-full font-medium">NGO Recipient</span>;
      case 'PLATFORM_ADMIN':
        return <span className="text-xs bg-purple-500/10 text-purple-400 border border-purple-500/20 px-2 py-0.5 rounded-full font-medium">Admin</span>;
    }
  };

  return (
    <header className="h-16 border-b border-gray-800 bg-gray-900/60 backdrop-blur px-6 flex items-center justify-between shrink-0">
      <div className="flex items-center gap-3">
        <h2 className="text-sm font-medium text-gray-300">
          Smart Surplus Food Redistribution Platform
        </h2>
        <span className="text-xs px-2 py-0.5 rounded bg-gray-800 text-gray-400 font-mono">
          v0.2.0-week2
        </span>
      </div>

      <div className="flex items-center gap-4">
        {/* Repository engine mode toggle */}
        <button
          onClick={toggleDemoMode}
          title="Click to toggle between Mock repository and Supabase repository"
          className="flex items-center gap-1.5 text-xs bg-gray-800 hover:bg-gray-750 border border-gray-700 text-gray-300 px-3 py-1.5 rounded-md transition"
        >
          <Database className="w-3.5 h-3.5 text-amber-400" />
          <span>{isDemo ? 'Mock Repository' : 'Supabase Live'}</span>
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse ml-1" />
        </button>

        {/* User Info */}
        {user && (
          <div className="flex items-center gap-3 pl-3 border-l border-gray-800">
            <div className="w-8 h-8 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-xs border border-emerald-500/30">
              {user.name.charAt(0)}
            </div>
            <div className="hidden sm:block text-left">
              <div className="text-xs font-semibold text-gray-200 leading-tight">
                {user.name}
              </div>
              <div className="flex items-center gap-1.5 mt-0.5">
                {getRoleBadge()}
              </div>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
