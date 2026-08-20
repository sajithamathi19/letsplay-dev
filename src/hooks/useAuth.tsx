import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';

type AdminRole = 'store_manager' | 'super_admin' | 'vr_store_manager' | null;

interface AuthContextType {
  user: User | null;
  session: Session | null;
  adminRole: AdminRole;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (email: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const isNetworkFetchError = (error: unknown) => {
  if (!error || typeof error !== 'object') return false;
  const message = 'message' in error ? String((error as { message?: unknown }).message ?? '') : '';
  return message.toLowerCase().includes('failed to fetch');
};

const clearLocalSession = async () => {
  try {
    await supabase.auth.signOut({ scope: 'local' });
  } catch {
    // no-op: local cleanup best-effort
  }
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [adminRole, setAdminRole] = useState<AdminRole>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Fetch admin role from database
  const fetchAdminRole = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('admin_roles')
        .select('role')
        .eq('user_id', userId)
        .maybeSingle();

      if (error) {
        console.error('Error fetching admin role:', error);
        return null;
      }

      return data?.role as AdminRole || null;
    } catch (err) {
      console.error('Error in fetchAdminRole:', err);
      return null;
    }
  };

  useEffect(() => {
    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, newSession) => {
        setSession(newSession);
        setUser(newSession?.user ?? null);

        if (newSession?.user) {
          // Use setTimeout to avoid blocking the auth state change
          setTimeout(async () => {
            const role = await fetchAdminRole(newSession.user.id);
            setAdminRole(role);
          }, 0);
        } else {
          setAdminRole(null);
        }
      }
    );

    // THEN check for existing session
    const initSession = async () => {
      try {
        const { data: { session: existingSession }, error } = await supabase.auth.getSession();

        if (error && isNetworkFetchError(error)) {
          await clearLocalSession();
          setSession(null);
          setUser(null);
          setAdminRole(null);
          return;
        }

        setSession(existingSession);
        setUser(existingSession?.user ?? null);

        if (existingSession?.user) {
          const role = await fetchAdminRole(existingSession.user.id);
          setAdminRole(role);
        }
      } catch (err) {
        if (isNetworkFetchError(err)) {
          await clearLocalSession();
          setSession(null);
          setUser(null);
          setAdminRole(null);
        } else {
          console.error('Error in auth initialization:', err);
        }
      } finally {
        setIsLoading(false);
      }
    };

    void initSession();

    return () => subscription.unsubscribe();
  }, []);

  const signIn = async (email: string, password: string) => {
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });

      if (error && isNetworkFetchError(error)) {
        await clearLocalSession();
        try {
          const { error: retryError } = await supabase.auth.signInWithPassword({ email, password });
          return { error: retryError as Error | null };
        } catch (retryErr) {
          const normalizedRetryError = retryErr instanceof Error
            ? retryErr
            : new Error('Network error. Please try again.');
          return { error: normalizedRetryError };
        }
      }

      return { error: error as Error | null };
    } catch (err) {
      if (isNetworkFetchError(err)) {
        await clearLocalSession();
        try {
          const { error: retryError } = await supabase.auth.signInWithPassword({ email, password });
          return { error: retryError as Error | null };
        } catch (retryErr) {
          const normalizedRetryError = retryErr instanceof Error
            ? retryErr
            : new Error('Network error. Please try again.');
          return { error: normalizedRetryError };
        }
      }

      const normalizedError = err instanceof Error ? err : new Error('Unable to sign in');
      return { error: normalizedError };
    }
  };

  const signUp = async (email: string, password: string) => {
    const { error } = await supabase.auth.signUp({ 
      email, 
      password,
      options: {
        emailRedirectTo: window.location.origin
      }
    });
    return { error: error as Error | null };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
    setAdminRole(null);
  };

  return (
    <AuthContext.Provider value={{ user, session, adminRole, isLoading, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
