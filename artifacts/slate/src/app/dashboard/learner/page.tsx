import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { StatCard } from '@/components/ui/StatCard';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { formatDate } from '@/lib/utils';
import {
  BookOpen,
  ClipboardList,
  BarChart2,
  Award,
  Clock,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
} from 'lucide-react';

export default async function LearnerDashboard() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('user_id', user.id)
    .single();

  if (!profile) redirect('/role-select');
  if (profile.role !== 'learner') redirect(`/dashboard/${profile.role}`);

  const { data: enrollments } = await supabase
    .from('enrollments')
    .select('*, classes(*)')
    .eq('learner_id', user.id)
    .eq('status', 'active');

  const { data: submissions } = await supabase
    .from('submissions')
    .select('*, assignments(title, due_date, max_score, assignment_type, classes(name, subject))')
    .eq('learner_id', user.id)
    .order('submitted_at', { ascending: false })
    .limit(5);

  const { data: pendingAssignments } = await supabase
    .from('assignments')
    .select('*, classes!inner(name, subject)')
    .in(
      'class_id',
      enrollments?.map((e) => e.class_id) ?? [],
    )
    .eq('status', 'published')
    .gt('due_date', new Date().toISOString())
    .order('due_date', { ascending: true })
    .limit(5);

  const gradedSubmissions = submissions?.filter((s) => s.score !== null) ?? [];
  const avgScore =
    gradedSubmissions.length > 0
      ? Math.round(
          gradedSubmissions.reduce((acc, s) => acc + (s.score / s.assignments.max_score) * 100, 0) /
            gradedSubmissions.length,
        )
      : null;

  const firstName = profile.full_name?.split(' ')[0] ?? 'Learner';

  return (
    <DashboardLayout
      role="learner"
      userName={profile.full_name}
      userEmail={user.email ?? ''}
      userAvatar={profile.avatar_url}
    >
      <div className="space-y-6 animate-fade-in">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Good {getTimeOfDay()}, {firstName} 👋
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            {formatDate(new Date())} · Here&apos;s your learning overview
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Enrolled Classes"
            value={enrollments?.length ?? 0}
            icon={<BookOpen className="h-5 w-5" />}
            iconColor="bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400"
          />
          <StatCard
            label="Pending Tasks"
            value={pendingAssignments?.length ?? 0}
            icon={<ClipboardList className="h-5 w-5" />}
            iconColor="bg-yellow-100 text-yellow-600 dark:bg-yellow-900/30 dark:text-yellow-400"
          />
          <StatCard
            label="Submitted Work"
            value={submissions?.filter((s) => s.status === 'submitted' || s.status === 'graded').length ?? 0}
            icon={<CheckCircle2 className="h-5 w-5" />}
            iconColor="bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400"
          />
          <StatCard
            label="Average Score"
            value={avgScore !== null ? `${avgScore}%` : '—'}
            icon={<BarChart2 className="h-5 w-5" />}
            trend={avgScore !== null ? (avgScore >= 60 ? 'up' : 'down') : 'neutral'}
            iconColor="bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Upcoming Assignments</CardTitle>
                <Clock className="h-4 w-4 text-slate-400" />
              </div>
              <CardDescription>Tasks due soon across all your classes</CardDescription>
            </CardHeader>
            <CardContent>
              {!pendingAssignments?.length ? (
                <EmptyState icon={<CheckCircle2 className="h-8 w-8" />} message="No pending assignments" />
              ) : (
                <div className="space-y-3">
                  {pendingAssignments.map((assignment) => (
                    <AssignmentItem key={assignment.id} assignment={assignment} />
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Recent Grades</CardTitle>
                <Award className="h-4 w-4 text-slate-400" />
              </div>
              <CardDescription>Your latest graded submissions</CardDescription>
            </CardHeader>
            <CardContent>
              {!gradedSubmissions.length ? (
                <EmptyState icon={<BarChart2 className="h-8 w-8" />} message="No grades yet" />
              ) : (
                <div className="space-y-3">
                  {gradedSubmissions.slice(0, 5).map((sub) => (
                    <GradeItem key={sub.id} submission={sub} />
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>My Classes</CardTitle>
                <TrendingUp className="h-4 w-4 text-slate-400" />
              </div>
              <CardDescription>Classes you are currently enrolled in</CardDescription>
            </CardHeader>
            <CardContent>
              {!enrollments?.length ? (
                <EmptyState icon={<BookOpen className="h-8 w-8" />} message="You are not enrolled in any classes yet" />
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {enrollments.map((enrollment) => (
                    <div
                      key={enrollment.id}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 hover:border-green-300 dark:hover:border-green-700 transition-colors"
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div className="h-10 w-10 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                          <BookOpen className="h-5 w-5 text-green-600 dark:text-green-400" />
                        </div>
                        <Badge variant="success">Active</Badge>
                      </div>
                      <h4 className="font-medium text-slate-900 dark:text-slate-100 text-sm mt-2">
                        {enrollment.classes?.name ?? 'Class'}
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {enrollment.classes?.subject ?? ''}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}

function getTimeOfDay() {
  const h = new Date().getHours();
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  return 'evening';
}

function AssignmentItem({ assignment }: { assignment: Record<string, unknown> }) {
  const dueDate = assignment.due_date ? new Date(assignment.due_date as string) : null;
  const isOverdue = dueDate && dueDate < new Date();
  const daysLeft = dueDate
    ? Math.ceil((dueDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
    : null;

  return (
    <div className="flex items-start gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50">
      <div className={`mt-0.5 h-2 w-2 rounded-full shrink-0 ${isOverdue ? 'bg-red-500' : 'bg-green-500'}`} />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
          {assignment.title as string}
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {(assignment.classes as Record<string, unknown>)?.subject as string}
        </p>
      </div>
      <div className="text-right shrink-0">
        {dueDate && (
          <p className={`text-xs font-medium ${isOverdue ? 'text-red-600 dark:text-red-400' : daysLeft! <= 2 ? 'text-yellow-600 dark:text-yellow-400' : 'text-slate-500 dark:text-slate-400'}`}>
            {isOverdue ? 'Overdue' : daysLeft === 0 ? 'Due today' : `${daysLeft}d left`}
          </p>
        )}
        <Badge variant="default" className="mt-1">{assignment.assignment_type as string}</Badge>
      </div>
    </div>
  );
}

function GradeItem({ submission }: { submission: Record<string, unknown> }) {
  const assignment = submission.assignments as Record<string, unknown>;
  const score = submission.score as number;
  const maxScore = assignment?.max_score as number;
  const percentage = maxScore ? Math.round((score / maxScore) * 100) : 0;

  return (
    <div className="flex items-center gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50">
      <div className={`h-10 w-10 rounded-full flex items-center justify-center text-sm font-bold shrink-0 ${
        percentage >= 75 ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
        percentage >= 50 ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400' :
        'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
      }`}>
        {percentage}%
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
          {assignment?.title as string}
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {score}/{maxScore} marks
        </p>
      </div>
      <AlertCircle className={`h-4 w-4 shrink-0 ${percentage >= 50 ? 'text-green-500' : 'text-red-500'}`} />
    </div>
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
