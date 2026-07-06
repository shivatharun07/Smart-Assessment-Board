import React, { useState, useEffect } from 'react';
import { apiService } from '../../services/api';
import { QuestionBank, Question } from '../../types';
import LoadingSpinner from '../../components/LoadingSpinner';
import { AcademicCapIcon, BookOpenIcon, ChevronRightIcon, ArrowLeftIcon } from '@heroicons/react/24/outline';

const StudentQuestionBank: React.FC = () => {
  const [questionBanks, setQuestionBanks] = useState<QuestionBank[]>([]);
  const [selectedBank, setSelectedBank] = useState<QuestionBank | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchQuestionBanks();
  }, []);

  const fetchQuestionBanks = async () => {
    try {
      setLoading(true);
      const response = await apiService.getQuestionBanks();
      setQuestionBanks(response.data);
    } catch (error) {
      console.error('Error fetching question banks:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleViewBank = async (id: string) => {
    try {
      setLoading(true);
      const response = await apiService.getQuestionBank(id);
      setSelectedBank(response.data);
    } catch (error) {
      console.error('Error fetching bank details:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading && !selectedBank && questionBanks.length === 0) return <LoadingSpinner />;

  if (selectedBank) {
    return (
      <div className="space-y-6">
        <button 
          onClick={() => setSelectedBank(null)}
          className="flex items-center text-primary-600 hover:text-primary-800 font-medium"
        >
          <ArrowLeftIcon className="h-4 w-4 mr-2" />
          Back to all banks
        </button>

        <div className="bg-white rounded-xl shadow-sm border border-secondary-200 p-6">
          <div className="flex justify-between items-start">
            <div>
              <h1 className="text-2xl font-bold text-secondary-900">{selectedBank.title}</h1>
              <p className="mt-1 text-secondary-600">{selectedBank.description}</p>
              <div className="mt-2 flex items-center space-x-4">
                <span className="inline-flex items-center text-sm font-medium text-secondary-500">
                  <AcademicCapIcon className="h-4 w-4 mr-1" />
                  {selectedBank.subject}
                </span>
                <span className="inline-flex items-center text-sm font-medium text-secondary-500">
                  <BookOpenIcon className="h-4 w-4 mr-1" />
                  {(selectedBank.questions as Question[]).length} Questions
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-secondary-900">Questions</h2>
          {(selectedBank.questions as Question[]).map((question, index) => (
            <div key={question._id} className="bg-white rounded-xl shadow-sm border border-secondary-200 p-6">
              <div className="flex justify-between">
                <span className="text-xs font-bold text-primary-600 uppercase tracking-wider">Question {index + 1}</span>
                <span className={`text-xs font-medium px-2 py-1 rounded-full ${
                  question.difficulty === 'easy' ? 'bg-success-50 text-success-700' :
                  question.difficulty === 'medium' ? 'bg-warning-50 text-warning-700' :
                  'bg-error-50 text-error-700'
                }`}>
                  {question.difficulty.toUpperCase()}
                </span>
              </div>
              <h3 className="mt-2 text-lg text-secondary-900 font-medium">{question.questionText}</h3>
              
              {question.questionType === 'mcq' && (
                <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
                  {question.options?.map((option, i) => (
                    <div key={i} className="p-3 border border-secondary-100 rounded-lg bg-secondary-50 text-secondary-700 text-sm">
                      <span className="font-bold mr-2">{String.fromCharCode(65 + i)}.</span>
                      {option}
                    </div>
                  ))}
                </div>
              )}

              {question.questionType === 'true_false' && (
                <div className="mt-4 flex space-x-4">
                  <div className="p-3 border border-secondary-100 rounded-lg bg-secondary-50 text-secondary-700 text-sm flex-1 text-center">True</div>
                  <div className="p-3 border border-secondary-100 rounded-lg bg-secondary-50 text-secondary-700 text-sm flex-1 text-center">False</div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-secondary-900">Question Bank</h1>
        <p className="text-secondary-600">Access study materials and practice questions</p>
      </div>

      {questionBanks.length === 0 ? (
        <div className="bg-white rounded-xl border border-secondary-200 p-12 text-center">
          <BookOpenIcon className="h-12 w-12 text-secondary-300 mx-auto" />
          <h3 className="mt-4 text-lg font-medium text-secondary-900">No question banks available</h3>
          <p className="mt-2 text-secondary-500">Check back later for study materials.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {questionBanks.map(bank => (
            <div 
              key={bank._id} 
              className="group bg-white rounded-xl shadow-sm border border-secondary-200 overflow-hidden hover:border-primary-500 transition-colors cursor-pointer"
              onClick={() => handleViewBank(bank._id)}
            >
              <div className="p-6">
                <div className="flex justify-between items-start">
                  <div className="p-2 bg-primary-50 rounded-lg text-primary-600">
                    <AcademicCapIcon className="h-6 w-6" />
                  </div>
                  <span className="bg-secondary-100 text-secondary-600 text-xs px-2 py-1 rounded-full font-medium">
                    {bank.subject}
                  </span>
                </div>
                <h3 className="mt-4 text-lg font-bold text-secondary-900 group-hover:text-primary-600 transition-colors">
                  {bank.title}
                </h3>
                <p className="mt-2 text-sm text-secondary-500 line-clamp-2">
                  {bank.description}
                </p>
                <div className="mt-6 flex items-center justify-between text-sm">
                  <span className="text-secondary-500 font-medium">
                    {bank.questions.length} Questions
                  </span>
                  <span className="text-primary-600 font-bold flex items-center">
                    View Details
                    <ChevronRightIcon className="h-4 w-4 ml-1" />
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default StudentQuestionBank;
