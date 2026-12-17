import { createContext, useContext } from "react";
import type {
  UserProfile,
  UserRole,
} from "../features/donations/types/donation";
import type { DonationRepository } from "../repositories/donationRepository";
interface AuthContextValue {
  user: UserProfile | null;
  repository: DonationRepository;
  isDemo: boolean; // true when running with mock data
  isLoading: boolean;
  currentUserRole: UserRole | undefined;
  toggleDemoMode: () => void;
  login: (email: string, password: string) => Promise<void>;
  loginAsDemo: (role: UserRole) => void; // instant demo login
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
