'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { type UserRole } from '@/types';
import {
  LayoutDashboard,
  BookOpen,
  ClipboardList,
  Users,
  GraduationCap,
  BarChart2,
  Bell,
  Settings,
  School,
  UserCheck,
  Calendar,
  MessageSquare,
  FileText,
  X,
} from 'lucide-react';

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
}

const navItems: Record<UserRole, NavItem[]> = {
  learner: [
    { label: 'Dashboard', href: '/dashboard/learner', icon: <LayoutDashboard className="h-4 w-4" /> },
    { label: 'My Classes', href: '/dashboard/learner/classes', icon: <BookOpen className="h-4 w-4" /> },
    { label: 'Assignments', href: '/dashboard/learner/assignments', icon: <ClipboardList className="h-4 w-4" /> },
    { label: 'Grades', href: '/dashboard/learner/grades', icon: <BarChart2 className="h-4 w-4" /> },
    { label: 'Schedule', href: '/dashboard/learner/schedule', icon: <Calendar className="h-4 w-4" /> },
    { label: 'Messages', href: '/dashboard/learner/messages', icon: <MessageSquare className="h-4 w-4" /> },
  ],
  teacher: [
    { label: 'Dashboard', href: '/dashboard/teacher', icon: <LayoutDashboard className="h-4 w-4" /> },
    { label: 'My Classes', href: '/dashboard/teacher/classes', icon: <BookOpen className="h-4 w-4" /> },
    { label: 'Assignments', href: '/dashboard/teacher/assignments', icon: <ClipboardList className="h-4 w-4" /> },
    { label: 'Students', href: '/dashboard/teacher/students', icon: <Users className="h-4 w-4" /> },
    { label: 'Grades', href: '/dashboard/teacher/grades', icon: <BarChart2 className="h-4 w-4" /> },
    { label: 'Reports', href: '/dashboard/teacher/reports', icon: <FileText className="h-4 w-4" /> },
    { label: 'Messages', href: '/dashboard/teacher/messages', icon: <MessageSquare className="h-4 w-4" /> },
  ],
  parent: [
    { label: 'Dashboard', href: '/dashboard/parent', icon: <LayoutDashboard className="h-4 w-4" /> },
    { label: "Child's Progress", href: '/dashboard/parent/progress', icon: <BarChart2 className="h-4 w-4" /> },
    { label: 'Assignments', href: '/dashboard/parent/assignments', icon: <ClipboardList className="h-4 w-4" /> },
    { label: 'Reports', href: '/dashboard/parent/reports', icon: <FileText className="h-4 w-4" /> },
    { label: 'Messages', href: '/dashboard/parent/messages', icon: <MessageSquare className="h-4 w-4" /> },
    { label: 'Attendance', href: '/dashboard/parent/attendance', icon: <UserCheck className="h-4 w-4" /> },
  ],
  admin: [
    { label: 'Dashboard', href: '/dashboard/admin', icon: <LayoutDashboard className="h-4 w-4" /> },
    { label: 'Schools', href: '/dashboard/admin/schools', icon: <School className="h-4 w-4" /> },
    { label: 'Users', href: '/dashboard/admin/users', icon: <Users className="h-4 w-4" /> },
    { label: 'Classes', href: '/dashboard/admin/classes', icon: <BookOpen className="h-4 w-4" /> },
    { label: 'Teachers', href: '/dashboard/admin/teachers', icon: <GraduationCap className="h-4 w-4" /> },
    { label: 'Reports', href: '/dashboard/admin/reports', icon: <BarChart2 className="h-4 w-4" /> },
    { label: 'Announcements', href: '/dashboard/admin/announcements', icon: <Bell className="h-4 w-4" /> },
    { label: 'Settings', href: '/dashboard/admin/settings', icon: <Settings className="h-4 w-4" /> },
  ],
};

interface SidebarProps {
  role: UserRole;
  isOpen: boolean;
  onClose: () => void;
}

export function Sidebar({ role, isOpen, onClose }: SidebarProps) {
  const pathname = usePathname();
  const items = navItems[role];

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/50 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={cn(
          'fixed left-0 top-0 z-30 h-full w-64 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:z-auto',
          isOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex h-16 items-center justify-between px-5 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-green-600">
              <span className="text-white font-bold text-sm">S</span>
            </div>
            <span className="font-bold text-slate-900 dark:text-white text-lg tracking-tight">
              SLATE
            </span>
          </Link>
          <button
            onClick={onClose}
            className="lg:hidden p-1 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-4 space-y-1">
          {items.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-400'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-200',
                )}
              >
                <span
                  className={cn(
                    isActive ? 'text-green-600 dark:text-green-400' : '',
                  )}
                >
                  {item.icon}
                </span>
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800">
          <Link
            href="/dashboard/settings"
            className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-200 transition-colors"
          >
            <Settings className="h-4 w-4" />
            Settings
          </Link>
        </div>
      </aside>
    </>
  );
}
