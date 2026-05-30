'use client';

import { useState, useRef } from 'react';
import { Button } from '@/components/ui/Button';
import { Upload, X, Send, CheckCircle2, AlertCircle, FileText } from 'lucide-react';
import type { StudyAssignment, StudyAssignmentSubmission } from '@/types/study-desk';

interface AssignmentSubmitFormProps {
  assignment: StudyAssignment;
  existingSubmission: StudyAssignmentSubmission | null;
}

export function AssignmentSubmitForm({ assignment, existingSubmission }: AssignmentSubmitFormProps) {
  const [text, setText] = useState(existingSubmission?.text_content ?? '');
  const [files, setFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(
    existingSubmission?.status === 'submitted' || existingSubmission?.status === 'graded',
  );
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) setFiles((prev) => [...prev, ...Array.from(e.target.files!)]);
  };

  const removeFile = (index: number) => setFiles((prev) => prev.filter((_, i) => i !== index));

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files) setFiles((prev) => [...prev, ...Array.from(e.dataTransfer.files)]);
  };

  const handleSubmit = async () => {
    if (assignment.allow_text_submission && !text.trim() && files.length === 0) {
      setError('Please write a response or attach a file.');
      return;
    }
    if (!assignment.allow_text_submission && files.length === 0) {
      setError('Please attach at least one file.');
      return;
    }
    setSubmitting(true);
    setError(null);

    try {
      const uploadedFiles: Array<{ name: string; url: string; size: number; type: string }> = [];

      for (const file of files) {
        setUploading(true);
        const formData = new FormData();
        formData.append('file', file);
        formData.append('bucket', 'study-desk-files');
        formData.append('path', `assignments/${assignment.id}`);
        const res = await fetch('/api/study-desk/upload', { method: 'POST', body: formData });
        if (res.ok) {
          const data = await res.json();
          uploadedFiles.push({ name: file.name, url: data.url, size: file.size, type: file.type });
        }
        setUploading(false);
      }

      const res = await fetch(`/api/study-desk/assignments/${assignment.id}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text_content: text, file_urls: uploadedFiles }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? 'Submission failed');
      }
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setSubmitting(false);
      setUploading(false);
    }
  };

  if (submitted && existingSubmission?.status === 'graded') {
    const pct = existingSubmission.percentage ?? (existingSubmission.score != null ? Math.round((existingSubmission.score / assignment.max_score) * 100) : null);
    return (
      <div className="space-y-4">
        <div className={`flex items-center gap-3 p-4 rounded-xl border ${pct !== null && pct >= 50 ? 'bg-green-50 border-green-200 dark:bg-green-900/20 dark:border-green-800' : 'bg-yellow-50 border-yellow-200 dark:bg-yellow-900/20 dark:border-yellow-800'}`}>
          <CheckCircle2 className={`h-5 w-5 shrink-0 ${pct !== null && pct >= 50 ? 'text-green-600' : 'text-yellow-600'}`} />
          <div>
            <p className="font-medium text-slate-900 dark:text-white">Graded by teacher</p>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {existingSubmission.score}/{assignment.max_score} marks
              {pct !== null && ` · ${pct}%`}
            </p>
          </div>
        </div>
        {existingSubmission.feedback && (
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Teacher Feedback</p>
            <p className="text-sm text-slate-600 dark:text-slate-400 whitespace-pre-wrap">{existingSubmission.feedback}</p>
          </div>
        )}
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="flex flex-col items-center gap-4 py-10">
        <div className="h-16 w-16 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
          <CheckCircle2 className="h-8 w-8 text-green-600 dark:text-green-400" />
        </div>
        <div className="text-center">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Assignment Submitted!</h3>
          <p className="text-sm text-slate-500 mt-1">Awaiting teacher review and feedback.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {assignment.allow_text_submission && (
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
            Written Response
          </label>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={10}
            placeholder="Write your assignment response here..."
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-3 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-green-500 resize-none"
          />
          <div className="flex items-center justify-between mt-1">
            <p className="text-xs text-slate-400">{text.length} characters</p>
            <p className="text-xs text-slate-400">~{Math.ceil(text.split(/\s+/).filter(Boolean).length)} words</p>
          </div>
        </div>
      )}

      {assignment.allow_file_upload && (
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
            File Attachments
          </label>
          <div
            onDrop={handleDrop}
            onDragOver={(e) => e.preventDefault()}
            onClick={() => fileInputRef.current?.click()}
            className="flex flex-col items-center gap-3 p-8 rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-700 hover:border-green-400 dark:hover:border-green-600 transition-colors cursor-pointer bg-slate-50/50 dark:bg-slate-800/20"
          >
            <div className="h-12 w-12 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
              <Upload className="h-6 w-6 text-green-600 dark:text-green-400" />
            </div>
            <div className="text-center">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">Drop files or click to upload</p>
              <p className="text-xs text-slate-400 mt-1">
                Accepted: {assignment.file_types_allowed.join(', ').toUpperCase()} — Max 20MB each
              </p>
            </div>
          </div>
          <input ref={fileInputRef} type="file" multiple onChange={handleFileChange} className="hidden" />

          {files.length > 0 && (
            <div className="mt-3 space-y-2">
              {files.map((file, i) => (
                <div key={i} className="flex items-center gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                  <div className="h-9 w-9 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                    <FileText className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">{file.name}</p>
                    <p className="text-xs text-slate-400">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                  </div>
                  <button onClick={() => removeFile(i)} className="p-1 text-slate-400 hover:text-red-500 rounded">
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2 p-3 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
          <AlertCircle className="h-4 w-4 text-red-600 mt-0.5 shrink-0" />
          <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
        </div>
      )}

      <Button onClick={handleSubmit} disabled={submitting || uploading} className="w-full">
        {submitting || uploading ? (
          <><div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />{uploading ? 'Uploading files...' : 'Submitting...'}</>
        ) : (
          <><Send className="h-4 w-4" />Submit Assignment</>
        )}
      </Button>
    </div>
  );
}
