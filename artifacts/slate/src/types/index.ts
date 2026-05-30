export type UserRole = 'learner' | 'teacher' | 'parent' | 'admin';

export interface Profile {
  id: string;
  user_id: string;
  role: UserRole;
  full_name: string;
  avatar_url: string | null;
  phone: string | null;
  bio: string | null;
  school_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface School {
  id: string;
  name: string;
  address: string | null;
  province: string | null;
  emis_number: string | null;
  principal_name: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  logo_url: string | null;
  subscription_tier: 'free' | 'basic' | 'premium';
  created_at: string;
  updated_at: string;
}

export interface Class {
  id: string;
  school_id: string;
  teacher_id: string;
  name: string;
  subject: string;
  grade_level: string;
  academic_year: string;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface Enrollment {
  id: string;
  class_id: string;
  learner_id: string;
  status: 'active' | 'inactive' | 'completed';
  enrolled_at: string;
}

export interface Assignment {
  id: string;
  class_id: string;
  teacher_id: string;
  title: string;
  description: string | null;
  instructions: string | null;
  due_date: string | null;
  max_score: number;
  assignment_type: 'homework' | 'test' | 'project' | 'exam' | 'quiz';
  status: 'draft' | 'published' | 'closed';
  ai_generated: boolean;
  created_at: string;
  updated_at: string;
}

export interface Submission {
  id: string;
  assignment_id: string;
  learner_id: string;
  content: string | null;
  file_url: string | null;
  submitted_at: string | null;
  status: 'not_submitted' | 'submitted' | 'graded' | 'late';
  score: number | null;
  feedback: string | null;
  ai_feedback: string | null;
  graded_at: string | null;
}

export interface ParentStudent {
  id: string;
  parent_id: string;
  student_id: string;
  relationship: 'parent' | 'guardian' | 'sibling';
  created_at: string;
}

export interface Announcement {
  id: string;
  school_id: string;
  author_id: string;
  title: string;
  content: string;
  target_roles: UserRole[];
  published: boolean;
  created_at: string;
  updated_at: string;
}

export interface DashboardStats {
  label: string;
  value: string | number;
  change?: string;
  trend?: 'up' | 'down' | 'neutral';
  icon?: string;
}
