'use client';

import { Bell, Menu, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Avatar } from '@/components/ui/Avatar';
import { ThemeToggle } from './ThemeToggle';
import { Badge } from '@/components/ui/Badge';
import { getRoleLabel } from '@/lib/utils';
import { type UserRole } from '@/types';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';

interface DashboardHeaderProps {
  userName: string;
  userEmail: string;
  userAvatar?: string | null;
  role: UserRole;
  onMenuClick: () => void;
}

export function DashboardHeader({
  userName,
  userEmail,
  userAvatar,
  role,
  onMenuClick,
}: DashboardHeaderProps) {
  const router = useRouter();
  const supabase = createClient();

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  }

  const roleColors: Record<UserRole, string> = {
    learner: 'info',
    teacher: 'success',
    parent: 'warning',
    admin: 'error',
  };

  return (
    <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur px-4 lg:px-6">
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden h-9 w-9"
          onClick={onMenuClick}
        >
          <Menu className="h-5 w-5" />
        </Button>
        <div className="hidden lg:block">
          <Badge variant={roleColors[role] as 'info' | 'success' | 'warning' | 'error'}>
            {getRoleLabel(role)}
          </Badge>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <ThemeToggle />
        <Button variant="ghost" size="icon" className="h-9 w-9 relative">
          <Bell className="h-4 w-4" />
          <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-green-500" />
        </Button>

        <div className="hidden md:flex items-center gap-2 ml-1">
          <Avatar src={userAvatar} name={userName} size="sm" />
          <div className="hidden lg:block text-right">
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100 leading-tight">
              {userName}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-tight">
              {userEmail}
            </p>
          </div>
        </div>

        <Button
          variant="ghost"
          size="icon"
          className="h-9 w-9 text-slate-500 hover:text-red-600 dark:hover:text-red-400"
          onClick={handleSignOut}
          title="Sign out"
        >
          <LogOut className="h-4 w-4" />
        </Button>
      </div>
    </header>
  );
}
