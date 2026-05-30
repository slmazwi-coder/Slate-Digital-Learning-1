import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { StatCard } from '@/components/ui/StatCard';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { formatDate } from '@/lib/utils';
import {
  BookOpen,
  Users,
  ClipboardList,
  BarChart2,
  Plus,
  Clock,
  CheckCircle2,
  FileText,
} from 'lucide-react';

export default async function TeacherDashboard() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('user_id', user.id)
    .single();

  if (!profile) redirect('/role-select');
  if (profile.role !== 'teacher') redirect(`/dashboard/${profile.role}`);

  const { data: classes } = await supabase
    .from('classes')
    .select('*, enrollments(count)')
    .eq('teacher_id', user.id);

  const classIds = classes?.map((c) => c.id) ?? [];

  const { data: assignments } = await supabase
    .from('assignments')
    .select('*')
    .in('class_id', classIds)
    .order('created_at', { ascending: false })
    .limit(5);

  const { data: pendingSubmissions } = await supabase
    .from('submissions')
    .select('*, assignments!inner(title, class_id, classes(name)), profiles:learner_id(full_name, avatar_url)')
    .in('assignments.class_id', classIds)
    .eq('status', 'submitted')
    .order('submitted_at', { ascending: false })
    .limit(6);

  const totalStudents = classes?.reduce((acc, c) => acc + (c.enrollments?.[0]?.count ?? 0), 0) ?? 0;
  const pendingCount = pendingSubmissions?.length ?? 0;
  const firstName = profile.full_name?.split(' ')[0] ?? 'Teacher';

  return (
    <DashboardLayout
      role="teacher"
      userName={profile.full_name}
      userEmail={user.email ?? ''}
      userAvatar={profile.avatar_url}
    >
      <div className="space-y-6 animate-fade-in">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              Welcome back, {firstName}
            </h1>
            <p className="text-slate-500 dark:text-slate-400 mt-1">
              {formatDate(new Date())} · Here&apos;s your teaching overview
            </p>
          </div>
          <Button size="sm" className="shrink-0">
            <Plus className="h-4 w-4" />
            New Assignment
          </Button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="My Classes"
            value={classes?.length ?? 0}
            icon={<BookOpen className="h-5 w-5" />}
            iconColor="bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400"
          />
          <StatCard
            label="Total Students"
            value={totalStudents}
            icon={<Users className="h-5 w-5" />}
            iconColor="bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400"
          />
          <StatCard
            label="Assignments"
            value={assignments?.length ?? 0}
            icon={<ClipboardList className="h-5 w-5" />}
            iconColor="bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400"
          />
          <StatCard
            label="Pending Reviews"
            value={pendingCount}
            icon={<Clock className="h-5 w-5" />}
            iconColor="bg-yellow-100 text-yellow-600 dark:bg-yellow-900/30 dark:text-yellow-400"
            trend={pendingCount > 5 ? 'up' : 'neutral'}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <div className="lg:col-span-3 space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Submissions to Review</CardTitle>
                  <Badge variant={pendingCount > 0 ? 'warning' : 'success'}>
                    {pendingCount} pending
                  </Badge>
                </div>
                <CardDescription>Student work waiting for your feedback</CardDescription>
              </CardHeader>
              <CardContent>
                {!pendingSubmissions?.length ? (
                  <EmptyState icon={<CheckCircle2 className="h-8 w-8" />} message="All caught up! No pending submissions." />
                ) : (
                  <div className="space-y-3">
                    {pendingSubmissions.map((sub) => (
                      <div key={sub.id} className="flex items-center gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50">
                        <Avatar
                          name={(sub.profiles as Record<string, unknown>)?.full_name as string}
                          src={(sub.profiles as Record<string, unknown>)?.avatar_url as string}
                          size="sm"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                            {(sub.profiles as Record<string, unknown>)?.full_name as string ?? 'Student'}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {(sub.assignments as Record<string, unknown>)?.title as string}
                          </p>
                        </div>
                        <Button size="sm" variant="outline">Review</Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Recent Assignments</CardTitle>
                  <FileText className="h-4 w-4 text-slate-400" />
                </div>
                <CardDescription>Assignments you&apos;ve created recently</CardDescription>
              </CardHeader>
              <CardContent>
                {!assignments?.length ? (
                  <EmptyState icon={<ClipboardList className="h-8 w-8" />} message="No assignments yet. Create your first one!" />
                ) : (
                  <div className="space-y-2">
                    {assignments.map((a) => (
                      <div key={a.id} className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                        <div className="h-2 w-2 rounded-full bg-blue-500 shrink-0 mt-1.5" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">{a.title}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {a.due_date ? `Due ${formatDate(a.due_date)}` : 'No due date'}
                          </p>
                        </div>
                        <Badge variant={a.status === 'published' ? 'success' : a.status === 'draft' ? 'default' : 'warning'}>
                          {a.status}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-2">
            <Card className="h-full">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>My Classes</CardTitle>
                  <BarChart2 className="h-4 w-4 text-slate-400" />
                </div>
                <CardDescription>Active classes this term</CardDescription>
              </CardHeader>
              <CardContent>
                {!classes?.length ? (
                  <EmptyState icon={<BookOpen className="h-8 w-8" />} message="No classes assigned yet" />
                ) : (
                  <div className="space-y-3">
                    {classes.map((cls, i) => {
                      const colors = [
                        'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
                        'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
                        'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
                        'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
                      ];
                      return (
                        <div key={cls.id} className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                          <div className={`h-10 w-10 rounded-lg flex items-center justify-center text-sm font-bold ${colors[i % colors.length]}`}>
                            {cls.grade_level}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">{cls.name}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">{cls.subject}</p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                              {cls.enrollments?.[0]?.count ?? 0}
                            </p>
                            <p className="text-xs text-slate-500">students</p>
                          </div>
                        </div>
                      );
                    })}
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
      <p className="text-sm">{message}</p>
    </div>
  );
}
