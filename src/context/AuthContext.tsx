/**
 * AuthContext.tsx — Authentication and repository context
 *
 * Provides:
 *   1. The current authenticated user (or demo user in mock mode)
 *   2. The DonationRepository instance (Supabase or Mock)
 *   3. Login / logout / role-switching (demo mode)
 *
 * WHY combine auth and repository here:
 *   The repository selection depends on whether Supabase is configured.
 *   Centralising this decision prevents scattered `if (supabase)` checks
 *   throughout the codebase — consumers just use the repository from context.
 *
 * DEMO MODE vs SUPABASE MODE is clearly displayed in the UI so evaluators
 * understand exactly what they are interacting with.
 */

import { useState, useEffect, useCallback, type ReactNode } from "react";

import type {
  UserProfile,
  UserRole,
} from "../features/donations/types/donation";
import type { DonationRepository } from "../repositories/donationRepository";
import { MockDonationRepository } from "../repositories/mockDonationRepository";
import { SupabaseDonationRepository } from "../repositories/supabaseDonationRepository";
import { supabase, isSupabaseConfigured } from "../lib/supabase";
import { DEMO_USERS } from "../lib/mockData";

// ─── Context shape ─────────────────────────────────────────────────────────────

import { AuthContext } from "./useAuth";
// ─── Singleton repository instances (avoid re-creating on every render) ────────

const mockRepository = new MockDonationRepository();
const supabaseRepository = isSupabaseConfigured()
  ? new SupabaseDonationRepository(supabase!)
  : null;

// ─── Provider ─────────────────────────────────────────────────────────────────

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(() =>
    isSupabaseConfigured()
      ? null
      : (DEMO_USERS.find(
          (u) => u.role === sessionStorage.getItem("demo_role"),
        ) ?? null),
  );
  const [isLoading, setIsLoading] = useState(isSupabaseConfigured);
  const isDemo = !isSupabaseConfigured();

  // Select repository based on configuration
  const repository: DonationRepository = supabaseRepository ?? mockRepository;

  // ── Supabase session bootstrap ─────────────────────────────────────────────

  useEffect(() => {
    if (!supabase) return;
    async function loadSupabaseProfile(userId: string): Promise<void> {
      if (!supabase) return;
      const { data } = await supabase
        .from("profiles")
        .select("*, organizations(*)")
        .eq("id", userId)
        .maybeSingle();

      if (data) {
        setUser({
          id: data.id as string,
          name: data.name as string,
          email: data.email as string,
          role: data.role as UserRole,
          organisationId: data.organization_id as string | undefined,
          createdAt: data.created_at as string,
        });
      }
    }

    // Hydrate user from existing Supabase session
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (session?.user) {
        await loadSupabaseProfile(session.user.id);
      }
      setIsLoading(false);
    });

    // Listen for auth state changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user) {
        await loadSupabaseProfile(session.user.id);
      } else {
        setUser(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // ── Login ──────────────────────────────────────────────────────────────────

  const login = useCallback(
    async (email: string, password: string): Promise<void> => {
      if (!supabase)
        throw new Error("Supabase is not configured. Use demo mode.");
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) throw new Error(error.message);
    },
    [],
  );

  const loginAsDemo = useCallback((role: UserRole): void => {
    const demoUser = DEMO_USERS.find((u) => u.role === role) ?? DEMO_USERS[0];
    sessionStorage.setItem("demo_role", role);
    setUser(demoUser);
  }, []);

  // ── Logout ─────────────────────────────────────────────────────────────────

  const logout = useCallback(async (): Promise<void> => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    sessionStorage.removeItem("demo_role");
    setUser(null);
  }, []);

  const currentUserRole = user?.role;
  const toggleDemoMode = useCallback(() => {
    sessionStorage.removeItem("demo");
    location.assign("/");
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        repository,
        isDemo,
        isLoading,
        currentUserRole,
        toggleDemoMode,
        login,
        loginAsDemo,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
