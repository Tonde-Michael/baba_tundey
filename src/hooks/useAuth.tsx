import { useState, useEffect, createContext, useContext, ReactNode } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';

type AppRole = 'admin' | 'ceo' | 'manager' | 'supervisor' | 'cashier' | 'driver' | 'student_vendor' | 'customer';

interface Profile {
  user_id: string;
  user_code: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  is_student?: boolean;
  student_id?: string | null;
  wants_vendor?: boolean;
  vendor_status?: string;
}

export interface SignUpInput {
  fullName: string;
  phone: string;
  password: string;
  email?: string;
  isStudent: boolean;
  wantsVendor: boolean;
  studentId?: string;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  roles: AppRole[];
  loading: boolean;
  signIn: (userCode: string, password: string) => Promise<{ error: any; redirectTo?: string }>;
  signUpCustomer: (input: SignUpInput) => Promise<{ error: any; userCode?: string }>;
  signOut: () => Promise<void>;
  hasRole: (roles: AppRole | AppRole[]) => boolean;
  primaryRole: () => AppRole;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Synthetic email for user-code auth (users never see this)
const SYNTHETIC_DOMAIN = 'babatunde.local';
const codeToEmail = (code: string) => `${code.toLowerCase()}@${SYNTHETIC_DOMAIN}`;

const ROLE_PRIORITY: AppRole[] = ['admin', 'ceo', 'manager', 'supervisor', 'cashier', 'driver', 'student_vendor', 'customer'];

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [loading, setLoading] = useState(true);

  const loadUserData = async (uid: string) => {
    const [{ data: prof }, { data: roleRows }] = await Promise.all([
      supabase.from('profiles').select('*').eq('user_id', uid).maybeSingle(),
      supabase.from('user_roles').select('role').eq('user_id', uid),
    ]);
    setProfile(prof as any);
    setRoles(((roleRows as any[]) || []).map(r => r.role));
  };

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s);
      setUser(s?.user ?? null);
      if (s?.user) {
        setTimeout(() => loadUserData(s.user.id), 0);
      } else {
        setProfile(null);
        setRoles([]);
      }
      setLoading(false);
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) loadUserData(session.user.id).finally(() => setLoading(false));
      else setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const primaryRole = (): AppRole => {
    for (const r of ROLE_PRIORITY) if (roles.includes(r)) return r;
    return 'customer';
  };

  const getRedirect = (rolesList: AppRole[]): string => {
    if (rolesList.some(r => ['admin', 'ceo', 'supervisor'].includes(r))) return '/admin';
    if (rolesList.includes('manager')) return '/manager';
    if (rolesList.includes('driver')) return '/driver';
    if (rolesList.includes('student_vendor')) return '/vendor';
    return '/';
  };

  const signIn = async (userCode: string, password: string) => {
    const code = userCode.trim().toUpperCase();
    // Resolve code -> stored email (which is the synthetic one)
    const { data: resolved } = await supabase.rpc('resolve_user_code', { _code: code });
    const email = (resolved as string) || codeToEmail(code);
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { error };
    const { data: roleRows } = await supabase.from('user_roles').select('role').eq('user_id', data.user.id);
    const list = ((roleRows as any[]) || []).map(r => r.role as AppRole);
    return { error: null, redirectTo: getRedirect(list) };
  };

  const signUpCustomer = async ({ fullName, phone, password, email, isStudent, wantsVendor, studentId }: SignUpInput) => {
    // Get next customer code via RPC — vendor role is only granted after admin approval
    const { data: code, error: codeErr } = await supabase.rpc('next_user_code', { _role: 'customer' });
    if (codeErr) return { error: codeErr };
    const userCode = code as string;
    const loginEmail = codeToEmail(userCode);
    const { error } = await supabase.auth.signUp({
      email: loginEmail,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/`,
        data: {
          full_name: fullName,
          phone,
          user_code: userCode,
          role: 'customer',
          is_student: isStudent,
          wants_vendor: wantsVendor,
          student_id: studentId || null,
          contact_email: email || null,
        },
      },
    });
    if (error) return { error };
    return { error: null, userCode };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null); setSession(null); setProfile(null); setRoles([]);
  };

  const hasRole = (r: AppRole | AppRole[]) => {
    const arr = Array.isArray(r) ? r : [r];
    return arr.some(x => roles.includes(x));
  };

  return (
    <AuthContext.Provider value={{ user, session, profile, roles, loading, signIn, signUpCustomer, signOut, hasRole, primaryRole }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
