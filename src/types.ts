export type UserRole = 'student' | 'academician' | 'industry' | 'institution';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  organization: string;
  department: string;
  branch: string;
  graduation_year: number | null;
  cgpa: number | null;
  title: string;
  bio: string;
  location: string;
  avatar_initials: string;
  theme_preference: 'dark' | 'light';
  phone: string;
  linkedin_url: string;
  github_url: string;
  photo_url: string;
  university: string;
  degree: string;
  current_year: string;
  semester: string;
  career_interests: string[];
  preferred_roles: string[];
  preferred_industries: string[];
  preferred_location: string;
  career_objective: string;
  profile_completion: number;
}

export type ProficiencyLevel = 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert';
export type VerificationStatus =
  | 'Self-declared'
  | 'Assessment verified'
  | 'Certificate verified'
  | 'Pending review';

export interface StudentSkill {
  id: number;
  user_id: number;
  name: string;
  category: string;
  proficiency_level: ProficiencyLevel;
  proficiency_score: number;
  experience_duration: string;
  description: string;
  verification_status: VerificationStatus;
  verification_note: string;
  certificate_doc_id: number | null;
  certificate_file_name?: string;
  certificate_title?: string;
  verified_by: string;
  date_added: string;
  student_name?: string;
  student_email?: string;
  student_branch?: string;
}

export interface SkillGapReport {
  targetRole: string;
  roleSummary: string;
  avgSalary: string;
  demandTrend: string;
  roleReadiness: number;
  aiProvider: 'gemini' | 'rule-based';
  executiveSummary: string;
  generatedAt?: string;
  currentSkills: Array<{
    id: number;
    name: string;
    category: string;
    proficiencyLevel: string;
    proficiencyScore: number;
    verificationStatus: string;
  }>;
  comparisons: Array<{
    skill: string;
    studentSkillName: string | null;
    actualLevel: string;
    actualScore: number;
    requiredLevel: string;
    requiredScore: number;
    gap: number;
    importance: 'Core' | 'High' | 'Recommended';
    status: 'Matched' | 'Needs Improvement' | 'Not Added';
    verificationStatus: string;
    whyItMatters: string;
    resource: string;
    certification: string;
  }>;
  matchingSkills: Array<{ skill: string; actualScore: number; requiredScore: number }>;
  missingSkills: Array<{
    skill: string;
    actualLevel: string;
    actualScore: number;
    requiredLevel: string;
    requiredScore: number;
    gap: number;
    importance: string;
    status: string;
    whyItMatters: string;
    resource: string;
    certification: string;
  }>;
  recommendedResources: Array<{ skill: string; resource: string; whyItMatters: string }>;
  suggestedCertifications: string[];
  improvementRoadmap: Array<{ phase: string; title: string; focusSkills: string[]; action: string }>;
}

export interface SkillCatalogItem {
  id: number;
  name: string;
  category: 'technical' | 'soft';
  industry_demand: number;
  benchmark_score: number;
  description: string;
}

export interface AptitudeQuestion {
  id: string;
  category: string;
  question: string;
  options: string[];
}

export interface Assessment {
  id: number;
  userId: number;
  technicalScores: Record<string, number>;
  softScores: Record<string, number>;
  aptitudeScore: number;
  aptitudeTotal: number;
  aptitudeAnswers: Record<string, number>;
  careerInterests: string[];
  durationSeconds: number;
  overallReadiness: number;
  strengths: Array<{ skill: string; score: number; benchmark: number; category: string }>;
  skillGaps: Array<{
    skill: string;
    score: number;
    benchmark: number;
    gap: number;
    priority: 'High' | 'Medium' | 'Low';
    category: string;
  }>;
  recommendedRoles: Array<{
    role: string;
    industry: string;
    compatibility: number;
    salaryRange: string;
    demandGrowth: string;
    matchedSkills: string[];
    missingSkills: string[];
  }>;
  aiRecommendations: Array<{
    title: string;
    impact: string;
    timeframe: string;
    action: string;
  }>;
  completedAt: string;
}

