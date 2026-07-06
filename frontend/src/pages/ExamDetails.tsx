import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiService } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import {
  ArrowLeftIcon,
  ClockIcon,
  CalendarIcon,
  UserIcon,
  BookOpenIcon,
  CheckCircleIcon,
  PlayIcon,
  PencilIcon,
  TrashIcon
} from '@heroicons/react/24/outline';

interface Question {
  questionText: string;
  options: string[];
  correctAnswer: number;
  marks: number;
  questionNumber: number;
}

interface Exam {
  _id: string;
  title: string;
  description: string;
  subject: string;
  department: string;
  semester: number;
  duration: number;
  totalMarks: number;
  passingMarks: number;
  startTime: string;
  endTime: string;
  status: string;
  instructions: string;
  questions: Question[];
  createdBy: {
    _id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  createdAt: string;
  participants?: any[];
}

const ExamDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [exam, setExam] = useState<Exam | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (id) {
      fetchExamDetails(id);
    }
  }, [id]);

  const fetchExamDetails = async (examId: string) => {
    try {
      setLoading(true);
      const response = await apiService.getExam(examId);
      
      if (response.data) {
        setExam(response.data.exam as any);
      } else {
        setError('Exam not found');
      }
    } catch (error) {
      console.error('Error fetching exam details:', error);
      setError('Failed to load exam details');
    } finally {
      setLoading(false);
    }
  };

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
      case 'cancelled':
        return 'bg-error-100 text-error-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
      return `${hours}h ${mins}m`;
    }
    return `${mins}m`;
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this exam? This action cannot be undone.')) {
      return;
    }

    try {
      await apiService.deleteExam(id!);
      navigate('/exams');
    } catch (error) {
      console.error('Error deleting exam:', error);
      alert('Failed to delete exam');
    }
  };

  const handlePublish = async () => {
    try {
      await apiService.publishExam(id!);
      fetchExamDetails(id!);
    } catch (error) {
      console.error('Error publishing exam:', error);
      alert('Failed to publish exam');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (error || !exam) {
    return (
      <div className="text-center py-12">
        <h2 className="text-lg font-medium text-secondary-900 mb-2">Error</h2>
        <p className="text-secondary-500">{error || 'Exam not found'}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/exams')}
            className="btn btn-secondary flex items-center gap-2"
          >
            <ArrowLeftIcon className="h-4 w-4" />
            Back to Exams
          </button>
          <div>
            <h1 className="text-2xl font-bold text-secondary-900 dark:text-white">{exam.title}</h1>
            <p className="text-secondary-600 dark:text-slate-400">Exam Details</p>
          </div>
        </div>
        
        {user?.role === 'admin' && (
          <div className="flex items-center gap-2">
            {exam.status === 'draft' && (
              <button
                onClick={handlePublish}
                className="btn btn-primary flex items-center gap-2"
              >
                <PlayIcon className="h-4 w-4" />
                Publish Exam
              </button>
            )}
            <button
              onClick={() => navigate(`/exams/${exam._id}/edit`)}
              className="btn btn-secondary flex items-center gap-2"
            >
              <PencilIcon className="h-4 w-4" />
              Edit
            </button>
            <button
              onClick={handleDelete}
              className="btn btn-error flex items-center gap-2"
            >
              <TrashIcon className="h-4 w-4" />
              Delete
            </button>
          </div>
        )}
      </div>

      {/* Exam Info */}
      <div className="card">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-secondary-900 dark:text-white">Exam Information</h2>
          <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(exam.status)}`}>
            {exam.status.charAt(0).toUpperCase() + exam.status.slice(1)}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div>
            <label className="block text-sm font-medium text-secondary-700 dark:text-slate-400 mb-2">Subject</label>
            <div className="flex items-center gap-2">
              <BookOpenIcon className="h-4 w-4 text-secondary-500" />
              <span className="text-secondary-900 dark:text-white font-medium">{exam.subject}</span>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-secondary-700 dark:text-slate-400 mb-2">Department</label>
            <span className="text-secondary-900 dark:text-white font-medium">{exam.department}</span>
          </div>

          <div>
            <label className="block text-sm font-medium text-secondary-700 dark:text-slate-400 mb-2">Semester</label>
            <span className="text-secondary-900 dark:text-white font-medium">Semester {exam.semester}</span>
          </div>

          <div>
            <label className="block text-sm font-medium text-secondary-700 dark:text-slate-400 mb-2">Duration</label>
            <div className="flex items-center gap-2">
              <ClockIcon className="h-4 w-4 text-secondary-500" />
              <span className="text-secondary-900 dark:text-white font-medium">{formatDuration(exam.duration)}</span>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-secondary-700 dark:text-slate-400 mb-2">Total Marks</label>
            <span className="text-secondary-900 dark:text-white font-medium">{exam.totalMarks}</span>
          </div>

          <div>
            <label className="block text-sm font-medium text-secondary-700 dark:text-slate-400 mb-2">Passing Marks</label>
            <span className="text-secondary-900 dark:text-white font-medium">{exam.passingMarks}</span>
          </div>

          <div>
            <label className="block text-sm font-medium text-secondary-700 dark:text-slate-400 mb-2">Start Time</label>
            <div className="flex items-center gap-2">
              <CalendarIcon className="h-4 w-4 text-secondary-500" />
              <span className="text-secondary-900 dark:text-white font-medium">{formatDate(exam.startTime)}</span>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-secondary-700 dark:text-slate-400 mb-2">End Time</label>
            <div className="flex items-center gap-2">
              <CalendarIcon className="h-4 w-4 text-secondary-500" />
              <span className="text-secondary-900 dark:text-white font-medium">{formatDate(exam.endTime)}</span>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-secondary-700 dark:text-slate-400 mb-2">Created By</label>
            <div className="flex items-center gap-2">
              <UserIcon className="h-4 w-4 text-secondary-500" />
              <span className="text-secondary-900 dark:text-white font-medium">
                {exam.createdBy.firstName} {exam.createdBy.lastName}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-6">
          <label className="block text-sm font-medium text-secondary-700 dark:text-slate-400 mb-2">Description</label>
          <p className="text-secondary-900 dark:text-white bg-secondary-50 dark:bg-slate-900/50 p-4 rounded-lg">{exam.description}</p>
        </div>

        {exam.instructions && (
          <div className="mt-6">
            <label className="block text-sm font-medium text-secondary-700 dark:text-slate-400 mb-2">Instructions</label>
            <p className="text-secondary-900 dark:text-white bg-secondary-50 dark:bg-slate-900/50 p-4 rounded-lg">{exam.instructions}</p>
          </div>
        )}
      </div>

      {/* Questions */}
      <div className="card">
        <h2 className="text-lg font-semibold text-secondary-900 dark:text-white mb-6">
          Questions ({exam.questions.length})
        </h2>

        <div className="space-y-6">
          {exam.questions.map((question, index) => (
            <div key={index} className="border border-secondary-200 dark:border-slate-700 rounded-lg p-6">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <span className="flex items-center justify-center w-8 h-8 bg-primary-100 text-primary-800 rounded-full font-medium text-sm">
                    {question.questionNumber}
                  </span>
                  <span className="text-sm font-medium text-secondary-500">{question.marks} marks</span>
                </div>
              </div>

              <h3 className="text-lg font-medium text-secondary-900 dark:text-white mb-4">
                {question.questionText}
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {question.options.map((option, optIndex) => (
                  <div
                    key={optIndex}
                    className={`flex items-center gap-3 p-3 rounded-lg border ${
                      optIndex === question.correctAnswer
                        ? 'border-success-300 bg-success-50 dark:bg-success-500/10 dark:border-success-500/30'
                        : 'border-secondary-200 dark:border-slate-700 bg-secondary-50 dark:bg-slate-900/50'
                    }`}
                  >
                    <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                      optIndex === question.correctAnswer
                        ? 'border-success-500 bg-success-500'
                        : 'border-secondary-300'
                    }`}>
                      {optIndex === question.correctAnswer && (
                        <CheckCircleIcon className="h-4 w-4 text-white" />
                      )}
                    </div>
                    <span className={`font-medium ${
                      optIndex === question.correctAnswer
                        ? 'text-success-800 dark:text-success-400'
                        : 'text-secondary-700 dark:text-slate-300'
                    }`}>
                      {String.fromCharCode(65 + optIndex)}. {option}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Statistics */}
      {user?.role === 'admin' && (
        <div className="card">
          <h2 className="text-lg font-semibold text-secondary-900 dark:text-white mb-6">Exam Statistics</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-primary-600">{exam.questions.length}</div>
              <div className="text-sm text-secondary-600 dark:text-slate-400">Total Questions</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-success-600">{exam.totalMarks}</div>
              <div className="text-sm text-secondary-600 dark:text-slate-400">Total Marks</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-warning-600">{exam.passingMarks}</div>
              <div className="text-sm text-secondary-600 dark:text-slate-400">Passing Marks</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ExamDetails;
