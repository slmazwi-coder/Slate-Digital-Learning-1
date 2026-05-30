import { redirect } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { FileText, Plus, ChevronRight, Users } from 'lucide-react';

export default async function TeacherAssessmentsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile } = await supabase.from('profiles').select('*').eq('user_id', user.id).single();
  if (!profile) redirect('/role-select');
  if (profile.role !== 'teacher') redirect(`/dashboard/${profile.role}`);

  const { data: assessments } = await supabase
    .from('assessments')
    .select('*, classes(name, subject)')
    .eq('teacher_id', user.id)
    .order('created_at', { ascending: false });

  const aIds = assessments?.map((a) => a.id) ?? [];
  const { data: qCounts } = await supabase
    .from('assessment_questions').select('assessment_id').in('assessment_id', aIds);
  const { data: subCounts } = await supabase
    .from('assessment_submissions').select('assessment_id, status, percentage').in('assessment_id', aIds);

  const qCountMap = new Map<string, number>();
  qCounts?.forEach((q) => qCountMap.set(q.assessment_id, (qCountMap.get(q.assessment_id) ?? 0) + 1));

  const subCountMap = new Map<string, { total: number; avgPct: number | null }>();
  const subsByAssessment = new Map<string, number[]>();
  subCounts?.forEach((s) => {
    const list = subsByAssessment.get(s.assessment_id) ?? [];
    if (s.percentage !== null) list.push(s.percentage);
    subsByAssessment.set(s.assessment_id, list);
    subCountMap.set(s.assessment_id, { total: (subCountMap.get(s.assessment_id)?.total ?? 0) + 1, avgPct: null });
  });
  subsByAssessment.forEach((scores, id) => {
    const existing = subCountMap.get(id);
    if (existing && scores.length) existing.avgPct = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
  });

  return (
    <DashboardLayout role="teacher" userName={profile.full_name} userEmail={user.email ?? ''} userAvatar={profile.avatar_url}>
      <div className="space-y-6 animate-fade-in">
        <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
          <Link href="/dashboard/teacher/study-desk" className="hover:text-green-600">Study Desk</Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="text-slate-900 dark:text-white font-medium">Assessments</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Assessments</h1>
            <p className="text-slate-500 dark:text-slate-400 mt-1">{assessments?.length ?? 0} created</p>
          </div>
          <Link href="/dashboard/teacher/study-desk/assessments/create">
            <Button size="sm"><Plus className="h-4 w-4" />New Assessment</Button>
          </Link>
        </div>
        {assessments?.length ? (
          <Card>
            <CardContent className="divide-y divide-slate-100 dark:divide-slate-800 pt-2">
              {assessments.map((a) => {
                const cls = a.classes as Record<string, string> | null;
                const qCount = qCountMap.get(a.id) ?? 0;
                const subs = subCountMap.get(a.id);
                return (
                  <div key={a.id} className="flex items-center gap-4 py-4 first:pt-2 last:pb-2">
                    <div className="h-10 w-10 rounded-xl bg-green-100 dark:bg-green-900/30 flex items-center justify-center shrink-0">
                      <FileText className="h-5 w-5 text-green-600 dark:text-green-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-slate-900 dark:text-slate-100 truncate">{a.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{cls?.subject} · {cls?.name} · {qCount} questions · {a.total_points}pts</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {subs?.total && <Badge variant="default"><Users className="h-3 w-3 mr-0.5" />{subs.total} attempts</Badge>}
                      {subs?.avgPct !== null && subs?.avgPct !== undefined && <span className="text-xs text-slate-500">avg {subs.avgPct}%</span>}
                      <Badge variant={a.status === 'published' ? 'success' : a.status === 'draft' ? 'default' : 'error'}>{a.status}</Badge>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        ) : (
          <div className="flex flex-col items-center gap-3 py-16">
            <FileText className="h-12 w-12 text-slate-300" />
            <p className="text-slate-500 font-medium">No assessments yet</p>
            <Link href="/dashboard/teacher/study-desk/assessments/create">
              <Button size="sm"><Plus className="h-4 w-4" />Create assessment</Button>
            </Link>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
