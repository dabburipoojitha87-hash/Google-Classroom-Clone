import { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check for stored session on mount
    const stored = localStorage.getItem('classroom_user');
    if (stored) {
      try {
        setUser(JSON.parse(stored));
      } catch {
        localStorage.removeItem('classroom_user');
      }
    }
    setLoading(false);
  }, []);

  async function hashPassword(password) {
    const encoder = new TextEncoder();
    const data = encoder.encode(password);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  }

  async function register(name, email, password, role) {
    const hashedPassword = await hashPassword(password);

    // Check if email already exists
    const { data: existing } = await supabase
      .from('users')
      .select('user_id')
      .eq('email', email)
      .single();

    if (existing) {
      throw new Error('An account with this email already exists');
    }

    const { data, error } = await supabase
      .from('users')
      .insert([{ name, email, password: hashedPassword, role }])
      .select()
      .single();

    if (error) throw error;

    const userData = {
      user_id: data.user_id,
      name: data.name,
      email: data.email,
      role: data.role,
      created_at: data.created_at,
    };

    setUser(userData);
    localStorage.setItem('classroom_user', JSON.stringify(userData));
    return userData;
  }

  async function login(email, password) {
    const hashedPassword = await hashPassword(password);

    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('email', email)
      .eq('password', hashedPassword)
      .single();

    if (error || !data) {
      throw new Error('Invalid email or password');
    }

    const userData = {
      user_id: data.user_id,
      name: data.name,
      email: data.email,
      role: data.role,
      created_at: data.created_at,
    };

    setUser(userData);
    localStorage.setItem('classroom_user', JSON.stringify(userData));
    return userData;
  }

  function logout() {
    setUser(null);
    localStorage.removeItem('classroom_user');
  }

  const value = {
    user,
    loading,
    login,
    register,
    logout,
    isTeacher: user?.role === 'teacher',
    isStudent: user?.role === 'student',
    isAdmin: user?.role === 'admin',
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
