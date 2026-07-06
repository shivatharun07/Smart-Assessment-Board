import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { apiService } from '../services/api';
import { QuestionFormData } from '../types';
import LoadingSpinner from '../components/LoadingSpinner';
import { ArrowLeftIcon, PlusIcon, TrashIcon } from '@heroicons/react/24/outline';

const CreateQuestion: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isEditMode = !!id;

  const [loading, setLoading] = useState(isEditMode);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState<QuestionFormData>({
    questionText: '',
    questionType: 'mcq',
    options: ['', ''],
    correctAnswer: 0,
    explanation: '',
    marks: 1,
    difficulty: 'medium',
    category: '',
    tags: []
  });

  const [tagInput, setTagInput] = useState('');

  useEffect(() => {
    if (isEditMode) {
      fetchQuestion();
    }
  }, [id]);

  const fetchQuestion = async () => {
    try {
      const response = await apiService.getQuestion(id!);
      const q = response.data.question;
      setFormData({
        questionText: q.questionText,
        questionType: q.questionType,
        options: q.options || ['', ''],
        correctAnswer: q.correctAnswer,
        explanation: q.explanation || '',
        marks: q.marks,
        difficulty: q.difficulty,
        category: q.category || '',
        tags: q.tags || []
      });
    } catch (err) {
      console.error('Error fetching question:', err);
      setError('Failed to load question details.');
    } finally {
      setLoading(false);
    }
  };

  const handleTypeChange = (type: 'mcq' | 'true_false' | 'short_answer') => {
    let correctAnswer: any = 0;
    let options: string[] = [];

    if (type === 'mcq') {
      options = ['', ''];
      correctAnswer = 0;
    } else if (type === 'true_false') {
      correctAnswer = true;
    } else if (type === 'short_answer') {
      correctAnswer = '';
    }

    setFormData({ ...formData, questionType: type, options, correctAnswer });
  };

  const handleAddOption = () => {
    if (formData.options && formData.options.length < 6) {
      setFormData({
        ...formData,
        options: [...formData.options, '']
      });
    }
  };

  const handleRemoveOption = (index: number) => {
    if (formData.options && formData.options.length > 2) {
      const newOptions = formData.options.filter((_, i) => i !== index);
      let newCorrect: any = formData.correctAnswer;
      if (typeof newCorrect === 'number') {
        if (newCorrect === index) newCorrect = 0;
        else if (newCorrect > index) newCorrect -= 1;
      }
      setFormData({
        ...formData,
        options: newOptions,
        correctAnswer: newCorrect
      });
    }
  };

  const handleOptionChange = (index: number, value: string) => {
    if (formData.options) {
      const newOptions = [...formData.options];
      newOptions[index] = value;
      setFormData({ ...formData, options: newOptions });
    }
  };

  const handleAddTag = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && tagInput.trim()) {
      e.preventDefault();
      if (!formData.tags?.includes(tagInput.trim())) {
        setFormData({
          ...formData,
          tags: [...(formData.tags || []), tagInput.trim()]
        });
      }
      setTagInput('');
    }
  };

  const handleRemoveTag = (tag: string) => {
    setFormData({
      ...formData,
      tags: formData.tags?.filter(t => t !== tag)
    });
  };

  const handleSubmit = async (e: React.FormEvent, addAnother: boolean = false) => {
    e.preventDefault();
    setSaving(true);
    setError('');

    try {
      if (isEditMode) {
        await apiService.updateQuestion(id!, formData);
      } else {
        await apiService.createQuestion(formData);
      }
      
      if (addAnother) {
        setFormData({
          questionText: '',
          questionType: 'mcq',
          options: ['', ''],
          correctAnswer: 0,
          explanation: '',
          marks: 1,
          difficulty: 'medium',
          category: formData.category, // Keep category for convenience
          tags: []
        });
        window.scrollTo(0, 0);
      } else {
        navigate('/admin/questions');
      }
    } catch (err: any) {
      console.error('Error saving question:', err);
      const backendErrors = err.response?.data?.errors;
      if (backendErrors && Array.isArray(backendErrors)) {
        setError(backendErrors.map((e: any) => e.msg).join(', '));
      } else {
        setError(err.response?.data?.error || err.response?.data?.message || 'Failed to save question. Please try again.');
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      <div className="flex items-center justify-between">
          <button
            onClick={() => navigate('/admin/questions')}
            className="flex items-center text-secondary-600 hover:text-secondary-900 dark:text-slate-400 dark:hover:text-white"
          >
            <ArrowLeftIcon className="h-4 w-4 mr-2" />
            Back to Questions
          </button>
      </div>

      <div className="bg-white dark:bg-slate-800 shadow-sm border border-secondary-200 dark:border-slate-700 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-secondary-200 dark:border-slate-700 bg-secondary-50 dark:bg-slate-900/50">
          <h1 className="text-xl font-bold text-secondary-900 dark:text-white">
            {isEditMode ? 'Edit Question' : 'Create New Question'}
          </h1>
          <p className="text-sm text-secondary-600 dark:text-slate-400">Fill in the details for the examination question</p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {error && (
            <div className="bg-error-50 text-error-800 p-4 rounded-md text-sm border border-error-200">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-secondary-700 dark:text-slate-300">Question Text</label>
              <textarea
                required
                rows={4}
                className="mt-1 block w-full rounded-lg border-secondary-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm"
                placeholder="Enter your question here..."
                value={formData.questionText}
                onChange={e => setFormData({ ...formData, questionText: e.target.value })}
              />
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-secondary-700 dark:text-slate-300">Question Type</label>
                <select
                  className="mt-1 block w-full rounded-lg border-secondary-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm"
                  value={formData.questionType}
                  onChange={e => handleTypeChange(e.target.value as any)}
                >
                  <option value="mcq">Multiple Choice</option>
                  <option value="true_false">True / False</option>
                  <option value="short_answer">Short Answer</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-secondary-700 dark:text-slate-300">Difficulty</label>
                <select
                  className="mt-1 block w-full rounded-lg border-secondary-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm"
                  value={formData.difficulty}
                  onChange={e => setFormData({ ...formData, difficulty: e.target.value as any })}
                >
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-secondary-700 dark:text-slate-300">Marks</label>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  max="10"
                  required
                  className="mt-1 block w-full rounded-lg border-secondary-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm"
                  value={formData.marks}
                  onChange={e => setFormData({ ...formData, marks: parseFloat(e.target.value) })}
                />
              </div>
            </div>
          </div>

          <div className="border-t border-secondary-100 pt-6">
            {formData.questionType === 'mcq' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <label className="block text-sm font-medium text-secondary-700 dark:text-slate-300">Options</label>
                  <button
                    type="button"
                    onClick={handleAddOption}
                    disabled={formData.options!.length >= 6}
                    className="text-primary-600 hover:text-primary-900 text-sm font-medium flex items-center"
                  >
                    <PlusIcon className="h-4 w-4 mr-1" />
                    Add Option
                  </button>
                </div>
                <div className="space-y-3">
                  {formData.options?.map((option, index) => (
                    <div key={index} className="flex items-center space-x-3">
                      <input
                        type="radio"
                        name="correctAnswer"
                        checked={formData.correctAnswer === index}
                        onChange={() => setFormData({ ...formData, correctAnswer: index })}
                        className="h-4 w-4 text-primary-600 border-secondary-300 focus:ring-primary-500"
                      />
                      <input
                        type="text"
                        required
                        placeholder={`Option ${index + 1}`}
                        className="block w-full rounded-lg border-secondary-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm"
                        value={option}
                        onChange={e => handleOptionChange(index, e.target.value)}
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveOption(index)}
                        disabled={formData.options!.length <= 2}
                        className="text-secondary-400 hover:text-error-600"
                      >
                        <TrashIcon className="h-5 w-5" />
                      </button>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-secondary-500 dark:text-slate-500">Select the radio button next to the correct answer.</p>
              </div>
            )}

            {formData.questionType === 'true_false' && (
              <div className="space-y-4">
                <label className="block text-sm font-medium text-secondary-700 dark:text-slate-300">Correct Answer</label>
                <div className="flex space-x-4">
                  <label className="flex items-center px-4 py-2 border border-secondary-200 rounded-lg cursor-pointer hover:bg-secondary-50">
                    <input
                      type="radio"
                      name="tfAnswer"
                      checked={formData.correctAnswer === true}
                      onChange={() => setFormData({ ...formData, correctAnswer: true })}
                      className="h-4 w-4 text-primary-600 border-secondary-300 focus:ring-primary-500"
                    />
                    <span className="ml-2 text-sm text-secondary-700 dark:text-slate-300">True</span>
                  </label>
                  <label className="flex items-center px-4 py-2 border border-secondary-200 rounded-lg cursor-pointer hover:bg-secondary-50">
                    <input
                      type="radio"
                      name="tfAnswer"
                      checked={formData.correctAnswer === false}
                      onChange={() => setFormData({ ...formData, correctAnswer: false })}
                      className="h-4 w-4 text-primary-600 border-secondary-300 focus:ring-primary-500"
                    />
                    <span className="ml-2 text-sm text-secondary-700 dark:text-slate-300">False</span>
                  </label>
                </div>
              </div>
            )}

            {formData.questionType === 'short_answer' && (
              <div className="space-y-4">
                <label className="block text-sm font-medium text-secondary-700 dark:text-slate-300">Correct Answer (Keywords)</label>
                <input
                  type="text"
                  required
                  placeholder="Enter the expected answer or keywords..."
                  className="block w-full rounded-lg border-secondary-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm"
                  value={formData.correctAnswer as string}
                  onChange={e => setFormData({ ...formData, correctAnswer: e.target.value })}
                />
                <p className="text-xs text-secondary-500 dark:text-slate-500">For short answers, the system will check for an exact match (case-insensitive).</p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-t border-secondary-100 pt-6">
            <div>
              <label className="block text-sm font-medium text-secondary-700 dark:text-slate-300">Category</label>
              <input
                type="text"
                placeholder="e.g. Mathematics, Programming"
                className="mt-1 block w-full rounded-lg border-secondary-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm"
                value={formData.category}
                onChange={e => setFormData({ ...formData, category: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-secondary-700 dark:text-slate-300">Tags</label>
              <div className="mt-1 flex flex-wrap gap-2 p-2 border border-secondary-300 rounded-lg bg-white min-h-[38px]">
                {formData.tags?.map(tag => (
                  <span key={tag} className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-primary-100 text-primary-700">
                    {tag}
                    <button
                      type="button"
                      onClick={() => handleRemoveTag(tag)}
                      className="ml-1 text-primary-400 hover:text-primary-600"
                    >
                      ×
                    </button>
                  </span>
                ))}
                <input
                  type="text"
                  placeholder="Press Enter to add tags"
                  className="flex-1 outline-none text-sm border-none focus:ring-0 p-0"
                  value={tagInput}
                  onChange={e => setTagInput(e.target.value)}
                  onKeyDown={handleAddTag}
                />
              </div>
            </div>
          </div>

          <div className="pt-6">
            <label className="block text-sm font-medium text-secondary-700 dark:text-slate-300">Explanation (Optional)</label>
            <textarea
              rows={3}
              className="mt-1 block w-full rounded-lg border-secondary-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm"
              placeholder="Explain why this is the correct answer..."
              value={formData.explanation}
              onChange={e => setFormData({ ...formData, explanation: e.target.value })}
            />
          </div>

          <div className="pt-6 border-t border-secondary-100 flex justify-end space-x-3">
            <button
              type="button"
              onClick={() => navigate('/admin/questions')}
              className="btn btn-secondary"
            >
              Cancel
            </button>
            {!isEditMode && (
              <button
                type="button"
                disabled={saving}
                onClick={(e) => handleSubmit(e as any, true)}
                className="btn btn-secondary min-w-[150px] flex justify-center items-center"
              >
                {saving ? <LoadingSpinner size="sm" /> : 'Save & Add Another'}
              </button>
            )}
            <button
              type="submit"
              disabled={saving}
              className="btn btn-primary min-w-[120px] flex justify-center items-center"
            >
              {saving ? <LoadingSpinner size="sm" color="white" /> : (isEditMode ? 'Update Question' : 'Create Question')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateQuestion;
