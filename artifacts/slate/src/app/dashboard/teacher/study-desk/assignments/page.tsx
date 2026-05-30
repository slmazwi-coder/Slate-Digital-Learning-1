import { redirect } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { formatDate } from '@/lib/utils';
import { ClipboardList, Plus, ChevronRight, Clock, Users, Upload, FileText } from 'lucide-react';

export default async function TeacherAssignmentsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile } = await supabase.from('profiles').select('*').eq('user_id', user.id).single();
  if (!profile) redirect('/role-select');
  if (profile.role !== 'teacher') redirect(`/dashboard/${profile.role}`);

  const { data: assignments } = await supabase
    .from('study_assignments')
    .select('*, classes(name, subject)')
    .eq('teacher_id', user.id)
    .order('created_at', { ascending: false });

  const aIds = assignments?.map((a) => a.id) ?? [];
  const { data: subCounts } = await supabase
    .from('study_assignment_submissions')
    .select('assignment_id, status')
    .in('assignment_id', aIds);

  const subCountMap = new Map<string, { total: number; submitted: number; graded: number }>();
  subCounts?.forEach((s) => {
    const e = subCountMap.get(s.assignment_id) ?? { total: 0, submitted: 0, graded: 0 };
    e.total++;
    if (s.status === 'submitted') e.submitted++;
    if (s.status === 'graded') e.graded++;
    subCountMap.set(s.assignment_id, e);
  });

  return (
    <DashboardLayout role="teacher" userName={profile.full_name} userEmail={user.email ?? ''} userAvatar={profile.avatar_url}>
      <div className="space-y-6 animate-fade-in">
        <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
          <Link href="/dashboard/teacher/study-desk" className="hover:text-green-600">Study Desk</Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="text-slate-900 dark:text-white font-medium">Assignments</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Assignments</h1>
            <p className="text-slate-500 dark:text-slate-400 mt-1">{assignments?.length ?? 0} created</p>
          </div>
          <Link href="/dashboard/teacher/study-desk/assignments/create">
            <Button size="sm"><Plus className="h-4 w-4" />New Assignment</Button>
          </Link>
        </div>
        {assignments?.length ? (
          <Card>
            <CardContent className="divide-y divide-slate-100 dark:divide-slate-800 pt-2">
              {assignments.map((a) => {
                const cls = a.classes as Record<string, string> | null;
                const counts = subCountMap.get(a.id);
                return (
                  <div key={a.id} className="flex items-center gap-4 py-4 first:pt-2 last:pb-2">
                    <div className="h-10 w-10 rounded-xl bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center shrink-0">
                      <ClipboardList className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-slate-900 dark:text-slate-100 truncate">{a.title}</p>
                      <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-500">
                        <span>{cls?.subject} · {cls?.name}</span>
                        {a.due_date && <><span>·</span><Clock className="h-3 w-3" /><span>{formatDate(a.due_date)}</span></>}
                        {a.allow_file_upload && <Upload className="h-3 w-3" />}
                        {a.allow_text_submission && <FileText className="h-3 w-3" />}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {(counts?.submitted ?? 0) > 0 && <Badge variant="warning"><Users className="h-3 w-3 mr-0.5" />{counts?.submitted} pending</Badge>}
                      {(counts?.graded ?? 0) > 0 && <Badge variant="success">{counts?.graded} graded</Badge>}
                      <Badge variant={a.status === 'published' ? 'success' : a.status === 'draft' ? 'default' : 'error'}>{a.status}</Badge>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        ) : (
          <div className="flex flex-col items-center gap-3 py-16">
            <ClipboardList className="h-12 w-12 text-slate-300" />
            <p className="text-slate-500 font-medium">No assignments yet</p>
            <Link href="/dashboard/teacher/study-desk/assignments/create">
              <Button size="sm"><Plus className="h-4 w-4" />Create first assignment</Button>
            </Link>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
