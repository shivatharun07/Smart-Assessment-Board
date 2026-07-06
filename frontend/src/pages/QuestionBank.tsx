import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiService } from '../services/api';
import { Question } from '../types';
import LoadingSpinner from '../components/LoadingSpinner';
import {
  PlusIcon,
  TrashIcon,
  PencilSquareIcon
} from '@heroicons/react/24/outline';

const QuestionBank: React.FC = () => {
  const navigate = useNavigate();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchQuestions();
  }, []);

  const fetchQuestions = async () => {
    try {
      setLoading(true);
      const response = await apiService.getQuestions({ limit: 100 });
      if (response && response.data && response.data.questions) {
        setQuestions(response.data.questions);
      }
    } catch (err) {
      console.error('Error fetching questions:', err);
      setError('Failed to load questions.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this question?')) {
      try {
        await apiService.deleteQuestion(id);
        setQuestions(questions.filter(q => q._id !== id));
      } catch (err) {
        console.error('Error deleting question', err);
        alert('Failed to delete question');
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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900 dark:text-white">Question Bank</h1>
          <p className="text-secondary-600 dark:text-slate-400">Manage examination questions</p>
        </div>
        <button
          onClick={() => navigate('/admin/questions/create')}
          className="btn btn-primary flex items-center"
        >
          <PlusIcon className="h-4 w-4 mr-2" />
          Create Question
        </button>
      </div>

      {error && (
        <div className="bg-error-50 text-error-800 p-4 rounded-md">
          {error}
        </div>
      )}

      <div className="card">
        <div className="overflow-hidden">
          <table className="min-w-full divide-y divide-secondary-200">
            <thead className="bg-secondary-50 dark:bg-slate-900/50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-secondary-500 dark:text-slate-400 uppercase tracking-wider">
                  Question Text
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-secondary-500 dark:text-slate-400 uppercase tracking-wider">
                  Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-secondary-500 dark:text-slate-400 uppercase tracking-wider">
                  Difficulty
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-secondary-500 dark:text-slate-400 uppercase tracking-wider">
                  Marks
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-secondary-500 dark:text-slate-400 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-slate-800/20 divide-y divide-secondary-200 dark:divide-slate-700">
              {questions.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-4 text-center text-secondary-500">
                    No questions found in the question bank.
                  </td>
                </tr>
              ) : (
                questions.map((q) => (
                  <tr key={q._id} className="hover:bg-secondary-50 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-secondary-900 dark:text-white line-clamp-2">
                        {q.questionText}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-secondary-600 dark:text-slate-400">
                      {q.questionType === 'mcq' ? 'Multiple Choice' :
                       q.questionType === 'true_false' ? 'True/False' :
                       q.questionType === 'short_answer' ? 'Short Answer' : q.questionType}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        q.difficulty === 'easy' ? 'bg-success-100 text-success-800' :
                        q.difficulty === 'medium' ? 'bg-warning-100 text-warning-800' :
                        q.difficulty === 'hard' ? 'bg-error-100 text-error-800' :
                        'bg-secondary-100 text-secondary-800'
                      }`}>
                        {q.difficulty ? q.difficulty.charAt(0).toUpperCase() + q.difficulty.slice(1) : 'Not Set'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-secondary-600 dark:text-slate-400">
                      {q.marks}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center text-sm font-medium">
                      <button
                        onClick={() => navigate(`/admin/questions/${q._id}/edit`)}
                        className="text-primary-600 hover:text-primary-900 mx-2"
                        title="Edit question"
                      >
                        <PencilSquareIcon className="h-5 w-5" />
                      </button>
                      <button
                        onClick={() => handleDelete(q._id)}
                        className="text-error-600 hover:text-error-900 mx-2"
                        title="Delete question"
                      >
                        <TrashIcon className="h-5 w-5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default QuestionBank;
