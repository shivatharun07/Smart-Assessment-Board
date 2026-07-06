import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { apiService } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import {
  ArrowLeftIcon,
  ClockIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  ArrowsPointingOutIcon
} from '@heroicons/react/24/outline';
import confetti from 'canvas-confetti';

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
  duration: number;
  totalMarks: number;
  passingMarks: number;
  startTime: string;
  endTime: string;
  status: string;
  instructions: string;
  questions: Question[];
  createdBy: {
    firstName: string;
    lastName: string;
  };
}

interface Answer {
  questionNumber: number;
  selectedOption: number;
}

const TakeExam: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [exam, setExam] = useState<Exam | null>(null);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [taking, setTaking] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [error, setError] = useState('');
  const [cheatingAttempts, setCheatingAttempts] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [randomizedQuestions, setRandomizedQuestions] = useState<Question[]>([]);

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
        const examData = response.data.exam as any;
        setExam(examData);
        
        // Randomize questions and options
        const shuffledQuestions = [...examData.questions]
          .sort(() => Math.random() - 0.5)
          .map((q, idx) => ({
            ...q,
            originalIndex: q.questionNumber - 1, // Keep track for answer submission if needed
            shuffledOptions: [...q.options].map((opt, i) => ({ text: opt, originalIdx: i }))
              .sort(() => Math.random() - 0.5)
          }));
        
        setRandomizedQuestions(shuffledQuestions);

        // Initialize answers based on randomized order
        const initialAnswers = shuffledQuestions.map((q: any) => ({
          questionNumber: q.questionNumber,
          selectedOption: -1
        }));
        setAnswers(initialAnswers);
      } else {
        setError('Exam not found');
      }
    } catch (error) {
      setError('Failed to load exam details');
    } finally {
      setLoading(false);
    }
  };

  const handleStartExam = async () => {
    if (!exam) return;
    
    // Request Fullscreen
    try {
      const element = document.documentElement;
      if (element.requestFullscreen) {
        await element.requestFullscreen();
      }
    } catch (err) {
      console.warn('Fullscreen request failed');
    }

    setStarting(true);
    try {
      const response = await apiService.startExam(exam._id);
      
      if (response.data && response.data.exam) {
        setExam(response.data.exam);
        setTimeRemaining(response.data.timeRemaining);
      } else {
        setTimeRemaining(exam.duration * 60);
      }
      
      setTaking(true);
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Failed to start exam';
      setError(errorMessage);
    } finally {
      setStarting(false);
    }
  };

  const handleAnswerSelect = (questionNumber: number, selectedOption: number) => {
    setAnswers((prev) =>
      prev.map((answer) =>
        answer.questionNumber === questionNumber
          ? { ...answer, selectedOption }
          : answer
      )
    );
  };

  const handleSubmitExam = useCallback(async () => {
    if (!exam) return;
    
    setSubmitting(true);
    try {
      // Calculate score
      let score = 0;
      answers.forEach((answer) => {
        const question = exam.questions.find(q => q.questionNumber === answer.questionNumber);
        if (question && answer.selectedOption === question.correctAnswer) {
          score += question.marks;
        }
      });

      const submissionData = {
        examId: exam._id,
        answers: answers.map(answer => ({
          questionId: answer.questionNumber.toString(),
          selectedAnswer: answer.selectedOption,
          timeSpent: 0
        })),
        score,
        timeTaken: exam.duration * 60 - timeRemaining
      };

      console.log('🔍 TakeExam: Submitting exam with data:', JSON.stringify(submissionData, null, 2));
      console.log('🔍 TakeExam: Exam ID type:', typeof exam._id);
      console.log('🔍 TakeExam: Exam ID value:', exam._id);

      // Submit exam
      const response = await apiService.submitExam(submissionData);
      
      // Confetti Effect!
      confetti({
        particleCount: 150,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#2563eb', '#16a34a', '#ca8a04']
      });

      alert('Exam submitted successfully!');
      
      // Navigate to results
      const resultId = response.data?.result?._id;
      if (resultId) {
        navigate(`/student/results/${resultId}`);
      } else {
        navigate('/student/dashboard');
      }
    } catch (error: any) {
      console.error('🔍 TakeExam: Error submitting exam:', error);
      console.log('🔍 TakeExam: Error response:', error.response?.data);
      console.log('🔍 TakeExam: Error status:', error.response?.status);
      console.log('🔍 TakeExam: Error status text:', error.response?.statusText);
      
      if (error.response?.data?.errors) {
        console.log('🔍 TakeExam: Validation errors:', error.response.data.errors);
      }
      
      const errorMessage = error.response?.data?.message || 'Failed to submit exam';
      setError(errorMessage);
    } finally {
      setSubmitting(false);
    }
  }, [exam, answers, timeRemaining, navigate]);

  // Anti-cheating listeners
  useEffect(() => {
    if (!taking) return;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        setCheatingAttempts(prev => {
          const newCount = prev + 1;
          alert(`Warning (${newCount}): Please do not switch tabs or minimize the window during the exam! This incident has been logged.`);
          return newCount;
        });
      }
    };

    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
      if (!document.fullscreenElement) {
        alert('Notice: You have exited fullscreen mode. Please stay in fullscreen for the duration of the exam.');
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, [taking]);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (taking && timeRemaining > 0) {
      timer = setInterval(() => {
        setTimeRemaining((prev) => {
          if (prev <= 1) {
            handleSubmitExam(); 
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [taking, timeRemaining, handleSubmitExam]);

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  const isExamAvailable = () => {
    if (!exam) return false;
    const now = new Date();
    const startTime = new Date(exam.startTime);
    const endTime = new Date(exam.endTime);
    return now >= startTime && now <= endTime && exam.status === 'published';
  };

  const getAnsweredCount = () => {
    return answers.filter(a => a.selectedOption >= 0).length;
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

  if (!taking) {
    return (
      <div className="space-y-6">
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
            <p className="text-secondary-600 dark:text-slate-400">Exam Instructions</p>
          </div>
        </div>

        <div className="card">
          <div className="mb-6">
            <h2 className="text-lg font-semibold text-secondary-900 dark:text-white mb-4">Exam Information</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <div className="text-center p-4 bg-secondary-50 dark:bg-slate-900/50 rounded-lg">
                <div className="text-2xl font-bold text-primary-600">{exam.questions.length}</div>
                <div className="text-sm text-secondary-600 dark:text-slate-400">Questions</div>
              </div>
              <div className="text-center p-4 bg-secondary-50 dark:bg-slate-900/50 rounded-lg">
                <div className="text-2xl font-bold text-success-600">{exam.duration} min</div>
                <div className="text-sm text-secondary-600 dark:text-slate-400">Duration</div>
              </div>
              <div className="text-center p-4 bg-secondary-50 dark:bg-slate-900/50 rounded-lg">
                <div className="text-2xl font-bold text-warning-600">{exam.totalMarks}</div>
                <div className="text-sm text-secondary-600 dark:text-slate-400">Total Marks</div>
              </div>
            </div>
          </div>

          <div className="mb-6">
            <h3 className="text-lg font-semibold text-secondary-900 dark:text-white mb-3">Instructions</h3>
            <div className="bg-secondary-50 dark:bg-slate-900/50 p-4 rounded-lg">
              <p className="text-secondary-900 dark:text-slate-300 whitespace-pre-line">
                {exam.instructions || 'Please read all questions carefully before answering. You cannot go back to previous questions once submitted.'}
              </p>
            </div>
          </div>

          <div className="mb-6">
            <h3 className="text-lg font-semibold text-secondary-900 dark:text-white mb-3">Important Notes</h3>
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-secondary-700 dark:text-slate-400">
                <CheckCircleIcon className="h-5 w-5 text-success-500" />
                <span>Once you start the exam, the timer will begin immediately</span>
              </div>
              <div className="flex items-center gap-2 text-secondary-700 dark:text-slate-400">
                <CheckCircleIcon className="h-5 w-5 text-success-500" />
                <span>You must complete the exam within the time limit</span>
              </div>
              <div className="flex items-center gap-2 text-secondary-700 dark:text-slate-400">
                <CheckCircleIcon className="h-5 w-5 text-success-500" />
                <span>Make sure you have a stable internet connection</span>
              </div>
              <div className="flex items-center gap-2 text-secondary-700 dark:text-slate-400">
                <ExclamationTriangleIcon className="h-5 w-5 text-warning-500" />
                <span>The exam will be auto-submitted when time expires</span>
              </div>
            </div>
          </div>

          {!isExamAvailable() && (
            <div className="bg-warning-50 border border-warning-200 p-4 rounded-lg mb-6">
              <div className="flex items-center gap-2 text-warning-800">
                <ExclamationTriangleIcon className="h-5 w-5" />
                <span>This exam is not available at the moment. Please check the exam schedule.</span>
              </div>
            </div>
          )}

          <div className="flex justify-center">
            <button
              onClick={handleStartExam}
              disabled={starting || !isExamAvailable()}
              className="btn btn-primary px-8 py-3 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {starting ? <LoadingSpinner size="sm" /> : 'Start Exam'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <h1 className="text-2xl font-bold text-secondary-900 dark:text-white">{exam.title}</h1>
        </div>
        
        <div className="flex items-center gap-4">
          <div className={`flex items-center gap-2 px-4 py-2 rounded-lg ${
            timeRemaining < 300 ? 'bg-error-100 text-error-800' : 'bg-primary-100 text-primary-800'
          }`}>
            <ClockIcon className="h-4 w-4" />
            <span className="font-mono font-medium">{formatTime(timeRemaining)}</span>
          </div>
          <div className="text-sm text-secondary-600 dark:text-slate-400">
            {cheatingAttempts > 0 && (
              <span className="text-error-600 dark:text-error-400 mr-4 font-medium">
                Warnings: {cheatingAttempts}
              </span>
            )}
            {getAnsweredCount()}/{exam.questions.length} answered
          </div>
        </div>
      </div>

      {/* Questions */}
      <div className="space-y-6">
        {!isFullscreen && (
          <div className="bg-error-50 border border-error-200 p-4 rounded-xl flex items-center justify-between mb-6 dark:bg-error-500/10 dark:border-error-500/20">
            <div className="flex items-center gap-3 text-error-800 dark:text-error-400">
              <ExclamationTriangleIcon className="h-5 w-5" />
              <span className="font-medium">Fullscreen mode is recommended to prevent distractions.</span>
            </div>
            <button 
              onClick={() => document.documentElement.requestFullscreen()}
              className="btn btn-error btn-sm"
            >
              <ArrowsPointingOutIcon className="h-4 w-4 mr-1" />
              Enter Fullscreen
            </button>
          </div>
        )}

        {randomizedQuestions.map((question: any, index) => (
          <div key={index} className="card animate-in" style={{ animationDelay: `${index * 0.1}s` }}>
            <div className="flex items-start gap-4">
              <span className="flex items-center justify-center w-8 h-8 bg-primary-100 text-primary-800 rounded-full font-medium text-sm flex-shrink-0 dark:bg-primary-500/20 dark:text-primary-400">
                {index + 1}
              </span>
              <div className="flex-1">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-medium text-secondary-900 dark:text-white">
                    {question.questionText}
                  </h3>
                  <span className="text-sm font-medium text-secondary-500">{question.marks} marks</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {question.shuffledOptions.map((opt: any, optIndex: number) => (
                    <label
                      key={optIndex}
                      className={`flex items-center gap-3 p-4 rounded-xl border-2 cursor-pointer transition-all duration-200 ${
                        answers[index]?.selectedOption === opt.originalIdx
                          ? 'border-primary-500 bg-primary-50 dark:bg-primary-500/10'
                          : 'border-slate-100 hover:border-slate-200 dark:border-slate-700/50 dark:hover:border-slate-600'
                      }`}
                    >
                      <input
                        type="radio"
                        name={`question-${question.questionNumber}`}
                        checked={answers[index]?.selectedOption === opt.originalIdx}
                        onChange={() => handleAnswerSelect(question.questionNumber, opt.originalIdx)}
                        className="w-4 h-4 text-primary-600 focus:ring-primary-500 border-slate-300"
                      />
                      <span className="flex items-center justify-center w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-700 text-xs font-bold text-slate-500 dark:text-slate-400 group-hover:bg-primary-100 group-hover:text-primary-600 transition-colors">
                        {String.fromCharCode(65 + optIndex)}
                      </span>
                      <span className="text-secondary-900 dark:text-slate-300 flex-1">
                        {opt.text}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Submit Button */}
      <div className="flex justify-end">
        <button
          onClick={handleSubmitExam}
          disabled={submitting || getAnsweredCount() === 0}
          className="btn btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {submitting ? <LoadingSpinner size="sm" /> : 'Submit Exam'}
        </button>
      </div>
    </div>
  );
};

export default TakeExam;
