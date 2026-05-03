'use client';

import { useAuth } from '@/components/auth/AuthProvider';
import { motion } from 'motion/react';
import { BookOpen, LogIn, Sparkles } from 'lucide-react';

export default function LoginView() {
  const { login } = useAuth();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card max-w-md w-full text-center"
      >
        <div className="mb-6 flex justify-center">
          <div className="p-4 bg-white/10 rounded-full">
            <Sparkles className="h-12 w-12 text-liquid-cyan" />
          </div>
        </div>
        <h1 className="text-4xl font-bold mb-2 tracking-tight">Aetheria</h1>
        <p className="text-white/60 mb-8 px-4">
          Your personal academic intelligence. Upload course materials and master any subject with dual-phase search.
        </p>
        <button
          onClick={login}
          className="glass-btn glass-btn-primary w-full py-4 text-lg"
        >
          <LogIn className="h-5 w-5" />
          Sign in with Google
        </button>
        <div className="mt-8 grid grid-cols-3 gap-4 text-xs font-medium uppercase tracking-widest text-white/30">
          <div className="flex flex-col items-center">
            <BookOpen className="h-4 w-4 mb-2" />
            <span>Local Context</span>
          </div>
          <div className="flex flex-col items-center">
            <BoxIcon className="h-4 w-4 mb-2" />
            <span>Global Search</span>
          </div>
          <div className="flex flex-col items-center">
            <GraduationCap className="h-4 w-4 mb-2" />
            <span>Smart Quizzes</span>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

function BoxIcon(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m7.5 4.27 9 5.15" />
      <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
      <path d="m3.3 7 8.7 5 8.7-5" />
      <path d="M12 22V12" />
    </svg>
  );
}

function GraduationCap(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
      <path d="M6 12v5c0 2 2 3 6 3s6-1 6-3v-5" />
    </svg>
  );
}
