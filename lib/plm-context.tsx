"use client";

import { createContext, useContext, useState, useEffect, ReactNode } from "react";

export type UserRole = 'Engineering User' | 'Approver' | 'Operations User' | 'Admin';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
}

interface PLMContextType {
  user: User | null;
  setUser: (user: User | null) => void;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  signup: (name: string, email: string, password: string, role: string) => Promise<{ success: boolean, error?: string }>;
  logout: () => void;
  updateUserRole: (role: UserRole) => void;
}

const PLMContext = createContext<PLMContextType | undefined>(undefined);

export function PLMProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);

  // Restore user from localStorage on mount
  useEffect(() => {
    const stored = localStorage.getItem("plm_user");
    if (stored) {
      try {
        setUser(JSON.parse(stored));
      } catch {
        localStorage.removeItem("plm_user");
      }
    }
  }, []);

  // Persist user to localStorage
  useEffect(() => {
    if (user) {
      localStorage.setItem("plm_user", JSON.stringify(user));
    } else {
      localStorage.removeItem("plm_user");
    }
  }, [user]);

  const login = async (email: string, password: string): Promise<boolean> => {
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      if (!res.ok) return false;

      const data = await res.json();
      setUser(data.user);
      return true;
    } catch {
      return false;
    }
  };

  const signup = async (name: string, email: string, password: string, role: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, role }),
      });

      const data = await res.json();

      if (!res.ok) {
        return { success: false, error: data.error || "Signup failed" };
      }

      setUser(data.user);
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || "Network error" };
    }
  };

  const logout = () => {
    setUser(null);
  };

  const updateUserRole = (role: UserRole) => {
    if (user) {
      setUser({ ...user, role });
    }
  };

  return (
    <PLMContext.Provider
      value={{
        user,
        setUser,
        isAuthenticated: !!user,
        login,
        signup,
        logout,
        updateUserRole,
      }}
    >
      {children}
    </PLMContext.Provider>
  );
}

export function usePLM() {
  const context = useContext(PLMContext);
  if (context === undefined) {
    throw new Error("usePLM must be used within a PLMProvider");
  }
  return context;
}
