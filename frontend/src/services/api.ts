import axios, { AxiosInstance, AxiosResponse } from 'axios';
import { 
  User, 
  Exam, 
  Question, 
  Result, 
  AuthResponse, 
  ApiResponse, 
  LoginCredentials,
  RegisterData,
  ExamFormData,
  QuestionFormData,
  ExamSubmissionData,
  ExamStats,
  LeaderboardEntry,
  QuestionBank,
  QuestionBankFormData
} from '../types';

class ApiService {
  private api: AxiosInstance;

  constructor() {
    this.api = axios.create({
      baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000/api',
      timeout: 10000,
    });

    // Request interceptor to add auth token
    this.api.interceptors.request.use(
      (config) => {
        const token = localStorage.getItem('token');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // Response interceptor to handle common errors
    this.api.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          // Token expired or invalid
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          window.location.href = '/login';
        }
        return Promise.reject(error);
      }
    );
  }

  // Auth endpoints
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    const response: AxiosResponse<AuthResponse> = await this.api.post('/auth/login', credentials);
    return response.data;
  }

  async register(userData: RegisterData): Promise<AuthResponse> {
    const response: AxiosResponse<AuthResponse> = await this.api.post('/auth/register', userData);
    return response.data;
  }

  async getCurrentUser(): Promise<ApiResponse<{ user: User; examStats: any }>> {
    const response: AxiosResponse<ApiResponse<{ user: User; examStats: any }>> = await this.api.get('/auth/me');
    return response.data;
  }

  async updateProfile(userData: Partial<User>): Promise<ApiResponse<{ user: User }>> {
    const response: AxiosResponse<ApiResponse<{ user: User }>> = await this.api.put('/auth/profile', userData);
    return response.data;
  }

  async changePassword(currentPassword: string, newPassword: string): Promise<ApiResponse<{}>> {
    const response: AxiosResponse<ApiResponse<{}>> = await this.api.post('/auth/change-password', {
      currentPassword,
      newPassword,
    });
    return response.data;
  }

  // Exam endpoints
  async getExams(params?: {
    status?: string;
    subject?: string;
    page?: number;
    limit?: number;
  }): Promise<ApiResponse<{ exams: Exam[]; pagination: any }>> {
    const response: AxiosResponse<ApiResponse<{ exams: Exam[]; pagination: any }>> = await this.api.get('/exams', { params });
    return response.data;
  }

  async getExam(id: string): Promise<ApiResponse<{ exam: Exam }>> {
    const response: AxiosResponse<ApiResponse<{ exam: Exam }>> = await this.api.get(`/exams/${id}`);
    return response.data;
  }

  async createExam(examData: ExamFormData): Promise<ApiResponse<{ exam: Exam }>> {
    const response: AxiosResponse<ApiResponse<{ exam: Exam }>> = await this.api.post('/exams', examData);
    return response.data;
  }

  async updateExam(id: string, examData: Partial<ExamFormData>): Promise<ApiResponse<{ exam: Exam }>> {
    const response: AxiosResponse<ApiResponse<{ exam: Exam }>> = await this.api.put(`/exams/${id}`, examData);
    return response.data;
  }

  async publishExam(id: string): Promise<ApiResponse<{ exam: Exam }>> {
    const response: AxiosResponse<ApiResponse<{ exam: Exam }>> = await this.api.post(`/exams/${id}/publish`);
    return response.data;
  }

  async deleteExam(id: string): Promise<ApiResponse<{}>> {
    const response: AxiosResponse<ApiResponse<{}>> = await this.api.delete(`/exams/${id}`);
    return response.data;
  }

  async enrollInExam(id: string): Promise<ApiResponse<{}>> {
    const response: AxiosResponse<ApiResponse<{}>> = await this.api.post(`/exams/${id}/enroll`);
    return response.data;
  }

  async startExam(id: string): Promise<ApiResponse<{ exam: any; questions: any[]; resultId: string; timeRemaining: number }>> {
    const response: AxiosResponse<ApiResponse<{ exam: any; questions: any[]; resultId: string; timeRemaining: number }>> = await this.api.post(`/exams/${id}/start`);
    return response.data;
  }

  async getActiveExams(): Promise<ApiResponse<{ exams: Exam[] }>> {
    const response: AxiosResponse<ApiResponse<{ exams: Exam[] }>> = await this.api.get('/exams/active');
    return response.data;
  }

  async getUpcomingExams(): Promise<ApiResponse<{ exams: Exam[] }>> {
    const response: AxiosResponse<ApiResponse<{ exams: Exam[] }>> = await this.api.get('/exams/upcoming');
    return response.data;
  }

  // Question endpoints
  async getQuestions(params?: {
    questionType?: string;
    difficulty?: string;
    category?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<ApiResponse<{ questions: Question[]; pagination: any }>> {
    const response: AxiosResponse<ApiResponse<{ questions: Question[]; pagination: any }>> = await this.api.get('/questions', { params });
    return response.data;
  }

  async getQuestion(id: string): Promise<ApiResponse<{ question: Question }>> {
    const response: AxiosResponse<ApiResponse<{ question: Question }>> = await this.api.get(`/questions/${id}`);
    return response.data;
  }

  async createQuestion(questionData: QuestionFormData): Promise<ApiResponse<{ question: Question }>> {
    const response: AxiosResponse<ApiResponse<{ question: Question }>> = await this.api.post('/questions', questionData);
    return response.data;
  }

  async updateQuestion(id: string, questionData: Partial<QuestionFormData>): Promise<ApiResponse<{ question: Question }>> {
    const response: AxiosResponse<ApiResponse<{ question: Question }>> = await this.api.put(`/questions/${id}`, questionData);
    return response.data;
  }

  async deleteQuestion(id: string): Promise<ApiResponse<{}>> {
    const response: AxiosResponse<ApiResponse<{}>> = await this.api.delete(`/questions/${id}`);
    return response.data;
  }

  async createBulkQuestions(questions: QuestionFormData[]): Promise<ApiResponse<{ questions: Question[]; count: number }>> {
    const response: AxiosResponse<ApiResponse<{ questions: Question[]; count: number }>> = await this.api.post('/questions/bulk', { questions });
    return response.data;
  }

  async getQuestionTypeStats(): Promise<ApiResponse<any>> {
    const response: AxiosResponse<ApiResponse<any>> = await this.api.get('/questions/types/stats');
    return response.data;
  }

  async getDifficultyStats(): Promise<ApiResponse<any>> {
    const response: AxiosResponse<ApiResponse<any>> = await this.api.get('/questions/difficulty/stats');
    return response.data;
  }

  // Question Bank endpoints
  async getQuestionBanks(): Promise<ApiResponse<QuestionBank[]>> {
    const response: AxiosResponse<ApiResponse<QuestionBank[]>> = await this.api.get('/question-banks');
    return response.data;
  }

  async getQuestionBank(id: string): Promise<ApiResponse<QuestionBank>> {
    const response: AxiosResponse<ApiResponse<QuestionBank>> = await this.api.get(`/question-banks/${id}`);
    return response.data;
  }

  async createQuestionBank(data: QuestionBankFormData): Promise<ApiResponse<QuestionBank>> {
    const response: AxiosResponse<ApiResponse<QuestionBank>> = await this.api.post('/question-banks', data);
    return response.data;
  }

  async updateQuestionBank(id: string, data: Partial<QuestionBankFormData>): Promise<ApiResponse<QuestionBank>> {
    const response: AxiosResponse<ApiResponse<QuestionBank>> = await this.api.put(`/question-banks/${id}`, data);
    return response.data;
  }

  async deleteQuestionBank(id: string): Promise<ApiResponse<{}>> {
    const response: AxiosResponse<ApiResponse<{}>> = await this.api.delete(`/question-banks/${id}`);
    return response.data;
  }

  // Result endpoints
  async submitExam(submissionData: ExamSubmissionData): Promise<ApiResponse<{ result: Result }>> {
    const response: AxiosResponse<ApiResponse<{ result: Result }>> = await this.api.post('/results/submit', submissionData);
    return response.data;
  }

  async logCheatingAttempt(resultId: string, type: string, details?: string): Promise<ApiResponse<{}>> {
    const response: AxiosResponse<ApiResponse<{}>> = await this.api.post(`/results/${resultId}/cheating`, { type, details });
    return response.data;
  }

  async getExamResults(examId: string, params?: { page?: number; limit?: number }): Promise<ApiResponse<{ results: Result[]; pagination: any }>> {
    const response: AxiosResponse<ApiResponse<{ results: Result[]; pagination: any }>> = await this.api.get(`/results/exam/${examId}`, { params });
    return response.data;
  }

  async getStudentResults(studentId: string, params?: { page?: number; limit?: number }): Promise<ApiResponse<{ results: Result[]; pagination: any }>> {
    const response: AxiosResponse<ApiResponse<{ results: Result[]; pagination: any }>> = await this.api.get(`/results/student/${studentId}`, { params });
    return response.data;
  }

  async getResult(id: string): Promise<ApiResponse<{ result: Result }>> {
    const response: AxiosResponse<ApiResponse<{ result: Result }>> = await this.api.get(`/results/${id}`);
    return response.data;
  }

  async getExamStats(examId: string): Promise<ApiResponse<{ basicStats: ExamStats; gradeDistribution: any; scoreRanges: any }>> {
    const response: AxiosResponse<ApiResponse<{ basicStats: ExamStats; gradeDistribution: any; scoreRanges: any }>> = await this.api.get(`/results/exam/${examId}/stats`);
    return response.data;
  }

  async getLeaderboard(examId: string, params?: { limit?: number }): Promise<ApiResponse<{ leaderboard: LeaderboardEntry[] }>> {
    const response: AxiosResponse<ApiResponse<{ leaderboard: LeaderboardEntry[] }>> = await this.api.get(`/results/leaderboard/${examId}`, { params });
    return response.data;
  }

  async getGlobalLeaderboard(params?: { limit?: number }): Promise<ApiResponse<{ leaderboard: any[] }>> {
    const response: AxiosResponse<ApiResponse<{ leaderboard: any[] }>> = await this.api.get('/results/leaderboard', { params });
    return response.data;
  }

  async getAdminDashboardStats(): Promise<ApiResponse<{ trends: any[]; scoreDistribution: any[]; passFailRatio: any[] }>> {
    const response: AxiosResponse<ApiResponse<{ trends: any[]; scoreDistribution: any[]; passFailRatio: any[] }>> = await this.api.get('/results/admin/dashboard-stats');
    return response.data;
  }

  // User endpoints (Admin only)
  async getStudents(params?: {
    department?: string;
    semester?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<ApiResponse<{ students: User[]; pagination: any }>> {
    const response: AxiosResponse<ApiResponse<{ students: User[]; pagination: any }>> = await this.api.get('/users/students', { params });
    return response.data;
  }

  async getUserStats(): Promise<ApiResponse<any>> {
    const response: AxiosResponse<ApiResponse<any>> = await this.api.get('/users/stats');
    return response.data;
  }

  async getUserById(id: string): Promise<ApiResponse<{ user: User }>> {
    const response: AxiosResponse<ApiResponse<{ user: User }>> = await this.api.get(`/users/${id}`);
    return response.data;
  }

  async updateUserStatus(id: string, isActive: boolean): Promise<ApiResponse<{ user: User }>> {
    const response: AxiosResponse<ApiResponse<{ user: User }>> = await this.api.put(`/users/${id}/status`, { isActive });
    return response.data;
  }

  async bulkImportStudents(students: RegisterData[], defaultPassword?: string): Promise<ApiResponse<any>> {
    const response: AxiosResponse<ApiResponse<any>> = await this.api.post('/users/bulk-import', { students, defaultPassword });
    return response.data;
  }

  async deleteUser(id: string): Promise<ApiResponse<{}>> {
    const response: AxiosResponse<ApiResponse<{}>> = await this.api.delete(`/users/${id}`);
    return response.data;
  }

  async exportStudents(params?: { department?: string; semester?: string }): Promise<ApiResponse<{ students: any[]; total: number }>> {
    const response: AxiosResponse<ApiResponse<{ students: any[]; total: number }>> = await this.api.get('/users/export/students', { params });
    return response.data;
  }

  // Utility methods
  setAuthToken(token: string) {
    localStorage.setItem('token', token);
  }

  getAuthToken(): string | null {
    return localStorage.getItem('token');
  }

  removeAuthToken() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  }

  setUser(user: User) {
    localStorage.setItem('user', JSON.stringify(user));
  }

  getUser(): User | null {
    const userStr = localStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : null;
  }

  isAuthenticated(): boolean {
    return !!this.getAuthToken();
  }

  isAdmin(): boolean {
    const user = this.getUser();
    return user?.role === 'admin';
  }

  isStudent(): boolean {
    const user = this.getUser();
    return user?.role === 'student';
  }
}

export const apiService = new ApiService();
export default apiService;
