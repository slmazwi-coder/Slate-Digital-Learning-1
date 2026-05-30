import { redirect } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { formatDate } from '@/lib/utils';
import { FileText, Clock, CheckCircle2, ChevronRight, BarChart2 } from 'lucide-react';

export default async function AssessmentsListPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile } = await supabase.from('profiles').select('*').eq('user_id', user.id).single();
  if (!profile) redirect('/role-select');
  if (profile.role !== 'learner') redirect(`/dashboard/${profile.role}`);

  const { data: enrollments } = await supabase
    .from('enrollments').select('class_id').eq('learner_id', user.id).eq('status', 'active');
  const classIds = enrollments?.map((e) => e.class_id) ?? [];

  const { data: assessments } = await supabase
    .from('assessments')
    .select('*, classes(name, subject, grade_level)')
    .in('class_id', classIds)
    .eq('status', 'published')
    .order('due_date', { ascending: true });

  const { data: submissions } = await supabase
    .from('assessment_submissions')
    .select('assessment_id, status, score, total_points, percentage')
    .eq('learner_id', user.id);

  const subMap = new Map(submissions?.map((s) => [s.assessment_id, s]) ?? []);

  const pending = assessments?.filter((a) => !subMap.has(a.id)) ?? [];
  const taken = assessments?.filter((a) => subMap.has(a.id)) ?? [];

  return (
    <DashboardLayout role="learner" userName={profile.full_name} userEmail={user.email ?? ''} userAvatar={profile.avatar_url}>
      <div className="space-y-6 animate-fade-in">
        <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
          <Link href="/dashboard/learner/study-desk" className="hover:text-green-600">Study Desk</Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="text-slate-900 dark:text-white font-medium">Assessments</span>
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Assessments</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">{pending.length} available · {taken.length} completed</p>
        </div>

        {pending.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Clock className="h-4 w-4 text-green-500" />Available Assessments</CardTitle>
              <CardDescription>Complete these assessments to earn marks</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {pending.map((a) => {
                const cls = a.classes as Record<string, string> | null;
                const due = a.due_date ? new Date(a.due_date) : null;
                const overdue = due && due < new Date();
                return (
                  <Link key={a.id} href={`/dashboard/learner/study-desk/assessments/${a.id}`}
                    className="flex items-center gap-4 p-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-green-400 dark:hover:border-green-600 hover:bg-green-50 dark:hover:bg-green-900/10 transition-all group">
                    <div className="h-10 w-10 rounded-xl bg-green-100 dark:bg-green-900/30 flex items-center justify-center shrink-0">
                      <FileText className="h-5 w-5 text-green-600 dark:text-green-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-slate-900 dark:text-slate-100 truncate">{a.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{cls?.subject} · {cls?.name}</p>
                    </div>
                    <div className="text-right shrink-0 space-y-1">
                      {due && <p className={`text-xs ${overdue ? 'text-red-600' : 'text-slate-500'}`}>{overdue ? 'Overdue' : formatDate(due)}</p>}
                      <div className="flex items-center gap-1.5 justify-end">
                        {a.time_limit_minutes && <Badge variant="default"><Clock className="h-3 w-3 mr-0.5" />{a.time_limit_minutes}m</Badge>}
                        <Badge variant="default">{a.total_points}pts</Badge>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 text-slate-300 group-hover:text-green-500 transition-colors shrink-0" />
                  </Link>
                );
              })}
            </CardContent>
          </Card>
        )}

        {taken.length > 0 && (
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-green-500" />Completed</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {taken.map((a) => {
                const sub = subMap.get(a.id);
                const cls = a.classes as Record<string, string> | null;
                const pct = sub?.percentage ?? (sub?.score != null && sub?.total_points ? Math.round((sub.score / sub.total_points) * 100) : null);
                return (
                  <Link key={a.id} href={`/dashboard/learner/study-desk/assessments/${a.id}`}
                    className="flex items-center gap-4 p-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                    <div className={`h-9 w-9 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 ${pct !== null && pct >= 50 ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400'}`}>
                      {pct !== null ? `${Math.round(pct)}%` : <CheckCircle2 className="h-4 w-4" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">{a.title}</p>
                      <p className="text-xs text-slate-500">{cls?.subject}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge variant={sub?.status === 'graded' ? 'success' : 'default'}>{sub?.status}</Badge>
                      {sub?.score != null && <span className="text-xs text-slate-500">{sub.score}/{sub.total_points ?? a.total_points}</span>}
                    </div>
                  </Link>
                );
              })}
            </CardContent>
          </Card>
        )}

        {!assessments?.length && (
          <div className="flex flex-col items-center gap-3 py-16 text-slate-400">
            <BarChart2 className="h-12 w-12 opacity-40" />
            <p className="text-slate-500 font-medium">No assessments available</p>
            <p className="text-sm">Assessments will appear here when published by your teachers</p>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
