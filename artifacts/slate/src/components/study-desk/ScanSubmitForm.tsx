'use client';

import { useState, useRef } from 'react';
import { Button } from '@/components/ui/Button';
import { Camera, Upload, X, Send, CheckCircle2, AlertCircle, FileText } from 'lucide-react';

interface ScanSubmitFormProps {
  assignmentId?: string;
  homeworkId?: string;
}

export function ScanSubmitForm({ assignmentId, homeworkId }: ScanSubmitFormProps) {
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const addFiles = (newFiles: FileList | null) => {
    if (!newFiles) return;
    const arr = Array.from(newFiles);
    setFiles((prev) => [...prev, ...arr]);
    arr.forEach((f) => {
      const reader = new FileReader();
      reader.onload = (e) => setPreviews((prev) => [...prev, e.target?.result as string]);
      reader.readAsDataURL(f);
    });
  };

  const removeFile = (i: number) => {
    setFiles((prev) => prev.filter((_, idx) => idx !== i));
    setPreviews((prev) => prev.filter((_, idx) => idx !== i));
  };

  const handleSubmit = async () => {
    if (!title.trim()) { setError('Please enter a title for your submission.'); return; }
    if (files.length === 0) { setError('Please add at least one scanned file or photo.'); return; }

    setSubmitting(true);
    setError(null);
    try {
      const uploadedFiles: Array<{ name: string; url: string; size: number; type: string }> = [];
      for (const file of files) {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('bucket', 'study-desk-files');
        formData.append('path', 'scan-submissions');
        const res = await fetch('/api/study-desk/upload', { method: 'POST', body: formData });
        if (res.ok) {
          const data = await res.json();
          uploadedFiles.push({ name: file.name, url: data.url, size: file.size, type: file.type });
        }
      }

      const res = await fetch('/api/study-desk/scan-submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, notes, file_urls: uploadedFiles, assignment_id: assignmentId, homework_id: homeworkId }),
      });

      if (!res.ok) throw new Error('Upload failed');
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="flex flex-col items-center gap-4 py-10">
        <div className="h-16 w-16 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
          <CheckCircle2 className="h-8 w-8 text-green-600 dark:text-green-400" />
        </div>
        <div className="text-center">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Uploaded Successfully!</h3>
          <p className="text-sm text-slate-500 mt-1">Your scanned work has been submitted to your teacher.</p>
        </div>
        <Button variant="outline" onClick={() => { setSubmitted(false); setFiles([]); setPreviews([]); setTitle(''); setNotes(''); }}>
          Submit Another
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Title *</label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Maths Homework Page 42"
          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={() => cameraInputRef.current?.click()}
          className="flex flex-col items-center gap-2 p-5 rounded-xl border-2 border-dashed border-green-300 dark:border-green-700 bg-green-50 dark:bg-green-900/10 hover:bg-green-100 dark:hover:bg-green-900/20 transition-colors"
        >
          <Camera className="h-7 w-7 text-green-600 dark:text-green-400" />
          <span className="text-sm font-medium text-green-700 dark:text-green-400">Take Photo</span>
          <span className="text-xs text-green-600/70 dark:text-green-400/70">Use camera</span>
        </button>
        <button
          onClick={() => fileInputRef.current?.click()}
          className="flex flex-col items-center gap-2 p-5 rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 transition-colors"
        >
          <Upload className="h-7 w-7 text-slate-400" />
          <span className="text-sm font-medium text-slate-600 dark:text-slate-300">Upload File</span>
          <span className="text-xs text-slate-400">PDF or image</span>
        </button>
      </div>

      <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" multiple onChange={(e) => addFiles(e.target.files)} className="hidden" />
      <input ref={fileInputRef} type="file" accept=".pdf,.jpg,.jpeg,.png" multiple onChange={(e) => addFiles(e.target.files)} className="hidden" />

      {files.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">{files.length} file(s) ready</p>
          <div className="grid grid-cols-3 gap-2">
            {previews.map((p, i) => (
              <div key={i} className="relative group">
                {files[i]?.type.startsWith('image/') ? (
                  <img src={p} alt="" className="h-24 w-full object-cover rounded-lg border border-slate-200 dark:border-slate-700" />
                ) : (
                  <div className="h-24 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 flex flex-col items-center justify-center gap-1">
                    <FileText className="h-6 w-6 text-slate-400" />
                    <p className="text-xs text-slate-500 px-1 truncate w-full text-center">{files[i]?.name}</p>
                  </div>
                )}
                <button
                  onClick={() => removeFile(i)}
                  className="absolute top-1 right-1 h-5 w-5 rounded-full bg-red-500 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Notes (optional)</label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          placeholder="Add any notes for your teacher..."
          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 resize-none"
        />
      </div>

      {error && (
        <div className="flex items-start gap-2 p-3 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200">
          <AlertCircle className="h-4 w-4 text-red-600 mt-0.5 shrink-0" />
          <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
        </div>
      )}

      <Button onClick={handleSubmit} disabled={submitting || files.length === 0} className="w-full">
        {submitting ? (
          <><div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Uploading...</>
        ) : (
          <><Send className="h-4 w-4" />Submit Scanned Work</>
        )}
      </Button>
    </div>
  );
}
