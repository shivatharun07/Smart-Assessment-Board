import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { apiService } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import {
  ArrowLeftIcon,
  PlusIcon,
  TrashIcon
} from '@heroicons/react/24/outline';

interface Question {
  id: string;
  questionText: string;
  options: string[];
  correctAnswer: number;
  marks: number;
}

interface CreateExamFormData {
  title: string;
  description: string;
  duration: number;
  startTime: string;
  endTime: string;
  department: string;
  semester: number;
  totalMarks: number;
  passingMarks: number;
  instructions: string;
}

const createExamSchema = yup.object().shape({
  title: yup.string().required('Exam title is required'),
  description: yup.string().required('Description is required'),
  duration: yup.number().required('Duration is required').min(10, 'Duration must be at least 10 minutes'),
  startTime: yup.string().required('Start time is required'),
  endTime: yup.string().required('End time is required'),
  department: yup.string().required('Department is required'),
  semester: yup.number().required('Semester is required').min(1).max(10),
  totalMarks: yup.number().required('Total marks is required').min(1),
  passingMarks: yup.number().required('Passing marks is required').min(1),
  instructions: yup.string().optional().default('')
});

const CreateExam: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [questions, setQuestions] = useState<Question[]>([
    {
      id: '1',
      questionText: '',
      options: ['', '', '', ''],
      correctAnswer: 0,
      marks: 1
    }
  ]);

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch
  } = useForm<any>({
    resolver: yupResolver(createExamSchema),
    defaultValues: {
      title: '',
      description: '',
      duration: 60,
      startTime: '',
      endTime: '',
      department: '',
      semester: 1,
      totalMarks: 100,
      passingMarks: 40,
      instructions: ''
    }
  });

  const totalMarks = watch('totalMarks');
  const passingMarks = watch('passingMarks');

  const addQuestion = () => {
    const newQuestion: Question = {
      id: Date.now().toString(),
      questionText: '',
      options: ['', '', '', ''],
      correctAnswer: 0,
      marks: 1
    };
    setQuestions([...questions, newQuestion]);
  };

  const removeQuestion = (id: string) => {
    if (questions.length > 1) {
      setQuestions(questions.filter(q => q.id !== id));
    }
  };

  const updateQuestion = (id: string, field: keyof Question, value: any) => {
    setQuestions(questions.map(q => 
      q.id === id ? { ...q, [field]: value } : q
    ));
  };

  const onSubmit = async (data: CreateExamFormData) => {
    try {
      setLoading(true);

      // Validate questions
      const validQuestions = questions.filter(q => 
        q.questionText.trim() && 
        q.options.every(opt => opt.trim()) &&
        q.marks > 0
      );

      if (validQuestions.length === 0) {
        alert('Please add at least one valid question');
        return;
      }

      const examData = {
        ...data,
        subject: data.title, // Use title as subject for now
        startTime: data.startTime, // Keep as string
        endTime: data.endTime, // Keep as string
        questions: validQuestions,
        createdBy: user?.id || (user as any)?._id,
        status: 'draft'
      };

      const response = await apiService.createExam(examData);
      
      if (response) {
        alert('Exam created successfully!');
        navigate('/admin/exams');
      } else {
        alert('Failed to create exam');
      }
    } catch (error) {
      console.error('Error creating exam:', error);
      alert('Server error occurred');
    } finally {
      setLoading(false);
    }
  };

  if (user?.role !== 'admin') {
    return (
      <div className="text-center py-12">
        <h2 className="text-lg font-medium text-secondary-900 mb-2">Access Denied</h2>
        <p className="text-secondary-500">Only administrators can create exams.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900 dark:text-white">Create Exam</h1>
          <p className="text-secondary-600 dark:text-slate-400">Create a new examination</p>
        </div>
        <button
          onClick={() => navigate('/exams')}
          className="btn btn-secondary flex items-center gap-2"
        >
          <ArrowLeftIcon className="h-4 w-4" />
          Back to Exams
        </button>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
        {/* Basic Information */}
        <div className="card">
          <h2 className="text-lg font-semibold text-secondary-900 dark:text-white mb-4">Basic Information</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-secondary-700 dark:text-slate-300 mb-2">
                Exam Title *
              </label>
              <input
                {...register('title')}
                type="text"
                className={`input ${errors.title ? 'border-error-300' : ''}`}
                placeholder="e.g., Mid-Term Examination"
              />
              {errors.title && (
                <p className="mt-1 text-sm text-error-600">{errors.title.message as string}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-secondary-700 dark:text-slate-300 mb-2">
                Duration (minutes) *
              </label>
              <input
                {...register('duration', { valueAsNumber: true })}
                type="number"
                className={`input ${errors.duration ? 'border-error-300' : ''}`}
                placeholder="60"
              />
              {errors.duration && (
                <p className="mt-1 text-sm text-error-600">{errors.duration.message as string}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-secondary-700 dark:text-slate-300 mb-2">
                Department *
              </label>
              <select
                {...register('department')}
                className={`input ${errors.department ? 'border-error-300' : ''}`}
              >
                <option value="">Select Department</option>
                <option value="Computer Science">Computer Science</option>
                <option value="Information Technology">Information Technology</option>
                <option value="Electronics">Electronics</option>
                <option value="Mechanical">Mechanical</option>
                <option value="Civil">Civil</option>
                <option value="Electrical">Electrical</option>
              </select>
              {errors.department && (
                <p className="mt-1 text-sm text-error-600">{errors.department.message as string}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-secondary-700 dark:text-slate-300 mb-2">
                Semester *
              </label>
              <select
                {...register('semester', { valueAsNumber: true })}
                className={`input ${errors.semester ? 'border-error-300' : ''}`}
              >
                {[...Array(10)].map((_, i) => (
                  <option key={i + 1} value={i + 1}>
                    Semester {i + 1}
                  </option>
                ))}
              </select>
              {errors.semester && (
                <p className="mt-1 text-sm text-error-600">{errors.semester.message as string}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-secondary-700 dark:text-slate-300 mb-2">
                Total Marks *
              </label>
              <input
                {...register('totalMarks', { valueAsNumber: true })}
                type="number"
                className={`input ${errors.totalMarks ? 'border-error-300' : ''}`}
                placeholder="100"
              />
              {errors.totalMarks && (
                <p className="mt-1 text-sm text-error-600">{errors.totalMarks.message as string}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-secondary-700 dark:text-slate-300 mb-2">
                Passing Marks *
              </label>
              <input
                {...register('passingMarks', { valueAsNumber: true })}
                type="number"
                className={`input ${errors.passingMarks ? 'border-error-300' : ''}`}
                placeholder="40"
                max={totalMarks}
              />
              {errors.passingMarks && (
                <p className="mt-1 text-sm text-error-600">{errors.passingMarks.message as string}</p>
              )}
              {passingMarks > totalMarks && (
                <p className="mt-1 text-sm text-error-600">Passing marks cannot exceed total marks</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-secondary-700 dark:text-slate-300 mb-2">
                Start Time *
              </label>
              <input
                {...register('startTime')}
                type="datetime-local"
                className={`input ${errors.startTime ? 'border-error-300' : ''}`}
              />
              {errors.startTime && (
                <p className="mt-1 text-sm text-error-600">{errors.startTime.message as string}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-secondary-700 dark:text-slate-300 mb-2">
                End Time *
              </label>
              <input
                {...register('endTime')}
                type="datetime-local"
                className={`input ${errors.endTime ? 'border-error-300' : ''}`}
              />
              {errors.endTime && (
                <p className="mt-1 text-sm text-error-600">{errors.endTime.message as string}</p>
              )}
            </div>
          </div>

          <div className="mt-6">
            <label className="block text-sm font-medium text-secondary-700 dark:text-slate-300 mb-2">
              Description *
            </label>
            <textarea
              {...register('description')}
              rows={3}
              className={`input ${errors.description ? 'border-error-300' : ''}`}
              placeholder="Provide a detailed description of the exam..."
            />
            {errors.description && (
                <p className="mt-1 text-sm text-error-600">{errors.description.message as string}</p>
              )}
          </div>

          <div className="mt-6">
            <label className="block text-sm font-medium text-secondary-700 dark:text-slate-300 mb-2">
              Instructions
            </label>
            <textarea
              {...register('instructions')}
              rows={3}
              className="input"
              placeholder="Special instructions for students..."
            />
          </div>
        </div>

        {/* Questions Section */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-secondary-900 dark:text-white">Questions</h2>
            <button
              type="button"
              onClick={addQuestion}
              className="btn btn-secondary flex items-center gap-2"
            >
              <PlusIcon className="h-4 w-4" />
              Add Question
            </button>
          </div>

          <div className="space-y-6">
            {questions.map((question, index) => (
              <div key={question.id} className="border border-secondary-200 rounded-lg p-4">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-medium text-secondary-900 dark:text-white">Question {index + 1}</h3>
                  {questions.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeQuestion(question.id)}
                      className="text-error-600 hover:text-error-800"
                    >
                      <TrashIcon className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-secondary-700 dark:text-slate-300 mb-2">
                      Question Text
                    </label>
                    <textarea
                      value={question.questionText}
                      onChange={(e) => updateQuestion(question.id, 'questionText', e.target.value)}
                      rows={2}
                      className="input"
                      placeholder="Enter your question here..."
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {question.options.map((option, optIndex) => (
                      <div key={optIndex}>
                        <label className="block text-sm font-medium text-secondary-700 dark:text-slate-300 mb-2">
                          Option {String.fromCharCode(65 + optIndex)}
                        </label>
                        <input
                          type="text"
                          value={option}
                          onChange={(e) => {
                            const newOptions = [...question.options];
                            newOptions[optIndex] = e.target.value;
                            updateQuestion(question.id, 'options', newOptions);
                          }}
                          className="input"
                          placeholder={`Option ${String.fromCharCode(65 + optIndex)}`}
                        />
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-secondary-700 dark:text-slate-300 mb-2">
                        Correct Answer
                      </label>
                      <select
                        value={question.correctAnswer}
                        onChange={(e) => updateQuestion(question.id, 'correctAnswer', parseInt(e.target.value))}
                        className="input"
                      >
                        {question.options.map((_, optIndex) => (
                          <option key={optIndex} value={optIndex}>
                            Option {String.fromCharCode(65 + optIndex)}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-secondary-700 dark:text-slate-300 mb-2">
                        Marks
                      </label>
                      <input
                        type="number"
                        value={question.marks}
                        onChange={(e) => updateQuestion(question.id, 'marks', parseInt(e.target.value) || 0)}
                        className="input"
                        min="1"
                        placeholder="1"
                      />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Submit Button */}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary disabled:opacity-50"
          >
            {loading ? <LoadingSpinner size="sm" /> : 'Create Exam'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default CreateExam;
