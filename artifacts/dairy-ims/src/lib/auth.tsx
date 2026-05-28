import React, { createContext, useContext, useEffect } from "react";
import { useLocation } from "wouter";
import { User, useGetCurrentUser, getGetCurrentUserQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isManager: boolean;
  isEngineer: boolean;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  isLoading: true,
  isManager: false,
  isEngineer: false,
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useLocation();
  const queryClient = useQueryClient();
  
  const { data: user, isLoading, error } = useGetCurrentUser({
    query: {
      queryKey: getGetCurrentUserQueryKey(),
      retry: false,
    }
  });

  useEffect(() => {
    if (!isLoading) {
      if (error && location !== "/login") {
        setLocation("/login");
      } else if (user && location === "/login") {
        setLocation("/dashboard");
      }
    }
  }, [user, isLoading, error, location, setLocation]);

  return (
    <AuthContext.Provider
      value={{
        user: user || null,
        isLoading,
        isManager: user?.role === "manager",
        isEngineer: user?.role === "engineer",
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
