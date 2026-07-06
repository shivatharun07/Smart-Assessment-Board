export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: 'admin' | 'student';
  studentId?: string;
  department?: string;
  semester?: number;
  profilePicture?: string;
  isActive: boolean;
  lastLogin?: string;
  examHistory?: ExamHistory[];
  createdAt: string;
  updatedAt: string;
}

export interface ExamHistory {
  examId: string;
  score: number;
  totalMarks: number;
  percentage: number;
  submittedAt: string;
  timeTaken: number;
}

export interface Exam {
  _id: string;
  title: string;
  description?: string;
  subject: string;
  createdBy: User | string;
  questions: Question[] | string[];
  duration: number;
  totalMarks: number;
  passingMarks: number;
  startTime: string;
  endTime: string;
  status: 'draft' | 'published' | 'active' | 'completed' | 'cancelled';
  instructions?: string;
  allowedAttempts: number;
  randomizeQuestions: boolean;
  randomizeOptions: boolean;
  showResultsImmediately: boolean;
  preventTabSwitch: boolean;
  autoSubmit: boolean;
  participants?: Participant[];
  settings?: ExamSettings;
  analytics?: ExamAnalytics;
  createdAt: string;
  updatedAt: string;
}

export interface Participant {
  student: User | string;
  enrolledAt: string;
  status: 'enrolled' | 'in_progress' | 'completed' | 'abandoned';
  startTime?: string;
  endTime?: string;
  score?: number;
  percentage?: number;
  timeTaken?: number;
  ipAddress?: string;
  userAgent?: string;
  tabSwitchCount?: number;
}

export interface ExamSettings {
  allowReview: boolean;
  showCorrectAnswers: boolean;
  allowPause: boolean;
  webcamMonitoring: boolean;
}

export interface ExamAnalytics {
  totalParticipants: number;
  completedParticipants: number;
  averageScore: number;
  highestScore: number;
  lowestScore: number;
  passRate: number;
}

export interface Question {
  _id: string;
  questionText: string;
  questionType: 'mcq' | 'true_false' | 'short_answer';
  options?: string[];
  correctAnswer: number | boolean | string;
  explanation?: string;
  marks: number;
  difficulty: 'easy' | 'medium' | 'hard';
  category?: string;
  tags?: string[];
  imageUrl?: string;
  createdBy: User | string;
  isActive: boolean;
  usageCount: number;
  correctCount: number;
  incorrectCount: number;
  analytics?: QuestionAnalytics;
  createdAt: string;
  updatedAt: string;
}

export interface QuestionAnalytics {
  averageTimeSpent: number;
  successRate: number;
}

export interface QuestionBank {
  _id: string;
  title: string;
  description?: string;
  subject: string;
  questions: Question[] | string[];
  createdBy: User | string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Result {
  _id: string;
  exam: Exam | string;
  student: User | string;
  answers: Answer[];
  totalMarks: number;
  obtainedMarks: number;
  percentage: number;
  grade: 'A+' | 'A' | 'B+' | 'B' | 'C+' | 'C' | 'D' | 'F';
  status: 'in_progress' | 'completed' | 'submitted' | 'evaluated';
  startTime: string;
  endTime?: string;
  timeTaken: number;
  tabSwitchCount: number;
  ipAddress?: string;
  userAgent?: string;
  cheatingFlags: CheatingFlag[];
  reviewData?: ReviewData;
  analytics?: ResultAnalytics;
  createdAt: string;
  updatedAt: string;
}

export interface Answer {
  question: Question | string;
  selectedAnswer: number | boolean | string;
  isCorrect: boolean;
  marksObtained: number;
  timeSpent: number;
  attemptedAt: string;
}

export interface CheatingFlag {
  type: 'tab_switch' | 'window_blur' | 'copy_paste' | 'right_click' | 'keyboard_shortcut' | 'time_anomaly';
  timestamp: string;
  details?: string;
}

export interface ReviewData {
  questionsReviewed: number;
  answersChanged: number;
  timePerQuestion: TimePerQuestion[];
}

export interface TimePerQuestion {
  questionId: string;
  timeSpent: number;
}

export interface ResultAnalytics {
  correctAnswers: number;
  incorrectAnswers: number;
  unattempted: number;
  accuracy: number;
  averageTimePerQuestion: number;
}

export interface AuthResponse {
  success: boolean;
  message: string;
  data: {
    token: string;
    user: User;
  };
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: {
    items: T[];
    pagination: {
      currentPage: number;
      totalPages: number;
      totalItems: number;
    };
  };
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  studentId: string;
  department: string;
  semester: number;
}

export interface ExamFormData {
  title: string;
  description?: string;
  subject: string;
  duration: number;
  totalMarks: number;
  passingMarks: number;
  startTime: string;
  endTime: string;
  instructions?: string;
  allowedAttempts?: number;
  randomizeQuestions?: boolean;
  randomizeOptions?: boolean;
  showResultsImmediately?: boolean;
  preventTabSwitch?: boolean;
  autoSubmit?: boolean;
}

export interface QuestionFormData {
  questionText: string;
  questionType: 'mcq' | 'true_false' | 'short_answer';
  options?: string[];
  correctAnswer: number | boolean | string;
  explanation?: string;
  marks: number;
  difficulty?: 'easy' | 'medium' | 'hard';
  category?: string;
  tags?: string[];
  imageUrl?: string;
}

export interface QuestionBankFormData {
  title: string;
  description?: string;
  subject: string;
  questions: string[];
}

export interface ExamSubmissionData {
  examId: string;
  answers: {
    questionId: string;
    selectedAnswer: number | boolean | string;
    timeSpent?: number;
  }[];
  timeTaken: number;
}

export interface ExamStats {
  totalParticipants: number;
  averageScore: number;
  highestScore: number;
  lowestScore: number;
  passCount: number;
  passRate: number;
}

export interface LeaderboardEntry {
  rank: number;
  student: {
    firstName: string;
    lastName: string;
    studentId?: string;
  };
  percentage: number;
  grade: string;
  timeTaken: number;
}

export interface DashboardStats {
  totalExams: number;
  activeExams: number;
  completedExams: number;
  totalStudents: number;
  averageScore: number;
  passRate: number;
}
