import React, { useState, useEffect } from 'react';
import { apiService } from '../../services/api';
import { QuestionBank, Question } from '../../types';
import LoadingSpinner from '../../components/LoadingSpinner';
import { PlusIcon, TrashIcon, PencilSquareIcon, EyeIcon } from '@heroicons/react/24/outline';

const AdminQuestionBanks: React.FC = () => {
  const [questionBanks, setQuestionBanks] = useState<QuestionBank[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBank, setEditingBank] = useState<QuestionBank | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    subject: '',
    questions: [] as string[]
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [banksRes, questionsRes] = await Promise.all([
        apiService.getQuestionBanks(),
        apiService.getQuestions({ limit: 1000 })
      ]);
      setQuestionBanks(banksRes.data);
      setQuestions(questionsRes.data.questions);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (bank?: QuestionBank) => {
    if (bank) {
      setEditingBank(bank);
      setFormData({
        title: bank.title,
        description: bank.description || '',
        subject: bank.subject,
        questions: (bank.questions as any[]).map(q => typeof q === 'string' ? q : q._id)
      });
    } else {
      setEditingBank(null);
      setFormData({ title: '', description: '', subject: '', questions: [] });
    }
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingBank) {
        await apiService.updateQuestionBank(editingBank._id, formData);
      } else {
        await apiService.createQuestionBank(formData);
      }
      setIsModalOpen(false);
      fetchData();
    } catch (error) {
      console.error('Error saving question bank:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this question bank?')) {
      try {
        await apiService.deleteQuestionBank(id);
        fetchData();
      } catch (error) {
        console.error('Error deleting question bank:', error);
      }
    }
  };

  const toggleQuestionSelection = (questionId: string) => {
    setFormData(prev => ({
      ...prev,
      questions: prev.questions.includes(questionId)
        ? prev.questions.filter(id => id !== questionId)
        : [...prev.questions, questionId]
    }));
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900 dark:text-white">Question Banks</h1>
          <p className="text-secondary-600 dark:text-slate-400">Organize questions into study banks for students</p>
        </div>
        <button onClick={() => handleOpenModal()} className="btn btn-primary flex items-center">
          <PlusIcon className="h-5 w-5 mr-2" />
          Create Bank
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {questionBanks.map(bank => (
          <div key={bank._id} className="card hover:shadow-md transition-shadow">
            <div className="p-5">
              <div className="flex justify-between items-start">
                <h3 className="text-lg font-semibold text-secondary-900 dark:text-white">{bank.title}</h3>
                <span className="bg-primary-50 dark:bg-primary-500/10 text-primary-700 dark:text-primary-400 text-xs px-2 py-1 rounded-full font-medium">
                  {bank.subject}
                </span>
              </div>
              <p className="mt-2 text-sm text-secondary-600 dark:text-slate-400 line-clamp-2">{bank.description}</p>
              <div className="mt-4 flex items-center text-sm text-secondary-500 dark:text-slate-500">
                <span>{bank.questions.length} Questions</span>
              </div>
              <div className="mt-6 flex justify-end space-x-3">
                <button onClick={() => handleOpenModal(bank)} className="text-primary-600 hover:text-primary-900">
                  <PencilSquareIcon className="h-5 w-5" />
                </button>
                <button onClick={() => handleDelete(bank._id)} className="text-error-600 hover:text-error-900">
                  <TrashIcon className="h-5 w-5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-secondary-900 bg-opacity-50 p-4">
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col border border-transparent dark:border-slate-700">
            <div className="p-6 border-b border-secondary-200 dark:border-slate-700">
              <h2 className="text-xl font-bold text-secondary-900 dark:text-white">
                {editingBank ? 'Edit Question Bank' : 'Create Question Bank'}
              </h2>
            </div>
            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-secondary-700 dark:text-slate-300">Title</label>
                  <input
                    type="text"
                    required
                    className="mt-1 block w-full rounded-md border-secondary-300 dark:border-slate-600 bg-white dark:bg-slate-900 dark:text-white shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm"
                    value={formData.title}
                    onChange={e => setFormData({ ...formData, title: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-secondary-700 dark:text-slate-300">Subject</label>
                  <input
                    type="text"
                    required
                    className="mt-1 block w-full rounded-md border-secondary-300 dark:border-slate-600 bg-white dark:bg-slate-900 dark:text-white shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm"
                    value={formData.subject}
                    onChange={e => setFormData({ ...formData, subject: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-secondary-700 dark:text-slate-300">Description</label>
                <textarea
                  className="mt-1 block w-full rounded-md border-secondary-300 dark:border-slate-600 bg-white dark:bg-slate-900 dark:text-white shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm"
                  rows={3}
                  value={formData.description}
                  onChange={e => setFormData({ ...formData, description: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-secondary-700 dark:text-slate-300 mb-2">Select Questions</label>
                <div className="border border-secondary-200 dark:border-slate-700 rounded-md max-h-60 overflow-y-auto">
                  <table className="min-w-full divide-y divide-secondary-200 dark:divide-slate-700">
                    <thead className="bg-secondary-50 dark:bg-slate-900 sticky top-0">
                      <tr>
                        <th className="px-4 py-2 text-left text-xs font-medium text-secondary-500 dark:text-slate-400 uppercase">
                          <input
                            type="checkbox"
                            checked={formData.questions.length === questions.length && questions.length > 0}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setFormData({ ...formData, questions: questions.map(q => q._id) });
                              } else {
                                setFormData({ ...formData, questions: [] });
                              }
                            }}
                            className="rounded border-secondary-300 dark:border-slate-600 text-primary-600 focus:ring-primary-500 bg-white dark:bg-slate-900"
                          />
                        </th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-secondary-500 dark:text-slate-400 uppercase">Question</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-secondary-500 dark:text-slate-400 uppercase">Type</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-slate-800 divide-y divide-secondary-200 dark:divide-slate-700">
                      {questions.map(q => (
                        <tr key={q._id} className="hover:bg-secondary-50 dark:hover:bg-slate-700 cursor-pointer">
                          <td className="px-4 py-2">
                            <input
                              type="checkbox"
                              checked={formData.questions.includes(q._id)}
                              onChange={() => toggleQuestionSelection(q._id)}
                              className="rounded border-secondary-300 dark:border-slate-600 text-primary-600 focus:ring-primary-500 bg-white dark:bg-slate-900"
                            />
                          </td>
                          <td className="px-4 py-2 text-sm text-secondary-900 dark:text-white truncate max-w-xs">{q.questionText}</td>
                          <td className="px-4 py-2 text-sm text-secondary-500 dark:text-slate-400">{q.questionType}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="mt-2 text-xs text-secondary-500 dark:text-slate-500">{formData.questions.length} questions selected</p>
              </div>
            </form>
            <div className="p-6 border-t border-secondary-200 dark:border-slate-700 flex justify-end space-x-3">
              <button onClick={() => setIsModalOpen(false)} className="btn btn-secondary">Cancel</button>
              <button onClick={handleSubmit} className="btn btn-primary">Save Bank</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminQuestionBanks;
