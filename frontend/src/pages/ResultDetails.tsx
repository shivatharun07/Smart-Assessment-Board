import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { apiService } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import { Result } from '../types/index';
import { 
  CheckCircleIcon, 
  XCircleIcon, 
  ArrowLeftIcon,
  ArrowDownTrayIcon
} from '@heroicons/react/24/outline';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

const ResultDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { theme } = useTheme();
  const navigate = useNavigate();
  const [result, setResult] = useState<Result | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchResult = async () => {
      try {
        const response = await apiService.getResult(id!);
        if (response.success) {
          setResult(response.data.result);
        }
      } catch (error) {
        console.error('Error fetching result:', error);
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchResult();
    }
  }, [id]);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!result) {
    return (
      <div className="text-center py-12">
        <h2 className="text-lg font-medium text-secondary-900 dark:text-white mb-2">Result not found</h2>
        <p className="text-secondary-500 dark:text-slate-400">The requested result could not be found.</p>
      </div>
    );
  }

  const getExamTitle = () => {
    if (typeof result.exam === 'string') {
      return 'Exam';
    }
    return result.exam.title || 'Exam';
  };

  const getExamSubject = () => {
    if (typeof result.exam === 'string') {
      return 'Subject';
    }
    return result.exam.subject || 'Subject';
  };

  const getExamDetails = () => {
    if (typeof result.exam === 'string') {
      return { totalMarks: result.totalMarks, duration: 60 };
    }
    return { 
      totalMarks: result.exam.totalMarks || result.totalMarks, 
      duration: result.exam.duration || 60 
    };
  };

  const examDetails = getExamDetails();

  const getGradeColor = (grade: string) => {
    switch (grade) {
      case 'A+':
      case 'A': return 'text-green-600 bg-green-100';
      case 'B+':
      case 'B': return 'text-blue-600 bg-blue-100';
      case 'C+':
      case 'C': return 'text-yellow-600 bg-yellow-100';
      case 'D': return 'text-orange-600 bg-orange-100';
      default: return 'text-red-600 bg-red-100';
    }
  };

  const getStatusColor = (status: string) => {
    return status === 'submitted' || status === 'completed' ? 'text-green-600' : 'text-yellow-600';
  };

  const downloadPDF = async () => {
    const element = document.getElementById('marksheet-content');
    if (!element) return;

    const canvas = await html2canvas(element, {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: theme === 'dark' ? '#0f172a' : '#ffffff'
    });
    
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF('p', 'mm', 'a4');
    const imgProps = pdf.getImageProperties(imgData);
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
    
    pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
    pdf.save(`Marksheet-${getExamTitle()}-${user?.firstName}.pdf`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <button
              onClick={() => navigate(-1)}
              className="flex items-center text-secondary-600 hover:text-secondary-900 mb-2 dark:text-slate-400 dark:hover:text-slate-100"
            >
              <ArrowLeftIcon className="h-4 w-4 mr-2" />
              Back
            </button>
            <h1 className="text-2xl font-bold text-secondary-900 dark:text-white">Exam Results</h1>
            <p className="text-secondary-600 dark:text-slate-400">{getExamTitle()}</p>
          </div>
          <button 
            onClick={downloadPDF}
            className="btn btn-primary shadow-xl shadow-primary-500/20"
          >
            <ArrowDownTrayIcon className="h-4 w-4 mr-2" />
            Download Marksheet
          </button>
        </div>

      <div id="marksheet-content" className="space-y-6">

      {/* Result Summary */}
      <div className="card">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="text-center">
            <div className={`inline-flex items-center justify-center w-16 h-16 rounded-full ${getGradeColor(result.grade)}`}>
              <span className="text-2xl font-bold">{result.grade}</span>
            </div>
            <p className="mt-2 text-sm font-medium text-secondary-900 dark:text-slate-300">Grade</p>
          </div>
          
          <div className="text-center">
            <div className="text-3xl font-bold text-secondary-900 dark:text-white">{result.percentage}%</div>
            <p className="mt-2 text-sm font-medium text-secondary-900 dark:text-slate-300">Percentage</p>
          </div>
          
          <div className="text-center">
            <div className="text-3xl font-bold text-secondary-900 dark:text-white">{result.obtainedMarks}/{examDetails.totalMarks}</div>
            <p className="mt-2 text-sm font-medium text-secondary-900 dark:text-slate-300">Score</p>
          </div>
          
          <div className="text-center">
            <div className="text-3xl font-bold text-secondary-900 dark:text-white">{Math.floor(result.timeTaken / 60)}m {result.timeTaken % 60}s</div>
            <p className="mt-2 text-sm font-medium text-secondary-900 dark:text-slate-300">Time Taken</p>
          </div>
        </div>
      </div>

      {/* Exam Details */}
      <div className="card">
        <h2 className="text-lg font-medium text-secondary-900 dark:text-white mb-4">Exam Information</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <p className="text-sm text-secondary-500 dark:text-slate-400">Subject</p>
            <p className="font-medium dark:text-slate-200">{getExamSubject()}</p>
          </div>
          <div>
            <p className="text-sm text-secondary-500 dark:text-slate-400">Duration</p>
            <p className="font-medium dark:text-slate-200">{examDetails.duration} minutes</p>
          </div>
          <div>
            <p className="text-sm text-secondary-500 dark:text-slate-400">Status</p>
            <p className={`font-medium ${getStatusColor(result.status)}`}>
              {result.status.charAt(0).toUpperCase() + result.status.slice(1)}
            </p>
          </div>
          <div>
            <p className="text-sm text-secondary-500 dark:text-slate-400">Completed On</p>
            <p className="font-medium dark:text-slate-200">{result.endTime ? new Date(result.endTime).toLocaleDateString() : 'N/A'}</p>
          </div>
        </div>
      </div>

      {/* Detailed Answer Review */}
      <div className="card">
        <h2 className="text-xl font-bold text-secondary-900 dark:text-white mb-6 flex items-center">
          <span className="w-8 h-8 rounded-lg bg-primary-100 dark:bg-primary-500/20 text-primary-600 dark:text-primary-400 flex items-center justify-center mr-3">
            <CheckCircleIcon className="h-5 w-5" />
          </span>
          Detailed Answer Review
        </h2>
        <div className="space-y-8">
          {result.answers.map((answer, index) => {
            const examObj = (result.exam && typeof result.exam !== 'string') ? result.exam as any : null;
            const questionIdStr = (answer.question && typeof answer.question === 'object' ? (answer.question as any)._id : answer.question)?.toString();
            const examQuestions = (examObj?.questions || []) as any[];
            
            const questionData = (typeof answer.question === 'object' ? answer.question : null) || 
              examQuestions.find(q => q._id?.toString() === questionIdStr || q.questionNumber?.toString() === questionIdStr) ||
              (!isNaN(Number(questionIdStr)) && Number(questionIdStr) > 0 && Number(questionIdStr) <= examQuestions.length 
                ? examQuestions[Number(questionIdStr) - 1] 
                : null);

            return (
              <div key={index} className="relative pl-10 pb-8 last:pb-0 border-l-2 border-secondary-100 dark:border-slate-800">
                {/* Status Indicator Dot */}
                <div className={`absolute left-[-9px] top-0 w-4 h-4 rounded-full border-2 border-white dark:border-slate-800 ${
                  answer.isCorrect ? 'bg-green-500' : 'bg-red-500'
                }`} />
                
                <div className="space-y-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider text-secondary-500 dark:text-slate-500">
                        Question {index + 1} • {questionData?.marks || 0} Marks
                      </span>
                      <h3 className="text-lg font-medium text-secondary-900 dark:text-white mt-1">
                        {questionData?.questionText || 'Question text not available'}
                      </h3>
                    </div>
                    {answer.isCorrect ? (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-500/10 dark:text-green-400">
                        Correct
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800 dark:bg-red-500/10 dark:text-red-400">
                        Incorrect
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Student Selection */}
                    <div className={`p-4 rounded-xl border ${
                      answer.isCorrect 
                        ? 'bg-green-50/50 dark:bg-green-500/5 border-green-100 dark:border-green-500/20' 
                        : 'bg-red-50/50 dark:bg-red-500/5 border-red-100 dark:border-red-500/20'
                    }`}>
                      <p className="text-xs font-semibold text-secondary-500 dark:text-slate-500 uppercase mb-2">Your Answer</p>
                      <div className="flex items-center">
                        <span className={`w-8 h-8 rounded-lg flex items-center justify-center mr-3 text-sm font-bold ${
                          answer.isCorrect ? 'bg-green-500 text-white' : 'bg-red-500 text-white'
                        }`}>
                          {questionData?.questionType === 'mcq' 
                            ? (typeof answer.selectedAnswer === 'number' ? String.fromCharCode(65 + answer.selectedAnswer) : '?')
                            : (answer.isCorrect ? '✓' : '✗')}
                        </span>
                        <span className="text-secondary-900 dark:text-white font-medium">
                          {questionData?.questionType === 'mcq' && questionData?.options && typeof answer.selectedAnswer === 'number'
                            ? questionData.options[answer.selectedAnswer]
                            : (typeof answer.selectedAnswer === 'boolean' ? (answer.selectedAnswer ? 'True' : 'False') : (answer.selectedAnswer !== null && answer.selectedAnswer !== undefined && answer.selectedAnswer !== '' ? answer.selectedAnswer : 'Not answered'))}
                        </span>
                      </div>
                    </div>

                    {/* Correct Answer (Only show if incorrect) */}
                    {!answer.isCorrect && questionData && (
                      <div className="p-4 rounded-xl border bg-primary-50/50 dark:bg-primary-500/5 border-primary-100 dark:border-primary-500/20">
                        <p className="text-xs font-semibold text-primary-600 dark:text-primary-400 uppercase mb-2">Correct Answer</p>
                        <div className="flex items-center">
                          <span className="w-8 h-8 rounded-lg bg-primary-500 text-white flex items-center justify-center mr-3 text-sm font-bold">
                            {questionData.questionType === 'mcq' 
                              ? (typeof questionData.correctAnswer === 'number' ? String.fromCharCode(65 + questionData.correctAnswer) : '?')
                              : '✓'}
                          </span>
                          <span className="text-secondary-900 dark:text-white font-medium">
                            {questionData.questionType === 'mcq' && questionData.options && typeof questionData.correctAnswer === 'number'
                              ? questionData.options[questionData.correctAnswer]
                              : (typeof questionData.correctAnswer === 'boolean' ? (questionData.correctAnswer ? 'True' : 'False') : questionData.correctAnswer)}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Explanation */}
                  {questionData?.explanation && (
                    <div className="mt-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800">
                      <p className="text-xs font-semibold text-secondary-500 dark:text-slate-500 uppercase mb-2">Explanation</p>
                      <p className="text-secondary-700 dark:text-slate-300 text-sm italic">
                        "{questionData.explanation}"
                      </p>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      </div>
    </div>
  );
};

export default ResultDetails;
