import { redirect } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { formatDate } from '@/lib/utils';
import { BookOpen, Clock, CheckCircle2, ChevronRight, AlertCircle } from 'lucide-react';

function getDueStatus(dueDate: string | null) {
  if (!dueDate) return null;
  const due = new Date(dueDate);
  const now = new Date();
  const diffMs = due.getTime() - now.getTime();
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  if (diffMs < 0) return { label: 'Overdue', color: 'text-red-600 dark:text-red-400', urgent: true };
  if (diffDays === 0) return { label: 'Due today', color: 'text-red-600 dark:text-red-400', urgent: true };
  if (diffDays === 1) return { label: 'Due tomorrow', color: 'text-yellow-600 dark:text-yellow-400', urgent: true };
  if (diffDays <= 3) return { label: `${diffDays} days left`, color: 'text-yellow-600 dark:text-yellow-400', urgent: false };
  return { label: `${diffDays} days left`, color: 'text-slate-500 dark:text-slate-400', urgent: false };
}

export default async function HomeworkListPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile } = await supabase.from('profiles').select('*').eq('user_id', user.id).single();
  if (!profile) redirect('/role-select');
  if (profile.role !== 'learner') redirect(`/dashboard/${profile.role}`);

  const { data: enrollments } = await supabase
    .from('enrollments').select('class_id').eq('learner_id', user.id).eq('status', 'active');
  const classIds = enrollments?.map((e) => e.class_id) ?? [];

  const { data: homeworkList } = await supabase
    .from('homework')
    .select('*, classes(name, subject, grade_level)')
    .in('class_id', classIds)
    .eq('status', 'active')
    .order('due_date', { ascending: true });

  const { data: submissions } = await supabase
    .from('homework_submissions')
    .select('homework_id, status, score')
    .eq('learner_id', user.id);

  const submissionMap = new Map(submissions?.map((s) => [s.homework_id, s]) ?? []);

  const pending = homeworkList?.filter((h) => {
    const sub = submissionMap.get(h.id);
    return !sub || sub.status === 'pending';
  }) ?? [];
  const submitted = homeworkList?.filter((h) => {
    const sub = submissionMap.get(h.id);
    return sub && sub.status !== 'pending';
  }) ?? [];

  return (
    <DashboardLayout role="learner" userName={profile.full_name} userEmail={user.email ?? ''} userAvatar={profile.avatar_url}>
      <div className="space-y-6 animate-fade-in">
        <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
          <Link href="/dashboard/learner/study-desk" className="hover:text-green-600">Study Desk</Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="text-slate-900 dark:text-white font-medium">Homework</span>
        </div>

        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Homework</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            {pending.length} pending · {submitted.length} completed
          </p>
        </div>

        {pending.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-yellow-500" /> Pending Homework
              </CardTitle>
              <CardDescription>Complete these before the due date</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {pending.map((hw) => {
                  const dueStatus = getDueStatus(hw.due_date);
                  return (
                    <Link
                      key={hw.id}
                      href={`/dashboard/learner/study-desk/homework/${hw.id}`}
                      className="flex items-center gap-4 p-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-green-400 dark:hover:border-green-600 hover:bg-green-50 dark:hover:bg-green-900/10 transition-all group"
                    >
                      <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${dueStatus?.urgent ? 'bg-red-100 dark:bg-red-900/30' : 'bg-blue-100 dark:bg-blue-900/30'}`}>
                        {dueStatus?.urgent ? (
                          <AlertCircle className="h-5 w-5 text-red-600 dark:text-red-400" />
                        ) : (
                          <BookOpen className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-slate-900 dark:text-slate-100 truncate">{hw.title}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {(hw.classes as Record<string, string>)?.subject} · {(hw.classes as Record<string, string>)?.name}
                        </p>
                      </div>
                      <div className="text-right shrink-0 space-y-1">
                        {dueStatus && <p className={`text-xs font-medium ${dueStatus.color}`}>{dueStatus.label}</p>}
                        <div className="flex items-center gap-1.5 justify-end">
                          {hw.timer_minutes && (
                            <Badge variant="default">
                              <Clock className="h-3 w-3 mr-0.5" />{hw.timer_minutes}min
                            </Badge>
                          )}
                          <Badge variant="default">{hw.points}pts</Badge>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 text-slate-300 group-hover:text-green-500 transition-colors shrink-0" />
                    </Link>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}

        {submitted.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-green-500" /> Completed
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {submitted.map((hw) => {
                  const sub = submissionMap.get(hw.id);
                  return (
                    <Link
                      key={hw.id}
                      href={`/dashboard/learner/study-desk/homework/${hw.id}`}
                      className="flex items-center gap-4 p-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors group"
                    >
                      <div className="h-9 w-9 rounded-xl bg-green-100 dark:bg-green-900/30 flex items-center justify-center shrink-0">
                        <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">{hw.title}</p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {(hw.classes as Record<string, string>)?.subject} · {hw.due_date ? formatDate(hw.due_date) : 'No due date'}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Badge variant={sub?.status === 'graded' ? 'success' : 'default'}>
                          {sub?.status ?? 'submitted'}
                        </Badge>
                        {sub?.score !== null && sub?.score !== undefined && (
                          <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                            {sub.score}/{hw.points}
                          </span>
                        )}
                      </div>
                      <ChevronRight className="h-4 w-4 text-slate-300 shrink-0" />
                    </Link>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}

        {!homeworkList?.length && (
          <div className="flex flex-col items-center gap-3 py-16 text-slate-400 dark:text-slate-600">
            <BookOpen className="h-12 w-12 opacity-40" />
            <p className="text-slate-500 dark:text-slate-400 font-medium">No homework assigned yet</p>
            <p className="text-sm text-slate-400">Your teachers will post homework here when it&apos;s ready</p>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