export interface Opportunity {
  id: number;
  company_id: number;
  kind: 'internship' | 'project' | 'apprenticeship' | 'placement';
  title: string;
  company_name: string;
  company_domain: string;
  location: string;
  work_mode: 'Remote' | 'Hybrid' | 'On-site';
  compensation: string;
  duration: string;
  min_readiness: number;
  min_cgpa: number;
  eligibility_criteria: string;
  required_skills: string[];
  description: string;
  responsibilities: string[];
  deadline: string;
  status: 'open' | 'closed';
  applicant_count: number;
  matchScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  eligible: boolean;
  saved: boolean;
  applicationStatus: string | null;
}

export interface ApplicationItem {
  id: number;
  opportunity_id: number;
  student_id: number;
  status: 'applied' | 'shortlisted' | 'interview' | 'offered' | 'completed' | 'rejected';
  match_score: number;
  cover_note: string;
  progress_percent: number;
  mentor_feedback: string;
  completion_remarks: string;
  timeline: Array<{ stage: string; date: string; note: string }>;
  applied_at: string;
  updated_at: string;
  opportunity_title: string;
  company_name: string;
  kind: string;
  location?: string;
  work_mode?: string;
  compensation?: string;
  duration?: string;
  deadline?: string;
  student_name?: string;
  student_email?: string;
  student_branch?: string;
  student_cgpa?: number;
  graduation_year?: number;
  avatar_initials?: string;
}

export interface LearningProgram {
  id: number;
  provider_id: number;
  title: string;
  provider_name: string;
  type: 'training' | 'certification' | 'workshop' | 'mentorship';
  description: string;
  target_skills: string[];
  duration: string;
  mode: string;
  certification_offered: boolean;
  seats: number;
  level: string;
  enrollment: {
    progress: number;
    status: 'enrolled' | 'in_progress' | 'completed';
    certificate_code: string | null;
  } | null;
}

export interface PortfolioItem {
  id: number;
  student_id: number;
  kind: 'skill' | 'certification' | 'project' | 'internship' | 'achievement';
  title: string;
  issuer_or_org: string;
  date_label: string;
  description: string;
  tech_stack: string[];
  verified: boolean;
  verified_by: string;
  credential_url: string;
}

export interface DocumentItem {
  id: number;
  user_id: number;
  doc_type: 'resume' | 'certificate' | 'internship_report' | 'academic_record';
  title: string;
  file_name: string;
  mime_type: string;
  file_size: number;
  verified: number | boolean;
  verified_by: string;
  uploaded_at: string;
  owner_name?: string;
  owner_role?: string;
  owner_branch?: string;
}

export interface FacultyOpportunity {
  id: number;
  kind: 'faculty_internship' | 'industrial_training' | 'fdp' | 'consultancy' | 'research_project';
  title: string;
  organization: string;
  domain: string;
  duration: string;
  funding_or_honorarium: string;
  description: string;
  required_expertise: string[];
  deadline: string;
  applicationStatus: string | null;
}

export interface FacultyApplication {
  id: number;
  faculty_opportunity_id: number;
  title: string;
  organization: string;
  kind: string;
  duration?: string;
  funding_or_honorarium?: string;
  proposal_summary: string;
  status: string;
  progress_notes: string;
  updated_at: string;
  academician_name?: string;
  department?: string;
}

export interface CollaborationItem {
  id: number;
  kind: 'mentorship' | 'workshop' | 'guest_lecture' | 'innovation_challenge' | 'live_project' | 'research_partnership';
  title: string;
  description: string;
  host_org: string;
  target_audience: 'students' | 'academicians' | 'both';
  event_date: string;
  status: 'upcoming' | 'active' | 'completed';
  seats: number;
  participant_count: number;
  joined: boolean;
}

export interface NotificationItem {
  id: number;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning';
  read: number;
  link_tab: string;
  created_at: string;
}

export interface ChatMessage {
  id: number;
  role: 'user' | 'assistant';
  content: string;
  attachments: string[];
  created_at: string;
}
