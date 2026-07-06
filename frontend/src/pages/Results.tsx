import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiService } from '../services/api';
import { Result, Exam } from '../types';
import LoadingSpinner from '../components/LoadingSpinner';
import { ChartBarIcon, EyeIcon } from '@heroicons/react/24/outline';

const Results: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.role === 'admin';

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // For students
  const [studentResults, setStudentResults] = useState<Result[]>([]);
  
  // For admins
  const [exams, setExams] = useState<Exam[]>([]);
  const [selectedExamId, setSelectedExamId] = useState<string>('');
  const [examResults, setExamResults] = useState<Result[]>([]);

  useEffect(() => {
    if (isAdmin) {
      fetchExamsForAdmin();
    } else if (user?.id || (user as any)?._id) {
      fetchStudentResults((user?.id || (user as any)?._id) as string);
    }
  }, [isAdmin, user]);

  useEffect(() => {
    if (isAdmin && selectedExamId) {
      fetchExamResults(selectedExamId);
    }
  }, [selectedExamId, isAdmin]);

  const fetchExamsForAdmin = async () => {
    try {
      setLoading(true);
      const response = await apiService.getExams({ limit: 100 });
      if (response.data && response.data.exams) {
        setExams(response.data.exams);
        if (response.data.exams.length > 0) {
          setSelectedExamId(response.data.exams[0]._id);
        }
      }
    } catch (err) {
      console.error('Error fetching exams:', err);
      setError('Failed to load exams.');
    } finally {
      setLoading(false);
    }
  };

  const fetchExamResults = async (examId: string) => {
    try {
      setLoading(true);
      const response = await apiService.getExamResults(examId, { limit: 100 });
      if (response.data && response.data.results) {
        setExamResults(response.data.results);
      }
    } catch (err) {
      console.error('Error fetching exam results:', err);
      setError('Failed to load results for selected exam.');
    } finally {
      setLoading(false);
    }
  };

  const fetchStudentResults = async (studentId: string) => {
    try {
      setLoading(true);
      const response = await apiService.getStudentResults(studentId, { limit: 100 });
      if (response.data && response.data.results) {
        setStudentResults(response.data.results);
      }
    } catch (err) {
      console.error('Error fetching student results:', err);
      setError('Failed to load your results.');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'submitted':
      case 'completed':
        return <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-success-100 text-success-800">Evaluated</span>;
      case 'in_progress':
        return <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-warning-100 text-warning-800">In Progress</span>;
      default:
        return <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-secondary-100 text-secondary-800">{status}</span>;
    }
  };

  if (loading && !selectedExamId) {
    return (
      <div className="flex justify-center items-center h-64">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900 dark:text-white">
            {isAdmin ? 'Examination Results' : 'My Results'}
          </h1>
          <p className="text-secondary-600 dark:text-slate-400">
            {isAdmin ? 'View and analyze student performances' : 'View your past examination scores'}
          </p>
        </div>
        {isAdmin && (
          <button className="btn btn-secondary flex items-center">
            <ChartBarIcon className="h-4 w-4 mr-2" />
            Analytics Profile
          </button>
        )}
      </div>

      {error && (
        <div className="bg-error-50 text-error-800 p-4 rounded-md">
          {error}
        </div>
      )}

      {isAdmin && (
        <div className="bg-white p-4 rounded-lg shadow-sm border border-secondary-200">
          <label className="block text-sm font-medium text-secondary-700 mb-2">
            Select Exam to View Results:
          </label>
          <select
            value={selectedExamId}
            onChange={(e) => setSelectedExamId(e.target.value)}
            className="input max-w-md"
          >
            {exams.map(exam => (
              <option key={exam._id} value={exam._id}>
                {exam.title} ({exam.subject})
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="card">
        <div className="overflow-hidden">
          <table className="min-w-full divide-y divide-secondary-200">
            <thead className="bg-secondary-50 dark:bg-slate-900/50">
              <tr>
                {isAdmin ? (
                  <>
                    <th className="px-6 py-3 text-left text-xs font-medium text-secondary-500 dark:text-slate-400 uppercase tracking-wider">Student ID</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-secondary-500 dark:text-slate-400 uppercase tracking-wider">Student Name</th>
                  </>
                ) : (
                  <>
                    <th className="px-6 py-3 text-left text-xs font-medium text-secondary-500 dark:text-slate-400 uppercase tracking-wider">Exam Title</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-secondary-500 dark:text-slate-400 uppercase tracking-wider">Subject</th>
                  </>
                )}
                <th className="px-6 py-3 text-left text-xs font-medium text-secondary-500 dark:text-slate-400 uppercase tracking-wider">Score</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-secondary-500 dark:text-slate-400 uppercase tracking-wider">Grade</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-secondary-500 dark:text-slate-400 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-center text-xs font-medium text-secondary-500 dark:text-slate-400 uppercase tracking-wider">Action</th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-slate-800/20 divide-y divide-secondary-200 dark:divide-slate-700">
              {isAdmin ? (
                // ADMIN VIEW
                examResults.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-4 text-center text-secondary-500">
                      {loading ? 'Loading...' : 'No results found for this exam.'}
                    </td>
                  </tr>
                ) : (
                  examResults.map((result) => {
                    // result.student will be hydrated normally from backend if populate is set.
                     // Fallback to manual ID if not.
                    const student = result.student as any;
                    return (
                      <tr key={result._id} className="hover:bg-secondary-50 dark:hover:bg-slate-800/30 transition-colors">
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-secondary-900 dark:text-white">
                          {student?.studentId || 'N/A'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-secondary-600 dark:text-slate-400">
                           {student ? `${student.firstName} ${student.lastName}` : 'Unknown'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-secondary-600 dark:text-slate-400">
                          {result.obtainedMarks} / {result.totalMarks || '-'} ({result.percentage?.toFixed(1) || 0}%)
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="font-semibold text-secondary-900 dark:text-white">{result.grade || 'N/A'}</span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {getStatusBadge(result.status)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-center text-sm font-medium">
                          <button
                            onClick={() => navigate(`/admin/results/${result._id}`)}
                            className="text-primary-600 hover:text-primary-900 flex items-center justify-center w-full"
                            title="View Details"
                          >
                            <EyeIcon className="h-5 w-5 mr-1" /> View
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )
              ) : (
                // STUDENT VIEW
                studentResults.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-4 text-center text-secondary-500">
                      {loading ? 'Loading...' : 'You do not have any past exam results.'}
                    </td>
                  </tr>
                ) : (
                  studentResults.map((result) => {
                    const exam = result.exam as any;
                    return (
                      <tr key={result._id} className="hover:bg-secondary-50 dark:hover:bg-slate-800/30 transition-colors">
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-secondary-900 dark:text-white">
                          {exam?.title || 'Deleted Exam'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-secondary-600 dark:text-slate-400">
                          {exam?.subject || 'N/A'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-secondary-600 dark:text-slate-400">
                          {result.obtainedMarks} / {result.totalMarks || exam?.totalMarks || '-'} ({result.percentage?.toFixed(1) || 0}%)
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                           <span className="font-semibold text-secondary-900 dark:text-white">{result.grade || 'N/A'}</span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {getStatusBadge(result.status)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-center text-sm font-medium">
                          <button
                            onClick={() => navigate(`/student/results/${result._id}`)}
                            className="text-primary-600 hover:text-primary-900 flex items-center justify-center w-full"
                          >
                             <EyeIcon className="h-5 w-5 mr-1" /> View Details
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Results;
