import { redirect } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { GraduationCap, Clock, CheckCircle2, ChevronRight, Trophy } from 'lucide-react';

export default async function MockExamsListPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile } = await supabase.from('profiles').select('*').eq('user_id', user.id).single();
  if (!profile) redirect('/role-select');
  if (profile.role !== 'learner') redirect(`/dashboard/${profile.role}`);

  const { data: enrollments } = await supabase
    .from('enrollments').select('class_id').eq('learner_id', user.id).eq('status', 'active');
  const classIds = enrollments?.map((e) => e.class_id) ?? [];

  const { data: exams } = await supabase
    .from('mock_exams')
    .select('*, classes(name, subject, grade_level)')
    .eq('status', 'published')
    .order('created_at', { ascending: false });

  const { data: attempts } = await supabase
    .from('mock_exam_attempts')
    .select('exam_id, status, score, total_marks, percentage, passed')
    .eq('learner_id', user.id);

  const attemptMap = new Map(attempts?.map((a) => [a.exam_id, a]) ?? []);

  const available = exams?.filter((e) => {
    const attempt = attemptMap.get(e.id);
    return !attempt || attempt.status === 'in_progress';
  }) ?? [];
  const completed = exams?.filter((e) => {
    const attempt = attemptMap.get(e.id);
    return attempt && attempt.status !== 'in_progress';
  }) ?? [];

  return (
    <DashboardLayout role="learner" userName={profile.full_name} userEmail={user.email ?? ''} userAvatar={profile.avatar_url}>
      <div className="space-y-6 animate-fade-in">
        <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
          <Link href="/dashboard/learner/study-desk" className="hover:text-green-600">Study Desk</Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="text-slate-900 dark:text-white font-medium">Mock Exams</span>
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Mock Exams</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">{available.length} available · {completed.length} completed</p>
        </div>

        {available.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Clock className="h-4 w-4 text-yellow-500" />Available Exams</CardTitle>
              <CardDescription>Timed exams with auto-marking — good luck!</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {available.map((exam) => {
                const cls = exam.classes as Record<string, string> | null;
                const attempt = attemptMap.get(exam.id);
                return (
                  <Link key={exam.id} href={`/dashboard/learner/study-desk/mock-exams/${exam.id}`}
                    className="flex items-center gap-4 p-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-yellow-400 dark:hover:border-yellow-600 hover:bg-yellow-50 dark:hover:bg-yellow-900/10 transition-all group">
                    <div className="h-10 w-10 rounded-xl bg-yellow-100 dark:bg-yellow-900/30 flex items-center justify-center shrink-0">
                      <GraduationCap className="h-5 w-5 text-yellow-600 dark:text-yellow-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-slate-900 dark:text-slate-100 truncate">{exam.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{exam.subject ?? cls?.subject} · {exam.grade_level ?? cls?.grade_level}</p>
                    </div>
                    <div className="text-right shrink-0 space-y-1">
                      <div className="flex items-center gap-1.5 justify-end">
                        <Badge variant="warning"><Clock className="h-3 w-3 mr-0.5" />{exam.time_limit_minutes}min</Badge>
                        <Badge variant="default">{exam.total_marks} marks</Badge>
                      </div>
                      <p className="text-xs text-slate-500">Pass: {exam.pass_mark}</p>
                      {attempt?.status === 'in_progress' && <Badge variant="warning">In progress</Badge>}
                    </div>
                    <ChevronRight className="h-4 w-4 text-slate-300 group-hover:text-yellow-500 shrink-0 transition-colors" />
                  </Link>
                );
              })}
            </CardContent>
          </Card>
        )}

        {completed.length > 0 && (
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><Trophy className="h-4 w-4 text-yellow-500" />Completed Exams</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {completed.map((exam) => {
                const attempt = attemptMap.get(exam.id);
                const pct = attempt?.percentage ?? (attempt?.score != null && attempt?.total_marks ? Math.round((attempt.score / attempt.total_marks) * 100) : null);
                return (
                  <Link key={exam.id} href={`/dashboard/learner/study-desk/mock-exams/${exam.id}`}
                    className="flex items-center gap-4 p-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                    <div className={`h-10 w-10 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 ${attempt?.passed ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'}`}>
                      {pct !== null ? `${Math.round(pct)}%` : <CheckCircle2 className="h-4 w-4" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">{exam.title}</p>
                      <p className="text-xs text-slate-500">{exam.subject} · {attempt?.score}/{attempt?.total_marks ?? exam.total_marks} marks</p>
                    </div>
                    <Badge variant={attempt?.passed ? 'success' : 'error'}>{attempt?.passed ? 'PASSED' : 'FAILED'}</Badge>
                  </Link>
                );
              })}
            </CardContent>
          </Card>
        )}

        {!exams?.length && (
          <div className="flex flex-col items-center gap-3 py-16 text-slate-400">
            <GraduationCap className="h-12 w-12 opacity-40" />
            <p className="text-slate-500 font-medium">No mock exams available</p>
            <p className="text-sm">Your teachers will publish exams here</p>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
