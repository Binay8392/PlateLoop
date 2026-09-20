import type { ReactNode } from 'react';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { useAuth } from '../../context/AuthContext';

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const { isDemo } = useAuth();

  return (
    <div className="flex h-screen overflow-hidden bg-gray-950">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header />
        {/* Demo mode banner — clearly labels this as a development/demo session */}
        {isDemo && (
          <div className="demo-banner shrink-0">
            🧪 Demo Mode — using local mock data. Configure{' '}
            <code className="font-mono bg-amber-900/40 px-1 rounded text-[10px]">.env</code>{' '}
            with Supabase credentials to switch to live mode.
          </div>
        )}
        <main className="flex-1 overflow-y-auto px-6 py-6">
          {children}
        </main>
      </div>
    </div>
  );
}

