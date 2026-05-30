import { redirect } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { GraduationCap, Plus, ChevronRight, Clock, Users } from 'lucide-react';

export default async function TeacherMockExamsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile } = await supabase.from('profiles').select('*').eq('user_id', user.id).single();
  if (!profile) redirect('/role-select');
  if (profile.role !== 'teacher') redirect(`/dashboard/${profile.role}`);

  const { data: exams } = await supabase
    .from('mock_exams')
    .select('*, classes(name, subject)')
    .eq('teacher_id', user.id)
    .order('created_at', { ascending: false });

  const examIds = exams?.map((e) => e.id) ?? [];
  const { data: attempts } = await supabase
    .from('mock_exam_attempts').select('exam_id, status, percentage, passed').in('exam_id', examIds);

  const attemptMap = new Map<string, { total: number; passed: number; avgPct: number | null }>();
  const pctByExam = new Map<string, number[]>();
  attempts?.forEach((a) => {
    const e = attemptMap.get(a.exam_id) ?? { total: 0, passed: 0, avgPct: null };
    e.total++;
    if (a.passed) e.passed++;
    if (a.percentage !== null) { const list = pctByExam.get(a.exam_id) ?? []; list.push(a.percentage); pctByExam.set(a.exam_id, list); }
    attemptMap.set(a.exam_id, e);
  });
  pctByExam.forEach((scores, id) => {
    const e = attemptMap.get(id);
    if (e && scores.length) e.avgPct = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
  });

  return (
    <DashboardLayout role="teacher" userName={profile.full_name} userEmail={user.email ?? ''} userAvatar={profile.avatar_url}>
      <div className="space-y-6 animate-fade-in">
        <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
          <Link href="/dashboard/teacher/study-desk" className="hover:text-green-600">Study Desk</Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="text-slate-900 dark:text-white font-medium">Mock Exams</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Mock Exams</h1>
            <p className="text-slate-500 dark:text-slate-400 mt-1">{exams?.length ?? 0} created</p>
          </div>
          <Link href="/dashboard/teacher/study-desk/mock-exams/create">
            <Button size="sm"><Plus className="h-4 w-4" />New Exam</Button>
          </Link>
        </div>
        {exams?.length ? (
          <Card>
            <CardContent className="divide-y divide-slate-100 dark:divide-slate-800 pt-2">
              {exams.map((exam) => {
                const cls = exam.classes as Record<string, string> | null;
                const stats = attemptMap.get(exam.id);
                return (
                  <div key={exam.id} className="flex items-center gap-4 py-4 first:pt-2 last:pb-2">
                    <div className="h-10 w-10 rounded-xl bg-yellow-100 dark:bg-yellow-900/30 flex items-center justify-center shrink-0">
                      <GraduationCap className="h-5 w-5 text-yellow-600 dark:text-yellow-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-slate-900 dark:text-slate-100 truncate">{exam.title}</p>
                      <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-500">
                        <span>{exam.subject ?? cls?.subject}</span>
                        <Clock className="h-3 w-3" /><span>{exam.time_limit_minutes}min</span>
                        <span>{exam.total_marks} marks · pass: {exam.pass_mark}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {stats?.total && <Badge variant="default"><Users className="h-3 w-3 mr-0.5" />{stats.total}</Badge>}
                      {stats?.avgPct !== null && stats?.avgPct !== undefined && <span className="text-xs text-slate-500">avg {stats.avgPct}%</span>}
                      <Badge variant={exam.status === 'published' ? 'success' : exam.status === 'draft' ? 'default' : 'error'}>{exam.status}</Badge>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        ) : (
          <div className="flex flex-col items-center gap-3 py-16">
            <GraduationCap className="h-12 w-12 text-slate-300" />
            <p className="text-slate-500 font-medium">No mock exams yet</p>
            <Link href="/dashboard/teacher/study-desk/mock-exams/create">
              <Button size="sm"><Plus className="h-4 w-4" />Create exam</Button>
            </Link>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
