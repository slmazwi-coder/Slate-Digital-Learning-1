import { redirect, notFound } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { AssignmentSubmitForm } from '@/components/study-desk/AssignmentSubmitForm';
import { formatDate } from '@/lib/utils';
import { ClipboardList, Calendar, Star, ChevronRight, Upload, FileText } from 'lucide-react';

export default async function AssignmentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile } = await supabase.from('profiles').select('*').eq('user_id', user.id).single();
  if (!profile) redirect('/role-select');
  if (profile.role !== 'learner') redirect(`/dashboard/${profile.role}`);

  const { data: assignment } = await supabase
    .from('study_assignments')
    .select('*, classes(name, subject, grade_level)')
    .eq('id', id)
    .single();

  if (!assignment) notFound();

  const { data: submission } = await supabase
    .from('study_assignment_submissions')
    .select('*')
    .eq('assignment_id', id)
    .eq('learner_id', user.id)
    .single();

  const cls = assignment.classes as Record<string, string> | null;
  const dueDate = assignment.due_date ? new Date(assignment.due_date) : null;
  const isOverdue = dueDate && dueDate < new Date();

  return (
    <DashboardLayout role="learner" userName={profile.full_name} userEmail={user.email ?? ''} userAvatar={profile.avatar_url}>
      <div className="max-w-2xl mx-auto space-y-5 animate-fade-in">
        <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
          <Link href="/dashboard/learner/study-desk" className="hover:text-green-600">Study Desk</Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <Link href="/dashboard/learner/study-desk/assignments" className="hover:text-green-600">Assignments</Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="text-slate-900 dark:text-white font-medium truncate">{assignment.title}</span>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-start gap-3">
              <div className="h-11 w-11 rounded-xl bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center shrink-0">
                <ClipboardList className="h-5 w-5 text-purple-600 dark:text-purple-400" />
              </div>
              <div>
                <CardTitle className="text-xl">{assignment.title}</CardTitle>
                <p className="text-sm text-slate-500 mt-0.5">{cls?.subject} · {cls?.name}</p>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-3 text-sm">
              {dueDate && (
                <div className={`flex items-center gap-1.5 ${isOverdue ? 'text-red-600' : 'text-slate-600 dark:text-slate-400'}`}>
                  <Calendar className="h-4 w-4" /><span>Due {formatDate(dueDate)}</span>
                  {isOverdue && <Badge variant="error">Overdue</Badge>}
                </div>
              )}
              <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                <Star className="h-4 w-4" /><span>{assignment.max_score} marks</span>
              </div>
              <div className="flex items-center gap-2">
                {assignment.allow_file_upload && <Badge variant="default"><Upload className="h-3 w-3 mr-1" />File upload</Badge>}
                {assignment.allow_text_submission && <Badge variant="default"><FileText className="h-3 w-3 mr-1" />Text</Badge>}
              </div>
            </div>

            {assignment.description && (
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Description</p>
                <p className="text-sm text-slate-600 dark:text-slate-400 whitespace-pre-wrap">{assignment.description}</p>
              </div>
            )}
            {assignment.instructions && (
              <div className="p-4 rounded-xl bg-purple-50 dark:bg-purple-900/10 border border-purple-100 dark:border-purple-900">
                <p className="text-sm font-medium text-purple-800 dark:text-purple-300 mb-1">Instructions</p>
                <p className="text-sm text-purple-700 dark:text-purple-400 whitespace-pre-wrap">{assignment.instructions}</p>
              </div>
            )}
            {assignment.rubric && (
              <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-900">
                <p className="text-sm font-medium text-blue-800 dark:text-blue-300 mb-1">Marking Rubric</p>
                <pre className="text-xs text-blue-700 dark:text-blue-400 whitespace-pre-wrap font-sans">
                  {JSON.stringify(assignment.rubric, null, 2)}
                </pre>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Submit Your Work</CardTitle></CardHeader>
          <CardContent>
            <AssignmentSubmitForm assignment={assignment as never} existingSubmission={submission ?? null} />
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
