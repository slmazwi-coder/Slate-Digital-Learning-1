import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { StatCard } from '@/components/ui/StatCard';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { formatDate } from '@/lib/utils';
import {
  Users,
  BarChart2,
  ClipboardList,
  CheckCircle2,
  BookOpen,
  Bell,
  TrendingUp,
} from 'lucide-react';

export default async function ParentDashboard() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('user_id', user.id)
    .single();

  if (!profile) redirect('/role-select');
  if (profile.role !== 'parent') redirect(`/dashboard/${profile.role}`);

  const { data: relationships } = await supabase
    .from('parent_students')
    .select('*, profiles:student_id(id, full_name, avatar_url, school_id)')
    .eq('parent_id', user.id);

  const children = relationships?.map((r) => r.profiles).filter(Boolean) ?? [];
  const childIds = children.map((c) => (c as Record<string, unknown>).id as string);

  const { data: childSubmissions } = await supabase
    .from('submissions')
    .select('*, assignments(title, max_score, due_date, classes(name, subject)), profiles:learner_id(full_name)')
    .in('learner_id', childIds.length ? childIds : ['none'])
    .eq('status', 'graded')
    .order('graded_at', { ascending: false })
    .limit(8);

  const { data: pendingAssignments } = await supabase
    .from('submissions')
    .select('*, assignments(title, due_date, classes(name, subject)), profiles:learner_id(full_name)')
    .in('learner_id', childIds.length ? childIds : ['none'])
    .eq('status', 'not_submitted')
    .limit(5);

  const { data: announcements } = await supabase
    .from('announcements')
    .select('*')
    .eq('published', true)
    .contains('target_roles', ['parent'])
    .order('created_at', { ascending: false })
    .limit(3);

  const gradedSubs = childSubmissions ?? [];
  const avgScore = gradedSubs.length > 0
    ? Math.round(
        gradedSubs.reduce((acc, s) => {
          const pct = s.assignments?.max_score ? (s.score / s.assignments.max_score) * 100 : 0;
          return acc + pct;
        }, 0) / gradedSubs.length,
      )
    : null;

  const firstName = profile.full_name?.split(' ')[0] ?? 'Parent';

  return (
    <DashboardLayout
      role="parent"
      userName={profile.full_name}
      userEmail={user.email ?? ''}
      userAvatar={profile.avatar_url}
    >
      <div className="space-y-6 animate-fade-in">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Hello, {firstName}
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            {formatDate(new Date())} · Your children&apos;s academic overview
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Children Linked"
            value={children.length}
            icon={<Users className="h-5 w-5" />}
            iconColor="bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400"
          />
          <StatCard
            label="Average Score"
            value={avgScore !== null ? `${avgScore}%` : '—'}
            icon={<BarChart2 className="h-5 w-5" />}
            trend={avgScore !== null ? (avgScore >= 60 ? 'up' : 'down') : 'neutral'}
            iconColor="bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400"
          />
          <StatCard
            label="Recent Grades"
            value={gradedSubs.length}
            icon={<TrendingUp className="h-5 w-5" />}
            iconColor="bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400"
          />
          <StatCard
            label="Pending Work"
            value={pendingAssignments?.length ?? 0}
            icon={<ClipboardList className="h-5 w-5" />}
            iconColor="bg-yellow-100 text-yellow-600 dark:bg-yellow-900/30 dark:text-yellow-400"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>My Children</CardTitle>
                <CardDescription>Linked learner accounts</CardDescription>
              </CardHeader>
              <CardContent>
                {!children.length ? (
                  <EmptyState icon={<Users className="h-8 w-8" />} message="No children linked to your account yet. Contact your school administrator." />
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {children.map((child) => {
                      const c = child as Record<string, unknown>;
                      const childGrades = gradedSubs.filter((s) => s.learner_id === c.id);
                      const childAvg = childGrades.length > 0
                        ? Math.round(childGrades.reduce((acc, s) => acc + (s.score / (s.assignments?.max_score ?? 100)) * 100, 0) / childGrades.length)
                        : null;
                      return (
                        <div key={c.id as string} className="rounded-xl border border-slate-200 dark:border-slate-800 p-4">
                          <div className="flex items-center gap-3 mb-3">
                            <Avatar name={c.full_name as string} src={c.avatar_url as string} size="md" />
                            <div>
                              <p className="font-semibold text-slate-900 dark:text-slate-100">{c.full_name as string}</p>
                              <Badge variant="info" className="mt-0.5">Learner</Badge>
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-2 text-center">
                            <div className="rounded-lg bg-slate-50 dark:bg-slate-800 p-2">
                              <p className="text-lg font-bold text-slate-900 dark:text-white">
                                {childAvg !== null ? `${childAvg}%` : '—'}
                              </p>
                              <p className="text-xs text-slate-500">Avg Score</p>
                            </div>
                            <div className="rounded-lg bg-slate-50 dark:bg-slate-800 p-2">
                              <p className="text-lg font-bold text-slate-900 dark:text-white">
                                {childGrades.length}
                              </p>
                              <p className="text-xs text-slate-500">Graded</p>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Recent Grades</CardTitle>
                <CardDescription>Latest graded assignments for your children</CardDescription>
              </CardHeader>
              <CardContent>
                {!gradedSubs.length ? (
                  <EmptyState icon={<BarChart2 className="h-8 w-8" />} message="No grades available yet" />
                ) : (
                  <div className="space-y-3">
                    {gradedSubs.slice(0, 6).map((sub) => {
                      const pct = sub.assignments?.max_score
                        ? Math.round((sub.score / sub.assignments.max_score) * 100)
                        : 0;
                      return (
                        <div key={sub.id} className="flex items-center gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50">
                          <div className={`h-10 w-10 rounded-full flex items-center justify-center text-sm font-bold shrink-0 ${
                            pct >= 75 ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
                            pct >= 50 ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400' :
                            'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                          }`}>
                            {pct}%
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                              {sub.assignments?.title}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {(sub.profiles as Record<string, unknown>)?.full_name as string} · {sub.assignments?.classes?.subject}
                            </p>
                          </div>
                          <p className="text-xs text-slate-500 shrink-0">
                            {sub.score}/{sub.assignments?.max_score}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Pending Work</CardTitle>
                  <ClipboardList className="h-4 w-4 text-slate-400" />
                </div>
                <CardDescription>Assignments not yet submitted</CardDescription>
              </CardHeader>
              <CardContent>
                {!pendingAssignments?.length ? (
                  <EmptyState icon={<CheckCircle2 className="h-8 w-8" />} message="All assignments submitted!" />
                ) : (
                  <div className="space-y-2">
                    {pendingAssignments.map((sub) => (
                      <div key={sub.id} className="p-3 rounded-lg bg-yellow-50 dark:bg-yellow-900/10 border border-yellow-200 dark:border-yellow-800">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {sub.assignments?.title}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {(sub.profiles as Record<string, unknown>)?.full_name as string}
                        </p>
                        {sub.assignments?.due_date && (
                          <p className="text-xs text-yellow-700 dark:text-yellow-400 mt-1">
                            Due {formatDate(sub.assignments.due_date)}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Announcements</CardTitle>
                  <Bell className="h-4 w-4 text-slate-400" />
                </div>
              </CardHeader>
              <CardContent>
                {!announcements?.length ? (
                  <EmptyState icon={<Bell className="h-8 w-8" />} message="No announcements" />
                ) : (
                  <div className="space-y-3">
                    {announcements.map((a) => (
                      <div key={a.id} className="p-3 rounded-lg bg-blue-50 dark:bg-blue-900/10 border border-blue-200 dark:border-blue-800">
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{a.title}</p>
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 line-clamp-2">{a.content}</p>
                        <p className="text-xs text-slate-400 mt-1.5">{formatDate(a.created_at)}</p>
                      </div>
                    ))}
                  </div>
                )}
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
      <p className="text-sm text-center">{message}</p>
    </div>
  );
}
