"use client";

import {
  createContext,
  useContext,
  ReactNode,
} from "react";

import {
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { api, ApiError } from "@/lib/api";
import { User } from "@/types/api";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  error: Error | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({
  children,
}: {
  children: ReactNode;
}) {
  const queryClient = useQueryClient();

  const session = useQuery({
    queryKey: ["auth", "me"],

    queryFn: async () => {
      try {
        return await api<User>("/auth/me");
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          return null;
        }

        throw error;
      }
    },

    retry: false,
    staleTime: 60_000,
    refetchOnWindowFocus: true,
  });

    async function login(email: string, password: string) {
    const user = await api<User>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
    });

    await queryClient.cancelQueries();

    queryClient.removeQueries({
        predicate: (query) => query.queryKey[0] !== "auth",
    });

    queryClient.setQueryData(["auth", "me"], user);
    }

    async function logout() {
    await api("/auth/logout", {
        method: "POST",
    });

    await queryClient.cancelQueries();

    queryClient.removeQueries({
        predicate: (query) => query.queryKey[0] !== "auth",
    });

    queryClient.setQueryData(["auth", "me"], null);
    }

  return (
    <AuthContext.Provider
      value={{
        user: session.data ?? null,
        loading: session.isPending,
        error: session.error,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside AuthProvider"
    );
  }

  return context;
}