import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiService } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import { Link } from 'react-router-dom';
import {
  BookOpenIcon,
  PlusIcon,
  MagnifyingGlassIcon,
  ClockIcon,
  UserGroupIcon
} from '@heroicons/react/24/outline';

interface Exam {
  _id: string;
  title: string;
  subject: string;
  status: string;
  startTime: string;
  endTime: string;
  duration: number;
  totalMarks: number;
  participants?: any[];
  createdBy?: any;
  percentage?: number;
  grade?: string;
  submittedAt?: string;
}

const ExamList: React.FC = () => {
  const { user } = useAuth();
  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchExams = useCallback(async () => {
    try {
      setLoading(true);
      
      if (user?.role === 'admin') {
        // Admins see all exams
        const params: any = {
          page,
          limit: 10
        };
        
        if (search) params.search = search;
        if (statusFilter) params.status = statusFilter;

        const response = await apiService.getExams(params);
        if (response.success) {
          setExams(response.data.exams);
          setTotalPages(response.data.pagination.totalPages);
        }
      } else {
        // Students see available exams + completed exams
        const studentId = user?.id || (user as any)?._id || '';
        const [activeResponse, upcomingResponse, resultsResponse] = await Promise.all([
          apiService.getActiveExams(),
          apiService.getUpcomingExams(),
          apiService.getStudentResults(studentId, { limit: 100 })
        ]);

        const activeExams = activeResponse.data.exams;
        const upcomingExams = upcomingResponse.data.exams;
        // Filter out completed results where the exam may have been deleted (result.exam is null)
        const results = resultsResponse.data.results.filter((r: any) => r.exam);

        // Filter out completed exams from active/upcoming
        const completedExamIds = results.map(result => {
          // If result.exam is a string, use that, otherwise use result.exam._id
          if (typeof result.exam === 'string') {
            return result.exam;
          }
          return result.exam._id;
        });
        const filteredActiveExams = activeExams.filter(exam => !completedExamIds.includes(exam._id));
        const filteredUpcomingExams = upcomingExams.filter(exam => !completedExamIds.includes(exam._id));

        // Add completed exams with completed status
        const completedExams = results.map(result => ({
          _id: result._id,
          title: 'Completed Exam',
          subject: 'Completed',
          status: 'completed',
          startTime: new Date().toISOString(),
          endTime: new Date().toISOString(),
          duration: 60,
          totalMarks: result.totalMarks || 0,
          participants: [],
          createdBy: null,
          percentage: result.percentage,
          grade: result.grade,
          submittedAt: result.endTime
        }));

        const allExams = [...filteredActiveExams, ...filteredUpcomingExams, ...completedExams];
        setExams(allExams);
        setTotalPages(1);
      }
    } catch (error) {
      console.error('Error fetching exams:', error);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, page, user?.role, user?.id, (user as any)?._id]);

  useEffect(() => {
    fetchExams();
  }, [fetchExams]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-success-100 text-success-800 dark:bg-success-500/10 dark:text-success-400';
      case 'completed':
        return 'bg-secondary-100 text-secondary-800 dark:bg-slate-500/10 dark:text-slate-400';
      case 'published':
        return 'bg-primary-100 text-primary-800 dark:bg-primary-500/10 dark:text-primary-400';
      case 'draft':
        return 'bg-warning-100 text-warning-800 dark:bg-warning-500/10 dark:text-warning-400';
      case 'expired':
        return 'bg-error-100 text-error-800 dark:bg-error-500/10 dark:text-error-400';
      default:
        return 'bg-secondary-100 text-secondary-800 dark:bg-slate-500/10 dark:text-slate-400';
    }
  };

  const canTakeExam = (exam: Exam) => {
    if (user?.role === 'admin') return false;
    const now = new Date();
    const startTime = new Date(exam.startTime);
    const endTime = new Date(exam.endTime);
    return exam.status === 'published' && startTime <= now && endTime >= now;
  };

  const getExamActions = (exam: Exam) => {
    if (user?.role === 'admin') {
      return (
        <div className="flex space-x-2">
          <Link
            to={`/admin/exams/${exam._id}`}
            className="btn btn-secondary"
          >
            View
          </Link>
          <Link
            to={`/admin/exams/${exam._id}/edit`}
            className="btn btn-primary"
          >
            Edit
          </Link>
        </div>
      );
    } else {
      if (exam.status === 'completed') {
        return (
          <div className="text-right">
            <div className="text-sm text-secondary-500 dark:text-slate-400">Score: {exam.percentage}%</div>
            <div className="text-sm font-medium dark:text-slate-300">{exam.grade}</div>
            <Link
              to={`/student/results/${exam._id}`}
              className="btn btn-secondary btn-sm mt-1"
            >
              View Results
            </Link>
          </div>
        );
      } else if (canTakeExam(exam)) {
        return (
          <Link
            to={`/student/exams/${exam._id}/take`}
            className="btn btn-primary"
          >
            Start Exam
          </Link>
        );
      } else {
        return (
          <Link
            to={`/student/exams/${exam._id}`}
            className="btn btn-secondary"
          >
            View Details
          </Link>
        );
      }
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900 dark:text-white">
            {user?.role === 'admin' ? 'Manage Exams' : 'Available Exams'}
          </h1>
          <p className="text-secondary-600 dark:text-slate-400">
            {user?.role === 'admin' 
              ? 'Create and manage your exams' 
              : 'Browse and take available exams'
            }
          </p>
        </div>
        
        {user?.role === 'admin' && (
          <Link
            to="/admin/exams/create"
            className="btn btn-primary flex items-center"
          >
            <PlusIcon className="h-4 w-4 mr-2" />
            Create Exam
          </Link>
        )}
      </div>

      {/* Filters */}
      <div className="card">
        <div className="flex flex-col space-y-4 sm:flex-row sm:space-y-0 sm:space-x-4">
          <div className="flex-1">
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <MagnifyingGlassIcon className="h-5 w-5 text-secondary-400" />
              </div>
              <input
                type="text"
                className="input pl-10"
                placeholder="Search exams..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
          
          <div className="sm:w-48">
            <select
              className="input"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Status</option>
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="active">Active</option>
              <option value="completed">Completed</option>
            </select>
          </div>
        </div>
      </div>

      {/* Exam List */}
      <div className="card">
        <div className="overflow-hidden">
          <table className="min-w-full divide-y divide-secondary-200">
            <thead className="bg-secondary-50 dark:bg-slate-900/50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-secondary-500 dark:text-slate-400 uppercase tracking-wider">
                  Exam Details
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-secondary-500 dark:text-slate-400 uppercase tracking-wider">
                  Schedule
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-secondary-500 dark:text-slate-400 uppercase tracking-wider">
                  Duration
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-secondary-500 dark:text-slate-400 uppercase tracking-wider">
                  Status
                </th>
                {user?.role === 'admin' && (
                  <th className="px-6 py-3 text-left text-xs font-medium text-secondary-500 dark:text-slate-400 uppercase tracking-wider">
                    Participants
                  </th>
                )}
                <th className="px-6 py-3 text-left text-xs font-medium text-secondary-500 dark:text-slate-400 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-slate-800/20 divide-y divide-secondary-200 dark:divide-slate-700">
              {exams.length === 0 ? (
                <tr>
                  <td colSpan={user?.role === 'admin' ? 6 : 5} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center">
                      <BookOpenIcon className="h-12 w-12 text-secondary-400 mb-4" />
                      <h3 className="text-lg font-medium text-secondary-900 mb-2">
                        No exams found
                      </h3>
                      <p className="text-secondary-500 dark:text-slate-500 mb-4">
                        {search || statusFilter 
                          ? 'Try adjusting your filters' 
                          : user?.role === 'admin' 
                            ? 'Create your first exam to get started'
                            : 'No exams are currently available'
                        }
                      </p>
                      {user?.role === 'admin' && !search && !statusFilter && (
                        <Link
                          to="/admin/exams/create"
                          className="btn btn-primary"
                        >
                          Create Exam
                        </Link>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                exams.map((exam, index) => (
                  <tr key={exam._id} className="hover:bg-secondary-50 dark:hover:bg-slate-800/30 transition-colors animate-in" style={{ animationDelay: `${index * 0.05}s` }}>
                    <td className="px-6 py-4">
                      <div>
                        <div className="text-sm font-medium text-secondary-900 dark:text-white">
                          {exam.title}
                        </div>
                        <div className="text-sm text-secondary-500 dark:text-slate-400">
                          {exam.subject} • {exam.totalMarks} marks
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-secondary-600 dark:text-slate-400">
                      <div className="flex flex-col">
                        <span>{new Date(exam.startTime).toLocaleDateString()}</span>
                        <span className="text-xs text-secondary-400 dark:text-slate-500">
                          {new Date(exam.startTime).toLocaleTimeString()} - {new Date(exam.endTime).toLocaleTimeString()}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-secondary-600 dark:text-slate-400">
                      <div className="flex items-center">
                        <ClockIcon className="h-4 w-4 mr-1" />
                        {exam.duration} min
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(exam.status)}`}>
                        {exam.status.charAt(0).toUpperCase() + exam.status.slice(1)}
                      </span>
                    </td>
                    {user?.role === 'admin' && (
                      <td className="px-6 py-4 text-sm text-secondary-600 dark:text-slate-400">
                        <div className="flex items-center">
                          <UserGroupIcon className="h-4 w-4 mr-1" />
                          {exam.participants?.length || 0}
                        </div>
                      </td>
                    )}
                    <td className="px-6 py-4">
                      {getExamActions(exam)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-6 flex items-center justify-between">
            <div className="text-sm text-secondary-700 dark:text-slate-300">
              Showing page {page} of {totalPages}
            </div>
            <div className="flex space-x-2">
              <button
                onClick={() => setPage(page - 1)}
                disabled={page === 1}
                className="btn btn-secondary disabled:opacity-50"
              >
                Previous
              </button>
              <button
                onClick={() => setPage(page + 1)}
                disabled={page === totalPages}
                className="btn btn-secondary disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ExamList;
