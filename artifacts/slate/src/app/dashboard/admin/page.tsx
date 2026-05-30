import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { StatCard } from '@/components/ui/StatCard';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { formatDate, getRoleLabel } from '@/lib/utils';
import {
  Users,
  BookOpen,
  GraduationCap,
  School,
  Bell,
  TrendingUp,
  Plus,
  BarChart2,
  CheckCircle2,
} from 'lucide-react';

export default async function AdminDashboard() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('user_id', user.id)
    .single();

  if (!profile) redirect('/role-select');
  if (profile.role !== 'admin') redirect(`/dashboard/${profile.role}`);

  const schoolId = profile.school_id;

  const [
    { count: totalLearners },
    { count: totalTeachers },
    { count: totalClasses },
    { data: recentUsers },
    { data: announcements },
  ] = await Promise.all([
    supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'learner').eq('school_id', schoolId ?? ''),
    supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'teacher').eq('school_id', schoolId ?? ''),
    supabase.from('classes').select('*', { count: 'exact', head: true }).eq('school_id', schoolId ?? ''),
    supabase.from('profiles').select('*').eq('school_id', schoolId ?? '').order('created_at', { ascending: false }).limit(8),
    supabase.from('announcements').select('*').eq('school_id', schoolId ?? '').order('created_at', { ascending: false }).limit(5),
  ]);

  const firstName = profile.full_name?.split(' ')[0] ?? 'Administrator';

  const roleColorMap: Record<string, string> = {
    learner: 'info',
    teacher: 'success',
    parent: 'warning',
    admin: 'error',
  };

  return (
    <DashboardLayout
      role="admin"
      userName={profile.full_name}
      userEmail={user.email ?? ''}
      userAvatar={profile.avatar_url}
    >
      <div className="space-y-6 animate-fade-in">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              School Overview, {firstName}
            </h1>
            <p className="text-slate-500 dark:text-slate-400 mt-1">
              {formatDate(new Date())} · Manage your school on SLATE
            </p>
          </div>
          <Button size="sm" className="shrink-0">
            <Plus className="h-4 w-4" />
            Announce
          </Button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Total Learners"
            value={totalLearners ?? 0}
            icon={<GraduationCap className="h-5 w-5" />}
            iconColor="bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400"
            trend="up"
            change="+12 this month"
          />
          <StatCard
            label="Teachers"
            value={totalTeachers ?? 0}
            icon={<BookOpen className="h-5 w-5" />}
            iconColor="bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400"
          />
          <StatCard
            label="Active Classes"
            value={totalClasses ?? 0}
            icon={<School className="h-5 w-5" />}
            iconColor="bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400"
          />
          <StatCard
            label="Announcements"
            value={announcements?.length ?? 0}
            icon={<Bell className="h-5 w-5" />}
            iconColor="bg-yellow-100 text-yellow-600 dark:bg-yellow-900/30 dark:text-yellow-400"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Recent Users</CardTitle>
                  <Users className="h-4 w-4 text-slate-400" />
                </div>
                <CardDescription>Newest members of your school on SLATE</CardDescription>
              </CardHeader>
              <CardContent>
                {!recentUsers?.length ? (
                  <EmptyState icon={<Users className="h-8 w-8" />} message="No users registered yet" />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800">
                          <th className="text-left py-2 pr-4 font-medium text-slate-500 dark:text-slate-400">Name</th>
                          <th className="text-left py-2 pr-4 font-medium text-slate-500 dark:text-slate-400 hidden sm:table-cell">Role</th>
                          <th className="text-left py-2 font-medium text-slate-500 dark:text-slate-400 hidden md:table-cell">Joined</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {recentUsers.map((u) => (
                          <tr key={u.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                            <td className="py-3 pr-4">
                              <div className="flex items-center gap-2.5">
                                <Avatar name={u.full_name} src={u.avatar_url} size="sm" />
                                <span className="font-medium text-slate-900 dark:text-slate-100 truncate max-w-[140px]">
                                  {u.full_name}
                                </span>
                              </div>
                            </td>
                            <td className="py-3 pr-4 hidden sm:table-cell">
                              <Badge variant={roleColorMap[u.role] as 'info' | 'success' | 'warning' | 'error'}>
                                {getRoleLabel(u.role)}
                              </Badge>
                            </td>
                            <td className="py-3 hidden md:table-cell">
                              <span className="text-slate-500 dark:text-slate-400 text-xs">
                                {formatDate(u.created_at)}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Announcements</CardTitle>
                  <Bell className="h-4 w-4 text-slate-400" />
                </div>
              </CardHeader>
              <CardContent>
                {!announcements?.length ? (
                  <EmptyState icon={<Bell className="h-8 w-8" />} message="No announcements yet" />
                ) : (
                  <div className="space-y-3">
                    {announcements.map((a) => (
                      <div key={a.id} className="p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 line-clamp-1">
                            {a.title}
                          </p>
                          <Badge variant={a.published ? 'success' : 'default'}>
                            {a.published ? 'Live' : 'Draft'}
                          </Badge>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">{a.content}</p>
                        <p className="text-xs text-slate-400 mt-1.5">{formatDate(a.created_at)}</p>
                      </div>
                    ))}
                  </div>
                )}
                <Button variant="outline" size="sm" className="w-full mt-4">
                  <Plus className="h-3.5 w-3.5" />
                  New Announcement
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Quick Stats</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {[
                    { label: 'Platform Usage', value: '94%', icon: <TrendingUp className="h-4 w-4 text-green-500" /> },
                    { label: 'Assignments Active', value: totalClasses ? `${(totalClasses as number) * 2}` : '0', icon: <CheckCircle2 className="h-4 w-4 text-blue-500" /> },
                    { label: 'Grade Coverage', value: 'Gr 1–12', icon: <BarChart2 className="h-4 w-4 text-purple-500" /> },
                  ].map((stat) => (
                    <div key={stat.label} className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/50">
                      <div className="flex items-center gap-2">
                        {stat.icon}
                        <span className="text-sm text-slate-700 dark:text-slate-300">{stat.label}</span>
                      </div>
                      <span className="text-sm font-bold text-slate-900 dark:text-slate-100">{stat.value}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

function EmptyState({ icon, message }: { icon: React.ReactNode; message: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-8 text-slate-400 dark:text-slate-600">
      <div className="mb-2 opacity-50">{icon}</div>
      <p className="text-sm">{message}</p>
    </div>
  );
}
