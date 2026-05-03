'use client';

import { useAuth } from '@/components/auth/AuthProvider';
import LoginView from '@/components/auth/LoginView';
import Dashboard from '@/components/dashboard/Dashboard';

export default function Home() {
  const { user } = useAuth();

  return (
    <main>
      {!user ? <LoginView /> : <Dashboard />}
    </main>
  );
}
