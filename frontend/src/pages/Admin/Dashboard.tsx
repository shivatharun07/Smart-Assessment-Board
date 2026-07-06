import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { apiService } from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner';
import {
  BookOpenIcon,
  UserGroupIcon,
  ClipboardDocumentListIcon,
  ChartBarIcon,
  PlusIcon,
  ArrowTrendingUpIcon,
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon
} from '@heroicons/react/24/outline';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, AreaChart, Area
} from 'recharts';

interface DashboardStats {
  totalExams: number;
  activeExams: number;
  completedExams: number;
  totalStudents: number;
  averageScore: number;
  passRate: number;
}

interface RecentExam {
  _id: string;
  title: string;
  subject: string;
  status: string;
  startTime: string;
  participants?: any[];
}

const AdminDashboard: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentExams, setRecentExams] = useState<RecentExam[]>([]);
  const [loading, setLoading] = useState(true);
  const [analytics, setAnalytics] = useState<{
    trends: any[];
    scoreDistribution: any[];
    passFailRatio: any[];
  }>({
    trends: [],
    scoreDistribution: [],
    passFailRatio: []
  });

  const fetchDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      
      // Fetch exams for stats
      const examsResponse = await apiService.getExams({ limit: 100 });
      const exams = examsResponse.data.exams;
      
      // Fetch students
      const studentsResponse = await apiService.getStudents({ limit: 1 });
      const totalStudents = studentsResponse.data.pagination.totalStudents;
      
      // Calculate stats
      const totalExams = exams.length;
      const activeExams = exams.filter(exam => exam.status === 'active').length;
      const completedExams = exams.filter(exam => exam.status === 'completed').length;
      
      // For demo purposes, use mock data for average score and pass rate
      const averageScore = 75.5;
      const passRate = 82.3;
      
      setStats({
        totalExams,
        activeExams,
        completedExams,
        totalStudents,
        averageScore,
        passRate
      });
      
      // Get recent exams
      const recent = exams.slice(0, 5);
      setRecentExams(recent);

      // Fetch analytics
      const analyticsRes = await apiService.getAdminDashboardStats();
      if (analyticsRes.success) {
        setAnalytics(analyticsRes.data);
      }
      
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-success-100 text-success-800';
      case 'completed':
        return 'bg-secondary-100 text-secondary-800';
      case 'published':
        return 'bg-primary-100 text-primary-800';
      case 'draft':
        return 'bg-warning-100 text-warning-800';
      default:
        return 'bg-secondary-100 text-secondary-800';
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
      <div>
        <h1 className="text-2xl font-bold text-secondary-900 dark:text-white">Admin Dashboard</h1>
        <p className="text-secondary-600 dark:text-slate-400">Welcome back, {user?.firstName}!</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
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
              <ClockIcon className="h-8 w-8 text-success-600" />
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-secondary-500 dark:text-slate-400 truncate">
                  Active Exams
                </dt>
                <dd className="text-lg font-medium text-secondary-900 dark:text-white">
                  {stats?.activeExams || 0}
                </dd>
              </dl>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <UserGroupIcon className="h-8 w-8 text-warning-600" />
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-secondary-500 dark:text-slate-400 truncate">
                  Total Students
                </dt>
                <dd className="text-lg font-medium text-secondary-900 dark:text-white">
                  {stats?.totalStudents || 0}
                </dd>
              </dl>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <ChartBarIcon className="h-8 w-8 text-primary-600" />
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-secondary-500 dark:text-slate-400 truncate">
                  Average Score
                </dt>
                <dd className="text-lg font-medium text-secondary-900 dark:text-white">
                  {stats?.averageScore.toFixed(1) || '0'}%
                </dd>
              </dl>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <ArrowTrendingUpIcon className="h-8 w-8 text-success-600" />
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-secondary-500 dark:text-slate-400 truncate">
                  Pass Rate
                </dt>
                <dd className="text-lg font-medium text-secondary-900 dark:text-white">
                  {stats?.passRate.toFixed(1) || '0'}%
                </dd>
              </dl>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <ClipboardDocumentListIcon className="h-8 w-8 text-secondary-600" />
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-secondary-500 dark:text-slate-400 truncate">
                  Completed Exams
                </dt>
                <dd className="text-lg font-medium text-secondary-900 dark:text-white">
                  {stats?.completedExams || 0}
                </dd>
              </dl>
            </div>
          </div>
        </div>
      </div>

      {/* Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="text-lg font-medium text-secondary-900 dark:text-white mb-6">Score Distribution</h2>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.scoreDistribution}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} />
                <YAxis axisLine={false} tickLine={false} />
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                />
                <Bar dataKey="count" fill="#2563eb" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <h2 className="text-lg font-medium text-secondary-900 dark:text-white mb-6">Pass vs Fail Ratio</h2>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={analytics.passFailRatio}
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  <Cell fill="#16a34a" />
                  <Cell fill="#dc2626" />
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="card">
        <h2 className="text-lg font-medium text-secondary-900 dark:text-white mb-6">Exam Participation Trends</h2>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={analytics.trends}>
              <defs>
                <linearGradient id="colorStudents" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2563eb" stopOpacity={0.1}/>
                  <stop offset="95%" stopColor="#2563eb" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
              <XAxis dataKey="name" axisLine={false} tickLine={false} />
              <YAxis axisLine={false} tickLine={false} />
              <Tooltip />
              <Area type="monotone" dataKey="students" stroke="#2563eb" fillOpacity={1} fill="url(#colorStudents)" strokeWidth={3} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recent Exams */}
      <div className="card">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-medium text-secondary-900 dark:text-white">Recent Exams</h2>
          <button 
            onClick={() => navigate('/admin/exams/create')}
            className="btn btn-primary flex items-center"
          >
            <PlusIcon className="h-4 w-4 mr-2" />
            Create Exam
          </button>
        </div>

        <div className="overflow-hidden">
          <table className="min-w-full divide-y divide-secondary-200">
            <thead className="bg-secondary-50 dark:bg-slate-900/50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-secondary-500 dark:text-slate-400 uppercase tracking-wider">
                  Exam Title
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-secondary-500 dark:text-slate-400 uppercase tracking-wider">
                  Subject
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-secondary-500 dark:text-slate-400 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-secondary-500 dark:text-slate-400 uppercase tracking-wider">
                  Participants
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-secondary-500 dark:text-slate-400 uppercase tracking-wider">
                  Date
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-slate-800/20 divide-y divide-secondary-200 dark:divide-slate-700">
              {recentExams.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-4 text-center text-secondary-500 dark:text-slate-500">
                    No exams found
                  </td>
                </tr>
              ) : (
                recentExams.map((exam) => (
                  <tr key={exam._id} className="hover:bg-secondary-50 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-secondary-900 dark:text-white">
                      {exam.title}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-secondary-600 dark:text-slate-400">
                      {exam.subject}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(exam.status)}`}>
                        {exam.status.charAt(0).toUpperCase() + exam.status.slice(1)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-secondary-600 dark:text-slate-400">
                      {exam.participants?.length || 0}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-secondary-600 dark:text-slate-400">
                      {new Date(exam.startTime).toLocaleDateString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <button className="card hover:shadow-md transition-shadow cursor-pointer">
          <div className="flex flex-col items-center text-center">
            <PlusIcon className="h-8 w-8 text-primary-600 mb-2" />
            <h3 className="text-sm font-medium text-secondary-900 dark:text-white">Create Exam</h3>
            <p className="text-xs text-secondary-500 dark:text-slate-400 mt-1">Start a new exam</p>
          </div>
        </button>

        <button className="card hover:shadow-md transition-shadow cursor-pointer">
          <div className="flex flex-col items-center text-center">
            <BookOpenIcon className="h-8 w-8 text-success-600 mb-2" />
            <h3 className="text-sm font-medium text-secondary-900 dark:text-white">Manage Exams</h3>
            <p className="text-xs text-secondary-500 dark:text-slate-400 mt-1">View and edit exams</p>
          </div>
        </button>


        <button className="card hover:shadow-md transition-shadow cursor-pointer">
          <div className="flex flex-col items-center text-center">
            <ChartBarIcon className="h-8 w-8 text-secondary-600 mb-2" />
            <h3 className="text-sm font-medium text-secondary-900 dark:text-white">View Results</h3>
            <p className="text-xs text-secondary-500 dark:text-slate-400 mt-1">Exam analytics</p>
          </div>
        </button>
      </div>
    </div>
  );
};

export default AdminDashboard;
