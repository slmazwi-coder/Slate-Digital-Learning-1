'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Card, CardContent } from '@/components/ui/Card';
import { CheckCircle2, AlertCircle, Clock, ChevronLeft, ChevronRight, BarChart2 } from 'lucide-react';
import type { Assessment, AssessmentQuestion, AssessmentSubmission } from '@/types/study-desk';

interface AssessmentTakerProps {
  assessment: Assessment;
  existingSubmission: AssessmentSubmission | null;
}

type Answers = Record<string, string>;

export function AssessmentTaker({ assessment, existingSubmission }: AssessmentTakerProps) {
  const questions = assessment.questions ?? [];
  const [answers, setAnswers] = useState<Answers>({});
  const [current, setCurrent] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(existingSubmission?.status === 'submitted' || existingSubmission?.status === 'graded');
  const [result, setResult] = useState<{ score: number; total: number; percentage: number; answers: AssessmentSubmission['answers'] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState<number | null>(
    assessment.time_limit_minutes ? assessment.time_limit_minutes * 60 : null
  );

  useEffect(() => {
    if (!timeLeft || submitted) return;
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
  }, [submitted]);

  const formatTime = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;

  const q = questions[current];
  const answered = Object.keys(answers).length;
  const allAnswered = answered === questions.length;

  const handleAnswer = (questionId: string, value: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/study-desk/assessments/${assessment.id}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers }),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error ?? 'Submission failed');
      }
      const data = await res.json();
      if (assessment.show_results_immediately) {
        setResult(data.result);
      }
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted && result) {
    const pct = result.percentage;
    const passed = pct >= 50;
    return (
      <div className="space-y-6 animate-fade-in">
        <div className={`p-6 rounded-2xl border ${passed ? 'bg-green-50 border-green-200 dark:bg-green-900/20 dark:border-green-800' : 'bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-800'}`}>
          <div className="flex items-center gap-4">
            <div className={`h-16 w-16 rounded-full flex items-center justify-center text-2xl font-bold ${passed ? 'bg-green-100 text-green-700 dark:bg-green-900/50 dark:text-green-300' : 'bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300'}`}>
              {pct}%
            </div>
            <div>
              <p className="text-xl font-bold text-slate-900 dark:text-white">{passed ? 'Well done!' : 'Keep practising'}</p>
              <p className="text-slate-600 dark:text-slate-400 text-sm mt-0.5">
                {result.score} / {result.total} points
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 text-center border border-slate-200 dark:border-slate-700">
            <p className="text-2xl font-bold text-slate-900 dark:text-white">{answered}</p>
            <p className="text-xs text-slate-500 mt-0.5">Questions</p>
          </div>
          <div className={`p-4 rounded-xl text-center border ${passed ? 'bg-green-50 border-green-200 dark:bg-green-900/20 dark:border-green-800' : 'bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-800'}`}>
            <p className="text-2xl font-bold text-slate-900 dark:text-white">{result.score}</p>
            <p className="text-xs text-slate-500 mt-0.5">Points Earned</p>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 text-center border border-slate-200 dark:border-slate-700">
            <p className={`text-2xl font-bold ${passed ? 'text-green-600' : 'text-red-600'}`}>{pct}%</p>
            <p className="text-xs text-slate-500 mt-0.5">Score</p>
          </div>
        </div>

        {result.answers && (
          <div className="space-y-3">
            <h3 className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <BarChart2 className="h-4 w-4" /> Question Review
            </h3>
            {questions.map((q, i) => {
              const answer = result.answers?.find((a) => a.question_id === q.id);
              return (
                <div key={q.id} className={`p-4 rounded-xl border ${answer?.is_correct === true ? 'border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-900/10' : answer?.is_correct === false ? 'border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-900/10' : 'border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/50'}`}>
                  <div className="flex items-start gap-3">
                    <div className="shrink-0 mt-0.5">
                      {answer?.is_correct === true ? <CheckCircle2 className="h-4 w-4 text-green-600" /> : answer?.is_correct === false ? <AlertCircle className="h-4 w-4 text-red-500" /> : <div className="h-4 w-4 rounded-full border-2 border-slate-300" />}
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100">Q{i + 1}. {q.question_text}</p>
                      {q.question_type === 'multiple_choice' && (
                        <div className="mt-2 space-y-1">
                          {q.options?.map((opt) => (
                            <div key={opt.id} className={`text-xs px-3 py-1.5 rounded-lg ${opt.is_correct ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300' : answer?.selected_option_id === opt.id && !opt.is_correct ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300' : 'text-slate-600 dark:text-slate-400'}`}>
                              {opt.is_correct && '✓ '}{answer?.selected_option_id === opt.id && !opt.is_correct && '✗ '}{opt.option_text}
                            </div>
                          ))}
                        </div>
                      )}
                      {answer?.text_answer && (
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 italic">Your answer: {answer.text_answer}</p>
                      )}
                      {q.explanation && (
                        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 border-t border-slate-200 dark:border-slate-700 pt-2">💡 {q.explanation}</p>
                      )}
                    </div>
                    <Badge variant={answer?.is_correct === true ? 'success' : answer?.is_correct === false ? 'error' : 'default'}>
                      {answer?.points_earned ?? 0}/{q.points}
                    </Badge>
                  </div>
                </div>
              );
            })}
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
        <p className="text-lg font-semibold text-slate-900 dark:text-white">Assessment Submitted</p>
        <p className="text-sm text-slate-500">Your teacher will review and release results.</p>
      </div>
    );
  }

  if (!q) return <p className="text-slate-500 text-sm">No questions available.</p>;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {questions.map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrent(i)}
              className={`h-7 w-7 rounded-full text-xs font-semibold transition-colors ${i === current ? 'bg-green-600 text-white' : answers[questions[i].id] ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'}`}
            >
              {i + 1}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3">
          {timeLeft !== null && (
            <span className={`flex items-center gap-1 text-sm font-mono font-semibold ${timeLeft < 60 ? 'text-red-600' : timeLeft < 300 ? 'text-yellow-600' : 'text-slate-600 dark:text-slate-400'}`}>
              <Clock className="h-3.5 w-3.5" />{formatTime(timeLeft)}
            </span>
          )}
          <span className="text-xs text-slate-500">{answered}/{questions.length} answered</span>
        </div>
      </div>

      <Card>
        <CardContent className="pt-5">
          <div className="flex items-start gap-3 mb-4">
            <div className="h-7 w-7 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center text-xs font-bold text-green-700 dark:text-green-400 shrink-0">
              {current + 1}
            </div>
            <div className="flex-1">
              <p className="font-medium text-slate-900 dark:text-slate-100">{q.question_text}</p>
              <div className="flex items-center gap-2 mt-1">
                <Badge variant="default">{q.question_type.replace('_', ' ')}</Badge>
                <span className="text-xs text-slate-500">{q.points} {q.points === 1 ? 'point' : 'points'}</span>
              </div>
            </div>
          </div>

          {q.question_type === 'multiple_choice' && q.options && (
            <div className="space-y-2">
              {q.options.map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => handleAnswer(q.id, opt.id)}
                  className={`w-full text-left flex items-center gap-3 p-3 rounded-xl border-2 transition-colors ${answers[q.id] === opt.id ? 'border-green-500 bg-green-50 dark:border-green-500 dark:bg-green-900/20' : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'}`}
                >
                  <div className={`h-5 w-5 rounded-full border-2 flex items-center justify-center shrink-0 ${answers[q.id] === opt.id ? 'border-green-500 bg-green-500' : 'border-slate-300 dark:border-slate-600'}`}>
                    {answers[q.id] === opt.id && <div className="h-2 w-2 rounded-full bg-white" />}
                  </div>
                  <span className="text-sm text-slate-800 dark:text-slate-200">{opt.option_text}</span>
                </button>
              ))}
            </div>
          )}

          {q.question_type === 'short_answer' && (
            <input
              type="text"
              value={answers[q.id] ?? ''}
              onChange={(e) => handleAnswer(q.id, e.target.value)}
              placeholder="Type your answer here..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
            />
          )}

          {q.question_type === 'essay' && (
            <textarea
              value={answers[q.id] ?? ''}
              onChange={(e) => handleAnswer(q.id, e.target.value)}
              rows={6}
              placeholder="Write your essay response here..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 resize-none"
            />
          )}
        </CardContent>
      </Card>

      <div className="flex items-center justify-between gap-3">
        <Button variant="outline" onClick={() => setCurrent((p) => Math.max(0, p - 1))} disabled={current === 0}>
          <ChevronLeft className="h-4 w-4" /> Previous
        </Button>
        {current < questions.length - 1 ? (
          <Button onClick={() => setCurrent((p) => p + 1)}>
            Next <ChevronRight className="h-4 w-4" />
          </Button>
        ) : (
          <Button onClick={handleSubmit} disabled={submitting} className={!allAnswered ? 'opacity-70' : ''}>
            {submitting ? <><div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Submitting...</> : 'Submit Assessment'}
          </Button>
        )}
      </div>
      {!allAnswered && current === questions.length - 1 && (
        <p className="text-xs text-yellow-600 dark:text-yellow-400 text-center">
          {questions.length - answered} question(s) unanswered — you can still submit.
        </p>
      )}
      {error && (
        <div className="flex items-start gap-2 p-3 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200">
          <AlertCircle className="h-4 w-4 text-red-600 mt-0.5 shrink-0" />
          <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
        </div>
      )}
    </div>
  );
}
