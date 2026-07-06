import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { apiService } from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner';
import { Link } from 'react-router-dom';
import {
  BookOpenIcon,
  ClockIcon,
  ClipboardDocumentListIcon,
  CheckCircleIcon,
  PlayIcon,
  CalendarIcon
} from '@heroicons/react/24/outline';

interface StudentStats {
  totalExams: number;
  completedExams: number;
  upcomingExams: number;
  averageScore: number;
}

interface RecentExam {
  _id: string;
  title: string;
  subject: string;
  startTime: string;
  endTime: string;
  duration: number;
  status: string;
  percentage?: number;
  grade?: string;
  submittedAt?: string;
  obtainedMarks?: number;
}

const StudentDashboard: React.FC = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState<StudentStats | null>(null);
  const [recentExams, setRecentExams] = useState<RecentExam[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);


  async function fetchDashboardData() {
    try {
      setLoading(true);
      console.log('🔍 StudentDashboard: Fetching dashboard data');
      
      // Fetch active and upcoming exams
      const [activeResponse, upcomingResponse, resultsResponse] = await Promise.all([
        apiService.getActiveExams(),
        apiService.getUpcomingExams(),
        apiService.getStudentResults(user?.id || (user as any)?._id || '', { limit: 100 })
      ]);

      console.log('🔍 StudentDashboard: Active exams response:', activeResponse);
      console.log('🔍 StudentDashboard: Upcoming exams response:', upcomingResponse);
      console.log('🔍 StudentDashboard: Results response:', resultsResponse);

      const activeExams = activeResponse.data.exams;
      const upcomingExams = upcomingResponse.data.exams;
      // Filter out completed results where the exam may have been deleted (result.exam is null)
      const results = resultsResponse.data.results.filter((r: any) => r.exam);

      console.log('🔍 StudentDashboard: Active exams count:', activeExams.length);
      console.log('🔍 StudentDashboard: Upcoming exams count:', upcomingExams.length);
      console.log('🔍 StudentDashboard: Results count:', results.length);

      // Filter out exams that are already completed
      const completedExamIds = results.map(result => {
        // If result.exam is a string, use that, otherwise use result.exam._id
        if (typeof result.exam === 'string') {
          return result.exam;
        }
        return result.exam._id;
      });
      const filteredActiveExams = activeExams.filter(exam => !completedExamIds.includes(exam._id));
      const filteredUpcomingExams = upcomingExams.filter(exam => !completedExamIds.includes(exam._id));
      
      console.log('🔍 StudentDashboard: Filtered active exams:', filteredActiveExams.length);
      console.log('🔍 StudentDashboard: Filtered upcoming exams:', filteredUpcomingExams.length);

      // Calculate stats - use filtered counts
      const totalExams = filteredActiveExams.length + filteredUpcomingExams.length + results.length;
      const completedExams = results.length;
      const upcomingCount = filteredUpcomingExams.length;
      const averageScore = results.length > 0 
        ? results.reduce((acc: number, result: any) => acc + result.percentage, 0) / results.length 
        : 0;

      console.log('🔍 StudentDashboard: Stats calculation:', {
        totalExams,
        completedExams,
        upcomingCount,
        activeExamsCount: filteredActiveExams.length,
        averageScore
      });

      setStats({
        totalExams,
        completedExams,
        upcomingExams: upcomingCount,
        averageScore
      });

      // Combine recent exams
      const recent = [
        ...filteredActiveExams.slice(0, 2),
        ...filteredUpcomingExams.slice(0, 2),
        ...results.slice(0, 1).map(result => ({
          _id: result._id,
          title: 'Completed Exam',
          subject: 'Completed',
          startTime: new Date().toISOString(),
          endTime: new Date().toISOString(),
          duration: 60,
          status: 'completed',
          submittedAt: result.endTime,
          obtainedMarks: result.obtainedMarks,
          percentage: result.percentage,
          grade: result.grade
        }))
      ].slice(0, 5);
      
      console.log('🔍 StudentDashboard: Recent exams combined:', recent);
      setRecentExams(recent);
      
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-success-100 text-success-800';
      case 'published':
        return 'bg-primary-100 text-primary-800';
      case 'completed':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-secondary-100 text-secondary-800';
    }
  };

  const canTakeExam = (exam: RecentExam) => {
    // For testing purposes, allow all published exams
    return exam.status === 'published';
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
      <div>
        <h1 className="text-2xl font-bold text-secondary-900 dark:text-white">Student Dashboard</h1>
        <p className="text-secondary-600 dark:text-slate-400">Welcome back, {user?.firstName}!</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <BookOpenIcon className="h-8 w-8 text-primary-600" />
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-secondary-500 dark:text-slate-400 truncate">
                  Total Exams
                </dt>
                <dd className="text-lg font-medium text-secondary-900 dark:text-white">
                  {stats?.totalExams || 0}
                </dd>
              </dl>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <PlayIcon className="h-8 w-8 text-success-600" />
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-secondary-500 dark:text-slate-400 truncate">
                  Available Now
                </dt>
                <dd className="text-lg font-medium text-secondary-900 dark:text-white">
                  {recentExams.filter(exam => canTakeExam(exam)).length}
                </dd>
              </dl>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <CalendarIcon className="h-8 w-8 text-warning-600" />
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-secondary-500 dark:text-slate-400 truncate">
                  Upcoming
                </dt>
                <dd className="text-lg font-medium text-secondary-900 dark:text-white">
                  {stats?.upcomingExams || 0}
                </dd>
              </dl>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <CheckCircleIcon className="h-8 w-8 text-secondary-600" />
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-secondary-500 dark:text-slate-400 truncate">
                  Completed
                </dt>
                <dd className="text-lg font-medium text-secondary-900 dark:text-white">
                  {stats?.completedExams || 0}
                </dd>
              </dl>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Exams */}
      <div className="card">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-medium text-secondary-900 dark:text-white">Recent & Upcoming Exams</h2>
          <Link
            to="/student/exams"
            className="btn btn-secondary"
          >
            View All
          </Link>
        </div>

        <div className="space-y-4">
          {recentExams.length === 0 ? (
            <div className="text-center py-8">
              <BookOpenIcon className="mx-auto h-12 w-12 text-secondary-400" />
              <h3 className="mt-2 text-sm font-medium text-secondary-900">No exams available</h3>
              <p className="mt-1 text-sm text-secondary-500">
                Check back later for new exams.
              </p>
            </div>
          ) : (
            recentExams.map((exam) => (
              <div key={exam._id} className="flex items-center justify-between p-4 bg-secondary-50 dark:bg-slate-900/50 rounded-xl border border-transparent dark:border-slate-700/50">
                <div className="flex-1">
                  <div className="flex items-center">
                    <h3 className="text-sm font-medium text-secondary-900 dark:text-white">{exam.title}</h3>
                    <span className={`ml-2 inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(exam.status)}`}>
                      {exam.status.charAt(0).toUpperCase() + exam.status.slice(1)}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center text-sm text-secondary-500 dark:text-slate-400">
                    <span>{exam.subject}</span>
                    <span className="mx-2">•</span>
                    <span>{exam.duration} minutes</span>
                    <span className="mx-2">•</span>
                    <span>{new Date(exam.startTime).toLocaleDateString()}</span>
                  </div>
                </div>
                <div className="ml-4">
                  {exam.status === 'completed' ? (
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
                  ) : canTakeExam(exam) ? (
                    <Link
                      to={`/student/exams/${exam._id}/take`}
                      className="btn btn-primary"
                    >
                      Start Exam
                    </Link>
                  ) : (
                    <button
                      disabled
                      className="btn btn-secondary"
                    >
                      {new Date(exam.startTime) > new Date() ? 'Upcoming' : 'Not Available'}
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <Link
          to="/student/exams"
          className="card hover:shadow-md transition-shadow cursor-pointer"
        >
          <div className="flex flex-col items-center text-center">
            <BookOpenIcon className="h-8 w-8 text-primary-600 mb-2" />
            <h3 className="text-sm font-medium text-secondary-900 dark:text-white">Browse Exams</h3>
            <p className="text-xs text-secondary-500 dark:text-slate-400 mt-1">View available exams</p>
          </div>
        </Link>

        <Link
          to="/student/results"
          className="card hover:shadow-md transition-shadow cursor-pointer"
        >
          <div className="flex flex-col items-center text-center">
            <ClipboardDocumentListIcon className="h-8 w-8 text-success-600 mb-2" />
            <h3 className="text-sm font-medium text-secondary-900 dark:text-white">My Results</h3>
            <p className="text-xs text-secondary-500 dark:text-slate-400 mt-1">View exam results</p>
          </div>
        </Link>

        <Link
          to="/profile"
          className="card hover:shadow-md transition-shadow cursor-pointer"
        >
          <div className="flex flex-col items-center text-center">
            <ClockIcon className="h-8 w-8 text-warning-600 mb-2" />
            <h3 className="text-sm font-medium text-secondary-900 dark:text-white">Profile</h3>
            <p className="text-xs text-secondary-500 dark:text-slate-400 mt-1">Update your info</p>
          </div>
        </Link>
      </div>

      {/* Performance Summary */}
      {stats?.averageScore && stats.averageScore > 0 && (
        <div className="card">
          <h2 className="text-lg font-medium text-secondary-900 dark:text-white mb-4">Performance Summary</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="text-center">
              <div className="text-2xl font-bold text-primary-600">
                {stats.averageScore.toFixed(1)}%
              </div>
              <div className="text-sm text-secondary-500 dark:text-slate-400">Average Score</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-success-600">
                {stats.completedExams}
              </div>
              <div className="text-sm text-secondary-500 dark:text-slate-400">Exams Completed</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-warning-600">
                {stats.upcomingExams}
              </div>
              <div className="text-sm text-secondary-500 dark:text-slate-400">Upcoming Exams</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentDashboard;
