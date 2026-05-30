import { redirect, notFound } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { HomeworkSubmitForm } from '@/components/study-desk/HomeworkSubmitForm';
import { formatDate } from '@/lib/utils';
import { BookOpen, Clock, Calendar, ChevronRight, Star } from 'lucide-react';

export default async function HomeworkDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile } = await supabase.from('profiles').select('*').eq('user_id', user.id).single();
  if (!profile) redirect('/role-select');
  if (profile.role !== 'learner') redirect(`/dashboard/${profile.role}`);

  const { data: hw } = await supabase
    .from('homework')
    .select('*, classes(name, subject, grade_level)')
    .eq('id', id)
    .single();

  if (!hw) notFound();

  const { data: submission } = await supabase
    .from('homework_submissions')
    .select('*')
    .eq('homework_id', id)
    .eq('learner_id', user.id)
    .single();

  const dueDate = hw.due_date ? new Date(hw.due_date) : null;
  const isOverdue = dueDate && dueDate < new Date();
  const classes = hw.classes as Record<string, string> | null;

  return (
    <DashboardLayout role="learner" userName={profile.full_name} userEmail={user.email ?? ''} userAvatar={profile.avatar_url}>
      <div className="max-w-2xl mx-auto space-y-5 animate-fade-in">
        <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
          <Link href="/dashboard/learner/study-desk" className="hover:text-green-600">Study Desk</Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <Link href="/dashboard/learner/study-desk/homework" className="hover:text-green-600">Homework</Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="text-slate-900 dark:text-white font-medium truncate">{hw.title}</span>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-start gap-3">
              <div className="h-11 w-11 rounded-xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center shrink-0">
                <BookOpen className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div className="flex-1 min-w-0">
                <CardTitle className="text-xl">{hw.title}</CardTitle>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                  {classes?.subject} · {classes?.name}
                </p>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap items-center gap-3 text-sm">
              {dueDate && (
                <div className={`flex items-center gap-1.5 ${isOverdue ? 'text-red-600 dark:text-red-400' : 'text-slate-600 dark:text-slate-400'}`}>
                  <Calendar className="h-4 w-4" />
                  <span>Due {formatDate(dueDate)}</span>
                  {isOverdue && <Badge variant="error">Overdue</Badge>}
                </div>
              )}
              {hw.timer_minutes && (
                <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                  <Clock className="h-4 w-4" />
                  <span>{hw.timer_minutes} minute timer</span>
                </div>
              )}
              <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                <Star className="h-4 w-4" />
                <span>{hw.points} points</span>
              </div>
            </div>

            {hw.description && (
              <div className="mt-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Description</p>
                <p className="text-sm text-slate-600 dark:text-slate-400 whitespace-pre-wrap">{hw.description}</p>
              </div>
            )}
            {hw.instructions && (
              <div className="mt-3 p-4 rounded-xl bg-blue-50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-900">
                <p className="text-sm font-medium text-blue-800 dark:text-blue-300 mb-1">Instructions</p>
                <p className="text-sm text-blue-700 dark:text-blue-400 whitespace-pre-wrap">{hw.instructions}</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Your Submission</CardTitle>
          </CardHeader>
          <CardContent>
            <HomeworkSubmitForm
              homeworkId={hw.id}
              homeworkTitle={hw.title}
              timerMinutes={hw.timer_minutes}
              existingSubmission={submission ?? null}
              points={hw.points}
            />
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
