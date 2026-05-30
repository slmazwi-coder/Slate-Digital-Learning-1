import { redirect } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { formatDate } from '@/lib/utils';
import { ClipboardList, Clock, CheckCircle2, ChevronRight, Upload, FileText } from 'lucide-react';

export default async function AssignmentsListPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile } = await supabase.from('profiles').select('*').eq('user_id', user.id).single();
  if (!profile) redirect('/role-select');
  if (profile.role !== 'learner') redirect(`/dashboard/${profile.role}`);

  const { data: enrollments } = await supabase
    .from('enrollments').select('class_id').eq('learner_id', user.id).eq('status', 'active');
  const classIds = enrollments?.map((e) => e.class_id) ?? [];

  const { data: assignments } = await supabase
    .from('study_assignments')
    .select('*, classes(name, subject, grade_level)')
    .in('class_id', classIds)
    .eq('status', 'published')
    .order('due_date', { ascending: true });

  const { data: submissions } = await supabase
    .from('study_assignment_submissions')
    .select('assignment_id, status, score, percentage')
    .eq('learner_id', user.id);

  const subMap = new Map(submissions?.map((s) => [s.assignment_id, s]) ?? []);

  const pending = assignments?.filter((a) => { const s = subMap.get(a.id); return !s || s.status === 'draft'; }) ?? [];
  const submitted = assignments?.filter((a) => { const s = subMap.get(a.id); return s && s.status !== 'draft'; }) ?? [];

  return (
    <DashboardLayout role="learner" userName={profile.full_name} userEmail={user.email ?? ''} userAvatar={profile.avatar_url}>
      <div className="space-y-6 animate-fade-in">
        <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
          <Link href="/dashboard/learner/study-desk" className="hover:text-green-600">Study Desk</Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="text-slate-900 dark:text-white font-medium">Assignments</span>
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Assignments</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">{pending.length} pending · {submitted.length} submitted</p>
        </div>

        {pending.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Clock className="h-4 w-4 text-yellow-500" />Pending Assignments</CardTitle>
              <CardDescription>Submit your work before the deadline</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {pending.map((a) => {
                const cls = a.classes as Record<string, string> | null;
                const due = a.due_date ? new Date(a.due_date) : null;
                const overdue = due && due < new Date();
                const daysLeft = due ? Math.ceil((due.getTime() - Date.now()) / 86400000) : null;
                return (
                  <Link key={a.id} href={`/dashboard/learner/study-desk/assignments/${a.id}`}
                    className="flex items-center gap-4 p-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-purple-400 dark:hover:border-purple-600 hover:bg-purple-50 dark:hover:bg-purple-900/10 transition-all group">
                    <div className="h-10 w-10 rounded-xl bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center shrink-0">
                      <ClipboardList className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-slate-900 dark:text-slate-100 truncate">{a.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{cls?.subject} · {cls?.name}</p>
                    </div>
                    <div className="text-right shrink-0 space-y-1">
                      {due && <p className={`text-xs font-medium ${overdue ? 'text-red-600' : daysLeft !== null && daysLeft <= 2 ? 'text-yellow-600' : 'text-slate-500'}`}>{overdue ? 'Overdue' : daysLeft === 0 ? 'Due today' : `${daysLeft}d left`}</p>}
                      <div className="flex items-center gap-1 justify-end">
                        {a.allow_file_upload && <Upload className="h-3 w-3 text-slate-400" />}
                        {a.allow_text_submission && <FileText className="h-3 w-3 text-slate-400" />}
                        <Badge variant="default">{a.max_score} marks</Badge>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 text-slate-300 group-hover:text-purple-500 shrink-0 transition-colors" />
                  </Link>
                );
              })}
            </CardContent>
          </Card>
        )}

        {submitted.length > 0 && (
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-green-500" />Submitted</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {submitted.map((a) => {
                const sub = subMap.get(a.id);
                const cls = a.classes as Record<string, string> | null;
                return (
                  <Link key={a.id} href={`/dashboard/learner/study-desk/assignments/${a.id}`}
                    className="flex items-center gap-4 p-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors group">
                    <div className="h-9 w-9 rounded-xl bg-green-100 dark:bg-green-900/30 flex items-center justify-center shrink-0">
                      <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">{a.title}</p>
                      <p className="text-xs text-slate-500">{cls?.subject} · {a.due_date ? formatDate(a.due_date) : 'No due date'}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge variant={sub?.status === 'graded' ? 'success' : 'default'}>{sub?.status}</Badge>
                      {sub?.score !== null && sub?.score !== undefined && (
                        <span className="text-xs font-semibold">{sub.score}/{a.max_score}</span>
                      )}
                    </div>
                    <ChevronRight className="h-4 w-4 text-slate-300 shrink-0" />
                  </Link>
                );
              })}
            </CardContent>
          </Card>
        )}

        {!assignments?.length && (
          <div className="flex flex-col items-center gap-3 py-16 text-slate-400">
            <ClipboardList className="h-12 w-12 opacity-40" />
            <p className="text-slate-500 font-medium">No assignments yet</p>
            <p className="text-sm">Your teachers will post assignments here</p>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
