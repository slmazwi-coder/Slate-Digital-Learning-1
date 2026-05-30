'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { GraduationCap, BookOpen, Users, Shield, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { createClient } from '@/lib/supabase/client';
import { cn } from '@/lib/utils';
import { type UserRole } from '@/types';

const roles: {
  id: UserRole;
  label: string;
  description: string;
  icon: React.ReactNode;
  color: string;
  border: string;
  selectedBg: string;
}[] = [
  {
    id: 'learner',
    label: 'Learner',
    description: 'I am a student who wants to access learning materials, track my progress, and submit assignments.',
    icon: <GraduationCap className="h-8 w-8" />,
    color: 'text-green-600 dark:text-green-400',
    border: 'border-green-500',
    selectedBg: 'bg-green-50 dark:bg-green-900/20',
  },
  {
    id: 'teacher',
    label: 'Teacher',
    description: 'I am an educator who creates lessons, manages classes, grades assignments, and tracks student performance.',
    icon: <BookOpen className="h-8 w-8" />,
    color: 'text-blue-600 dark:text-blue-400',
    border: 'border-blue-500',
    selectedBg: 'bg-blue-50 dark:bg-blue-900/20',
  },
  {
    id: 'parent',
    label: 'Parent / Guardian',
    description: 'I am a parent or guardian who wants to monitor my child\'s academic progress and stay connected with the school.',
    icon: <Users className="h-8 w-8" />,
    color: 'text-yellow-600 dark:text-yellow-400',
    border: 'border-yellow-500',
    selectedBg: 'bg-yellow-50 dark:bg-yellow-900/20',
  },
  {
    id: 'admin',
    label: 'School Administrator',
    description: 'I manage the school\'s SLATE account, oversee users, and handle school-wide communications and settings.',
    icon: <Shield className="h-8 w-8" />,
    color: 'text-red-600 dark:text-red-400',
    border: 'border-red-500',
    selectedBg: 'bg-red-50 dark:bg-red-900/20',
  },
];

export default function RoleSelectPage() {
  const router = useRouter();
  const supabase = createClient();
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleContinue() {
    if (!selectedRole) return;

    setLoading(true);
    setError('');

    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      router.push('/login');
      return;
    }

    const { error: upsertError } = await supabase.from('profiles').upsert({
      user_id: user.id,
      role: selectedRole,
      full_name: user.user_metadata?.full_name ?? user.email?.split('@')[0] ?? 'User',
      updated_at: new Date().toISOString(),
    });

    if (upsertError) {
      setError('Failed to save your role. Please try again.');
      setLoading(false);
      return;
    }

    router.push(`/dashboard/${selectedRole}`);
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col">
      <div className="flex items-center justify-between p-4 sm:p-6">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-green-600">
            <span className="text-white font-bold text-sm">S</span>
          </div>
          <span className="font-bold text-lg text-slate-900 dark:text-white">SLATE</span>
        </div>
        <ThemeToggle />
      </div>

      <div className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-2xl animate-fade-in">
          <div className="text-center mb-10">
            <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-3">
              How will you use SLATE?
            </h1>
            <p className="text-slate-500 dark:text-slate-400">
              Select your role to get the right dashboard and experience.
              You can only have one role per account.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
            {roles.map((role) => {
              const isSelected = selectedRole === role.id;
              return (
                <button
                  key={role.id}
                  onClick={() => setSelectedRole(role.id)}
                  className={cn(
                    'relative text-left rounded-2xl border-2 p-6 transition-all duration-200',
                    isSelected
                      ? `${role.border} ${role.selectedBg}`
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700',
                  )}
                >
                  {isSelected && (
                    <div className="absolute top-4 right-4 h-5 w-5 rounded-full bg-green-600 flex items-center justify-center">
                      <svg className="h-3 w-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                  )}
                  <div className={cn('mb-3', role.color)}>{role.icon}</div>
                  <h3 className="font-semibold text-slate-900 dark:text-white mb-1.5">
                    {role.label}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    {role.description}
                  </p>
                </button>
              );
            })}
          </div>

          {error && (
            <div className="mb-4 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 p-3 text-sm text-red-600 dark:text-red-400 text-center">
              {error}
            </div>
          )}

          <Button
            className="w-full"
            size="lg"
            onClick={handleContinue}
            disabled={!selectedRole}
            loading={loading}
          >
            Continue to Dashboard
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
