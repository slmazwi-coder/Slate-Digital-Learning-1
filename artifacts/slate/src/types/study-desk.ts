export type HomeworkStatus = 'draft' | 'active' | 'closed';
export type SubmissionStatus = 'pending' | 'submitted' | 'graded' | 'late' | 'returned';
export type AssignmentStatus = 'draft' | 'published' | 'closed';
export type ExamStatus = 'draft' | 'published' | 'closed';
export type QuestionType = 'multiple_choice' | 'short_answer' | 'essay';

export interface FileAttachment {
  name: string;
  url: string;
  size: number;
  type: string;
}

export interface Homework {
  id: string;
  class_id: string;
  teacher_id: string;
  title: string;
  description: string | null;
  instructions: string | null;
  due_date: string | null;
  timer_minutes: number | null;
  points: number;
  status: HomeworkStatus;
  reminder_enabled: boolean;
  attachments: FileAttachment[];
  created_at: string;
  updated_at: string;
  classes?: { name: string; subject: string; grade_level: string };
}

export interface HomeworkSubmission {
  id: string;
  homework_id: string;
  learner_id: string;
  status: SubmissionStatus;
  text_content: string | null;
  file_urls: FileAttachment[];
  score: number | null;
  feedback: string | null;
  submitted_at: string | null;
  graded_at: string | null;
  time_spent_seconds: number | null;
  created_at: string;
}

export interface StudyAssignment {
  id: string;
  class_id: string;
  teacher_id: string;
  title: string;
  description: string | null;
  instructions: string | null;
  due_date: string | null;
  max_score: number;
  status: AssignmentStatus;
  allow_file_upload: boolean;
  allow_text_submission: boolean;
  file_types_allowed: string[];
  attachments: FileAttachment[];
  rubric: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
  classes?: { name: string; subject: string; grade_level: string };
}

export interface StudyAssignmentSubmission {
  id: string;
  assignment_id: string;
  learner_id: string;
  status: 'draft' | 'submitted' | 'graded' | 'returned' | 'late';
  text_content: string | null;
  file_urls: FileAttachment[];
  score: number | null;
  percentage: number | null;
  feedback: string | null;
  submitted_at: string | null;
  graded_at: string | null;
  created_at: string;
}

export interface Assessment {
  id: string;
  class_id: string;
  teacher_id: string;
  title: string;
  description: string | null;
  due_date: string | null;
  time_limit_minutes: number | null;
  status: AssignmentStatus;
  shuffle_questions: boolean;
  show_results_immediately: boolean;
  max_attempts: number;
  total_points: number;
  created_at: string;
  updated_at: string;
  classes?: { name: string; subject: string; grade_level: string };
  questions?: AssessmentQuestion[];
}

export interface AssessmentQuestion {
  id: string;
  assessment_id: string;
  question_text: string;
  question_type: QuestionType;
  points: number;
  order_index: number;
  explanation: string | null;
  options?: AssessmentQuestionOption[];
}

export interface AssessmentQuestionOption {
  id: string;
  question_id: string;
  option_text: string;
  is_correct: boolean;
  order_index: number;
}

export interface AssessmentSubmission {
  id: string;
  assessment_id: string;
  learner_id: string;
  status: 'in_progress' | 'submitted' | 'graded';
  score: number;
  total_points: number | null;
  percentage: number | null;
  started_at: string;
  submitted_at: string | null;
  time_spent_seconds: number | null;
  attempt_number: number;
  answers?: AssessmentAnswer[];
}

export interface AssessmentAnswer {
  id: string;
  submission_id: string;
  question_id: string;
  selected_option_id: string | null;
  text_answer: string | null;
  is_correct: boolean | null;
  points_earned: number;
  teacher_feedback: string | null;
}

export interface MockExam {
  id: string;
  class_id: string | null;
  teacher_id: string;
  title: string;
  description: string | null;
  subject: string | null;
  grade_level: string | null;
  time_limit_minutes: number;
  total_marks: number;
  pass_mark: number;
  status: ExamStatus;
  start_date: string | null;
  end_date: string | null;
  show_answers_after: boolean;
  created_at: string;
  updated_at: string;
  classes?: { name: string; subject: string; grade_level: string };
  questions?: MockExamQuestion[];
}

export interface MockExamQuestion {
  id: string;
  exam_id: string;
  question_text: string;
  question_type: 'multiple_choice' | 'short_answer';
  marks: number;
  order_index: number;
  explanation: string | null;
  options?: MockExamQuestionOption[];
}

export interface MockExamQuestionOption {
  id: string;
  question_id: string;
  option_text: string;
  is_correct: boolean;
  order_index: number;
}

export interface MockExamAttempt {
  id: string;
  exam_id: string;
  learner_id: string;
  status: 'in_progress' | 'submitted' | 'timed_out';
  score: number;
  total_marks: number | null;
  percentage: number | null;
  passed: boolean | null;
  started_at: string;
  submitted_at: string | null;
  time_remaining_seconds: number | null;
  answers?: MockExamAnswer[];
}

export interface MockExamAnswer {
  id: string;
  attempt_id: string;
  question_id: string;
  selected_option_id: string | null;
  text_answer: string | null;
  is_correct: boolean | null;
  marks_earned: number;
}

export interface StudyDeskStats {
  homework: { total: number; pending: number; submitted: number; graded: number };
  assignments: { total: number; pending: number; submitted: number; graded: number };
  assessments: { total: number; taken: number; avgScore: number | null };
  mockExams: { total: number; taken: number; bestScore: number | null };
}
