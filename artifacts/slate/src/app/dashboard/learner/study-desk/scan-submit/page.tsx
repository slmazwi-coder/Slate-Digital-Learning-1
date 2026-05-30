import { redirect } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { ScanSubmitForm } from '@/components/study-desk/ScanSubmitForm';
import { Badge } from '@/components/ui/Badge';
import { Camera, ChevronRight, FileText, CheckCircle2 } from 'lucide-react';
import { formatDate } from '@/lib/utils';

export default async function ScanSubmitPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile } = await supabase.from('profiles').select('*').eq('user_id', user.id).single();
  if (!profile) redirect('/role-select');
  if (profile.role !== 'learner') redirect(`/dashboard/${profile.role}`);

  const { data: recentScans } = await supabase
    .from('scan_submissions')
    .select('*')
    .eq('learner_id', user.id)
    .order('created_at', { ascending: false })
    .limit(10);

  return (
    <DashboardLayout role="learner" userName={profile.full_name} userEmail={user.email ?? ''} userAvatar={profile.avatar_url}>
      <div className="max-w-2xl mx-auto space-y-6 animate-fade-in">
        <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
          <Link href="/dashboard/learner/study-desk" className="hover:text-green-600">Study Desk</Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="text-slate-900 dark:text-white font-medium">Scan & Submit</span>
        </div>

        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Camera className="h-6 w-6 text-rose-500" /> Scan & Submit
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            Upload photos of handwritten work, diagrams, or scanned pages
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {[
            { icon: '📸', label: 'Take a photo', desc: 'Use your camera' },
            { icon: '📄', label: 'Upload PDF', desc: 'From your device' },
            { icon: '🖼️', label: 'Upload image', desc: 'JPG or PNG' },
          ].map(({ icon, label, desc }) => (
            <div key={label} className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-center">
              <div className="text-2xl mb-1">{icon}</div>
              <p className="text-xs font-medium text-slate-700 dark:text-slate-300">{label}</p>
              <p className="text-xs text-slate-400">{desc}</p>
            </div>
          ))}
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Upload Your Work</CardTitle>
            <CardDescription>Make sure pages are clear and well-lit for best results</CardDescription>
          </CardHeader>
          <CardContent>
            <ScanSubmitForm />
          </CardContent>
        </Card>

        {recentScans && recentScans.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-4 w-4" /> Recent Uploads
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {recentScans.map((scan) => {
                const files = Array.isArray(scan.file_urls) ? scan.file_urls : [];
                return (
                  <div key={scan.id} className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
                    <div className="h-9 w-9 rounded-lg bg-rose-100 dark:bg-rose-900/30 flex items-center justify-center shrink-0">
                      <Camera className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">{scan.title}</p>
                      <p className="text-xs text-slate-500">
                        {files.length} file{files.length !== 1 ? 's' : ''} · {formatDate(scan.created_at)}
                      </p>
                    </div>
                    <Badge variant={scan.status === 'reviewed' ? 'success' : 'default'}>{scan.status}</Badge>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        )}

        <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-900/10 border border-rose-200 dark:border-rose-800">
          <p className="text-sm font-medium text-rose-800 dark:text-rose-300 mb-1">📷 Tips for good scans</p>
          <ul className="text-xs text-rose-700 dark:text-rose-400 space-y-1">
            <li>• Lay the page flat on a desk before photographing</li>
            <li>• Use good lighting — near a window works well</li>
            <li>• Make sure all text and diagrams are visible</li>
            <li>• PDF uploads are preferred over images for multi-page work</li>
          </ul>
        </div>
      </div>
    </DashboardLayout>
  );
}
