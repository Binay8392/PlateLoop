import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  PlusCircle,
  List,
  Users,
  ShieldCheck,
  LogOut,
  Utensils,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { cn } from '../../lib/utils';

interface NavItem {
  to: string;
  icon: React.ReactNode;
  label: string;
  roles?: string[];
}

const navItems: NavItem[] = [
  { to: '/provider',        icon: <LayoutDashboard className="size-4" />, label: 'Dashboard',      roles: ['PROVIDER'] },
  { to: '/provider/create', icon: <PlusCircle      className="size-4" />, label: 'Create Donation', roles: ['PROVIDER'] },
  { to: '/provider/my',     icon: <List            className="size-4" />, label: 'My Donations',    roles: ['PROVIDER'] },
  { to: '/recipient',       icon: <LayoutDashboard className="size-4" />, label: 'Dashboard',      roles: ['RECIPIENT'] },
  { to: '/recipient/browse',icon: <Utensils        className="size-4" />, label: 'Browse Food',    roles: ['RECIPIENT'] },
  { to: '/admin',           icon: <ShieldCheck     className="size-4" />, label: 'Admin',          roles: ['ADMIN'] },
  { to: '/admin/orgs',      icon: <Users           className="size-4" />, label: 'Organisations',  roles: ['ADMIN'] },
];

export function Sidebar() {
  const { user, logout } = useAuth();
  const location = useLocation();

  const visibleItems = navItems.filter(
    (item) => !item.roles || (user && item.roles.includes(user.role)),
  );

  return (
    <aside className="w-56 shrink-0 bg-gray-900 border-r border-gray-800 flex flex-col h-full">
      {/* Logo */}
      <div className="px-4 py-5 border-b border-gray-800">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="size-8 rounded-lg bg-emerald-600 flex items-center justify-center shadow-lg shadow-emerald-900/50">
            <Utensils className="size-4 text-white" />
          </div>
          <span className="text-lg font-bold text-gray-100 tracking-tight">
            Re<span className="text-emerald-400">plate</span>
          </span>
        </Link>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {visibleItems.map((item) => {
          const isActive = location.pathname === item.to ||
            (item.to !== '/provider' && item.to !== '/recipient' && item.to !== '/admin' &&
             location.pathname.startsWith(item.to));
          return (
            <Link
              key={item.to}
              to={item.to}
              className={cn(
                'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                isActive
                  ? 'bg-emerald-900/40 text-emerald-400 border border-emerald-800/50'
                  : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800',
              )}
            >
              {item.icon}
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* User info + logout */}
      {user && (
        <div className="px-3 py-4 border-t border-gray-800">
          <div className="px-3 py-2 mb-2">
            <p className="text-sm font-medium text-gray-200 truncate">{user.name}</p>
            <p className="text-xs text-gray-500 capitalize">{user.role.toLowerCase()}</p>
          </div>
          <button
            onClick={() => void logout()}
            className="flex items-center gap-3 w-full px-3 py-2 rounded-lg text-sm text-gray-400 hover:text-gray-200 hover:bg-gray-800 transition-colors"
          >
            <LogOut className="size-4" />
            Sign out
          </button>
        </div>
      )}
    </aside>
  );
}
