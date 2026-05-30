import { redirect } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { StatCard } from '@/components/ui/StatCard';
import { Badge } from '@/components/ui/Badge';
import { BarChart2, BookOpen, ClipboardList, FileText, GraduationCap, ChevronRight, TrendingUp, Star } from 'lucide-react';

function ProgressBar({ value, max, color }: { value: number; max: number; color: string }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className="flex items-center gap-3">
      <div className="flex-1 h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-700 ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-sm font-semibold text-slate-700 dark:text-slate-300 w-12 text-right">{pct}%</span>
    </div>
  );
}

export default async function ProgressPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile } = await supabase.from('profiles').select('*').eq('user_id', user.id).single();
  if (!profile) redirect('/role-select');
  if (profile.role !== 'learner') redirect(`/dashboard/${profile.role}`);

  const { data: enrollments } = await supabase
    .from('enrollments').select('class_id, classes(name, subject)').eq('learner_id', user.id).eq('status', 'active');
  const classIds = enrollments?.map((e) => e.class_id) ?? [];

  const [hwAll, hwSubs, aAll, aSubs, assessAll, assessSubs, examAll, examAttempts] = await Promise.all([
    supabase.from('homework').select('id').in('class_id', classIds).eq('status', 'active'),
    supabase.from('homework_submissions').select('id, status, score, homework:homework_id(points)').eq('learner_id', user.id),
    supabase.from('study_assignments').select('id').in('class_id', classIds).eq('status', 'published'),
    supabase.from('study_assignment_submissions').select('id, status, score, percentage').eq('learner_id', user.id),
    supabase.from('assessments').select('id').in('class_id', classIds).eq('status', 'published'),
    supabase.from('assessment_submissions').select('id, status, score, total_points, percentage').eq('learner_id', user.id),
    supabase.from('mock_exams').select('id').eq('status', 'published'),
    supabase.from('mock_exam_attempts').select('id, status, score, total_marks, percentage, passed').eq('learner_id', user.id),
  ]);

  const hwTotal = hwAll.data?.length ?? 0;
  const hwDone = hwSubs.data?.filter((s) => s.status !== 'pending').length ?? 0;
  const hwGraded = hwSubs.data?.filter((s) => s.status === 'graded') ?? [];

  const aTotal = aAll.data?.length ?? 0;
  const aDone = aSubs.data?.filter((s) => s.status === 'submitted' || s.status === 'graded').length ?? 0;
  const aGraded = aSubs.data?.filter((s) => s.percentage !== null && s.percentage !== undefined) ?? [];

  const assessTotal = assessAll.data?.length ?? 0;
  const assessDone = assessSubs.data?.filter((s) => s.status !== 'in_progress').length ?? 0;
  const assessScores = assessSubs.data?.filter((s) => s.percentage !== null) ?? [];
  const assessAvg = assessScores.length ? Math.round(assessScores.reduce((acc, s) => acc + (s.percentage ?? 0), 0) / assessScores.length) : null;

  const examTotal = examAll.data?.length ?? 0;
  const examDone = examAttempts.data?.filter((a) => a.status !== 'in_progress').length ?? 0;
  const examPassed = examAttempts.data?.filter((a) => a.passed).length ?? 0;
  const examBest = examAttempts.data?.reduce((best, a) => {
    const pct = a.percentage ?? (a.score != null && a.total_marks ? Math.round((a.score / a.total_marks) * 100) : 0);
    return pct > best ? pct : best;
  }, 0) ?? 0;

  const overallScore = (() => {
    const scores: number[] = [];
    if (aGraded.length) scores.push(...aGraded.map((s) => s.percentage ?? 0));
    if (assessScores.length) scores.push(...assessScores.map((s) => s.percentage ?? 0));
    if (!scores.length) return null;
    return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
  })();

  return (
    <DashboardLayout role="learner" userName={profile.full_name} userEmail={user.email ?? ''} userAvatar={profile.avatar_url}>
      <div className="space-y-6 animate-fade-in">
        <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
          <Link href="/dashboard/learner/study-desk" className="hover:text-green-600">Study Desk</Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="text-slate-900 dark:text-white font-medium">My Progress</span>
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">My Progress</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Track your learning journey across all Study Desk activities</p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Avg Score" value={overallScore !== null ? `${overallScore}%` : '—'} icon={<Star className="h-5 w-5" />} iconColor="bg-yellow-100 text-yellow-600 dark:bg-yellow-900/30 dark:text-yellow-400" trend={overallScore !== null ? (overallScore >= 60 ? 'up' : 'down') : 'neutral'} />
          <StatCard label="Homework Done" value={`${hwDone}/${hwTotal}`} icon={<BookOpen className="h-5 w-5" />} iconColor="bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400" />
          <StatCard label="Exams Passed" value={examPassed} icon={<GraduationCap className="h-5 w-5" />} iconColor="bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400" />
          <StatCard label="Best Exam Score" value={examBest > 0 ? `${examBest}%` : '—'} icon={<TrendingUp className="h-5 w-5" />} iconColor="bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400" />
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Completion Overview</CardTitle>
            <CardDescription>How much work you have completed across all modules</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {[
              { label: 'Homework', done: hwDone, total: hwTotal, color: 'bg-blue-500', icon: <BookOpen className="h-4 w-4 text-blue-600" /> },
              { label: 'Assignments', done: aDone, total: aTotal, color: 'bg-purple-500', icon: <ClipboardList className="h-4 w-4 text-purple-600" /> },
              { label: 'Assessments', done: assessDone, total: assessTotal, color: 'bg-green-500', icon: <FileText className="h-4 w-4 text-green-600" /> },
              { label: 'Mock Exams', done: examDone, total: examTotal, color: 'bg-yellow-500', icon: <GraduationCap className="h-4 w-4 text-yellow-600" /> },
            ].map(({ label, done, total, color, icon }) => (
              <div key={label}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    {icon}
                    <span className="text-sm font-medium text-slate-700 dark:text-slate-300">{label}</span>
                  </div>
                  <span className="text-sm text-slate-500 dark:text-slate-400">{done}/{total}</span>
                </div>
                <ProgressBar value={done} max={total} color={color} />
              </div>
            ))}
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-green-500" /> Assessment Performance
              </CardTitle>
            </CardHeader>
            <CardContent>
              {assessScores.length === 0 ? (
                <p className="text-sm text-slate-400 py-4 text-center">No assessments completed yet</p>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-600 dark:text-slate-400">Average score</span>
                    <Badge variant={assessAvg !== null && assessAvg >= 50 ? 'success' : 'warning'}>
                      {assessAvg ?? 0}%
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-600 dark:text-slate-400">Completed</span>
                    <span className="text-sm font-semibold">{assessDone}/{assessTotal}</span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <GraduationCap className="h-4 w-4 text-yellow-500" /> Mock Exam Results
              </CardTitle>
            </CardHeader>
            <CardContent>
              {examAttempts.data?.length === 0 ? (
                <p className="text-sm text-slate-400 py-4 text-center">No exams taken yet</p>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-600 dark:text-slate-400">Exams taken</span>
                    <span className="text-sm font-semibold">{examDone}/{examTotal}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-600 dark:text-slate-400">Pass rate</span>
                    <Badge variant={examDone > 0 && examPassed / examDone >= 0.5 ? 'success' : 'warning'}>
                      {examDone > 0 ? Math.round((examPassed / examDone) * 100) : 0}%
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-600 dark:text-slate-400">Best score</span>
                    <span className="text-sm font-semibold text-green-600">{examBest}%</span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {enrollments && enrollments.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Progress by Class</CardTitle>
              <CardDescription>Your Study Desk activity across enrolled classes</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {enrollments.map((e) => {
                const cls = e.classes as Record<string, string> | null;
                return (
                  <div key={e.class_id} className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
                    <div className="h-9 w-9 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center shrink-0">
                      <BookOpen className="h-4 w-4 text-green-600 dark:text-green-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">{cls?.name ?? 'Class'}</p>
                      <p className="text-xs text-slate-500">{cls?.subject}</p>
                    </div>
                    <Badge variant="default">Active</Badge>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}
