export type ThemeMode = 'light' | 'dark' | 'exam';

export type ResourceCategory = 'PYQ' | 'Lecture Notes' | 'Lab Manual' | 'Syllabus';

export type AcademicBranch = 'CSE' | 'DSAI' | 'ECE' | 'General';

export const ACADEMIC_BRANCHES: AcademicBranch[] = ['CSE', 'DSAI', 'ECE', 'General'];

export type ExamType = 'Mid-Sem' | 'End-Sem' | 'Quiz' | 'Notes' | 'Lab' | 'Other';

export const EXAM_TYPES: ExamType[] = ['Mid-Sem', 'End-Sem', 'Quiz', 'Notes', 'Lab', 'Other'];

export type ResourceStatus = 'approved' | 'pending' | 'rejected';

export type CourseType = 'Core Theory' | 'Professional Elective' | 'Open Elective' | 'Practical / Lab';

export type ReportReason =
  | 'Broken Link'
  | 'Wrong Subject / Semester'
  | 'Duplicate'
  | 'Low Quality / Unreadable'
  | 'Other';

export const REPORT_REASONS: ReportReason[] = [
  'Broken Link',
  'Wrong Subject / Semester',
  'Duplicate',
  'Low Quality / Unreadable',
  'Other',
];

export interface UserDoc {
  _id: string;
  name: string;
  email: string;
  role: 'student' | 'admin';
  department: string;
  semester: number;
  createdAt?: string;
}

export interface ResourceDoc {
  _id: string;
  title: string;
  subjectCode?: string;
  semester: number;
  branch: AcademicBranch;
  category: ResourceCategory;
  examType?: ExamType;
  courseType?: string;
  year?: number;
  fileUrl: string;
  fileSize?: number;
  tags?: string[];
  status?: ResourceStatus;
  uploadedBy: UserDoc | string;
  upvotes: number;
  downloads?: number;
  views?: number;
  ratingSum?: number;
  ratingCount?: number;
  createdAt: string;
  updatedAt?: string;
}

export interface CommentDoc {
  _id: string;
  resourceId: string;
  authorName: string;
  text: string;
  helpfulCount: number;
  createdAt: string;
}

export interface ReportDoc {
  _id: string;
  resourceId: string;
  resourceTitle?: string;
  reason: ReportReason;
  details?: string;
  status: 'open' | 'resolved' | 'dismissed';
  createdAt: string;
}

export interface BookmarkFolder {
  id: string;
  name: string;
  resourceIds: string[];
  createdAt: string;
}

export interface ExamCountdownItem {
  id: string;
  subject: string;
  subjectCode?: string;
  examDate: string; // YYYY-MM-DD
}

export interface ServerStatus {
  service: string;
  version: string;
  database: {
    connected: boolean;
    type: string;
    uriConfigured: boolean;
  };
  endpoints: Array<{
    method: string;
    path: string;
    description: string;
  }>;
}

export interface UploadResourcePayload {
  title: string;
  subjectCode?: string;
  semester: number;
  branch?: AcademicBranch;
  category: ResourceCategory;
  examType?: ExamType;
  courseType: string;
  year: number;
  fileUrl: string;
  tags?: string[];
  status?: ResourceStatus;
  uploadedBy?: string;
  contributorName?: string;
}

export interface FilterParams {
  branch?: string;
  semester?: string | number;
  subjectCode?: string;
  category?: string;
  examType?: string;
  year?: string | number;
  courseType?: string;
  search?: string;
  sort?: 'latest' | 'oldest' | 'upvotes' | 'year' | 'downloads';
}

export interface AiAskPayload {
  question: string;
  subjectCode?: string;
  topic?: string;
  semester?: number | string;
  branch?: AcademicBranch | string;
  mode?: 'explain' | 'pyq_predictor' | 'quick_revision';
}

export interface AiAskResponse {
  success: boolean;
  answer: string;
  model: string;
  matchingResources?: ResourceDoc[];
  suggestedFollowUps?: string[];
  message?: string;
}

export interface AdminStats {
  totalResources: number;
  totalPYQs: number;
  totalLectureNotes: number;
  totalLabManuals: number;
  totalSyllabus: number;
  totalUpvotes: number;
  totalUsers: number;
  totalDownloads?: number;
  pendingCount?: number;
  reportedCount?: number;
  topSubjects?: Array<{ subjectCode: string; count: number; engagement: number }>;
  semesterDistribution: Record<number, number>;
  branchDistribution?: Record<string, number>;
  storageEngine: string;
  uptime: number;
  timestamp: string;
}
