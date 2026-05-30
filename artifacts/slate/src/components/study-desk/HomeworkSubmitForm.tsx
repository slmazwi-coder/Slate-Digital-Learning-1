'use client';

import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/Button';
import { Clock, Upload, X, Send, CheckCircle2, AlertCircle } from 'lucide-react';
import type { HomeworkSubmission } from '@/types/study-desk';

interface HomeworkSubmitFormProps {
  homeworkId: string;
  homeworkTitle: string;
  timerMinutes: number | null;
  existingSubmission: HomeworkSubmission | null;
  points: number;
}

export function HomeworkSubmitForm({
  homeworkId,
  homeworkTitle,
  timerMinutes,
  existingSubmission,
  points,
}: HomeworkSubmitFormProps) {
  const [text, setText] = useState(existingSubmission?.text_content ?? '');
  const [files, setFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(
    existingSubmission?.status === 'submitted' || existingSubmission?.status === 'graded',
  );
  const [error, setError] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const startTimeRef = useRef<number>(Date.now());

  useEffect(() => {
    if (timerMinutes && !submitted) {
      setTimeLeft(timerMinutes * 60);
      const interval = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev === null || prev <= 1) {
            clearInterval(interval);
            if (prev === 1) handleSubmit();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [timerMinutes, submitted]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const timerColor = timeLeft !== null
    ? timeLeft < 60 ? 'text-red-600 dark:text-red-400' : timeLeft < 300 ? 'text-yellow-600 dark:text-yellow-400' : 'text-green-600 dark:text-green-400'
    : '';

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFiles((prev) => [...prev, ...Array.from(e.target.files!)]);
    }
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    if (!text.trim() && files.length === 0) {
      setError('Please write a response or attach a file before submitting.');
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
        formData.append('path', `homework/${homeworkId}`);

        const res = await fetch('/api/study-desk/upload', { method: 'POST', body: formData });
        if (res.ok) {
          const data = await res.json();
          uploadedFiles.push({ name: file.name, url: data.url, size: file.size, type: file.type });
        }
        setUploading(false);
      }

      const timeSpent = Math.floor((Date.now() - startTimeRef.current) / 1000);

      const res = await fetch(`/api/study-desk/homework/${homeworkId}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text_content: text,
          file_urls: uploadedFiles,
          time_spent_seconds: timeSpent,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? 'Submission failed');
      }

      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
      setUploading(false);
    }
  };

  if (submitted && existingSubmission?.status === 'graded') {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3 p-4 rounded-xl bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800">
          <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400 shrink-0" />
          <div>
            <p className="font-medium text-green-800 dark:text-green-300">Graded</p>
            <p className="text-sm text-green-700 dark:text-green-400">
              Score: {existingSubmission.score ?? 0}/{points} points
            </p>
          </div>
        </div>
        {existingSubmission.feedback && (
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Teacher Feedback</p>
            <p className="text-sm text-slate-600 dark:text-slate-400">{existingSubmission.feedback}</p>
          </div>
        )}
        {existingSubmission.text_content && (
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700">
            <p className="text-xs font-medium text-slate-500 mb-2 uppercase tracking-wide">Your Submission</p>
            <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap">{existingSubmission.text_content}</p>
          </div>
        )}
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="flex flex-col items-center gap-4 py-8">
        <div className="h-16 w-16 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
          <CheckCircle2 className="h-8 w-8 text-green-600 dark:text-green-400" />
        </div>
        <div className="text-center">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Submitted!</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Your homework has been submitted. Your teacher will review it soon.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {timerMinutes && timeLeft !== null && (
        <div className={`flex items-center gap-2 p-3 rounded-xl border ${timeLeft < 60 ? 'border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-900/20' : 'border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/50'}`}>
          <Clock className={`h-4 w-4 ${timerColor}`} />
          <span className={`font-mono font-semibold text-sm ${timerColor}`}>{formatTime(timeLeft)}</span>
          <span className="text-xs text-slate-500 dark:text-slate-400">remaining</span>
          {timeLeft < 60 && <span className="text-xs text-red-600 dark:text-red-400 font-medium">— Auto-submitting soon!</span>}
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
          Your Response
        </label>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={8}
          placeholder="Write your answer here..."
          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-3 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-green-500 dark:focus:ring-green-400 resize-none"
        />
        <p className="text-xs text-slate-400 mt-1">{text.length} characters</p>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
          Attachments (optional)
        </label>
        <div
          onClick={() => fileInputRef.current?.click()}
          className="flex flex-col items-center gap-2 p-6 rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-700 hover:border-green-400 dark:hover:border-green-600 transition-colors cursor-pointer"
        >
          <Upload className="h-6 w-6 text-slate-400" />
          <p className="text-sm text-slate-500 dark:text-slate-400">Click to upload files</p>
          <p className="text-xs text-slate-400">PDF, Word, Images up to 10MB</p>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          onChange={handleFileChange}
          className="hidden"
          accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
        />

        {files.length > 0 && (
          <div className="mt-3 space-y-2">
            {files.map((file, i) => (
              <div key={i} className="flex items-center gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                <div className="h-8 w-8 rounded bg-green-100 dark:bg-green-900/30 flex items-center justify-center text-xs font-bold text-green-700 dark:text-green-400">
                  {file.name.split('.').pop()?.toUpperCase().slice(0, 3)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">{file.name}</p>
                  <p className="text-xs text-slate-400">{(file.size / 1024).toFixed(1)} KB</p>
                </div>
                <button onClick={() => removeFile(i)} className="text-slate-400 hover:text-red-500">
                  <X className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {error && (
        <div className="flex items-start gap-2 p-3 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
          <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-400 mt-0.5 shrink-0" />
          <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
        </div>
      )}

      <Button
        onClick={handleSubmit}
        disabled={submitting || uploading || (text.trim() === '' && files.length === 0)}
        className="w-full"
      >
        {submitting || uploading ? (
          <>
            <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            {uploading ? 'Uploading...' : 'Submitting...'}
          </>
        ) : (
          <>
            <Send className="h-4 w-4" />
            Submit Homework
          </>
        )}
      </Button>
    </div>
  );
}
