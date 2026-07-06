const mongoose = require('mongoose');

/**
 * Result Schema
 * Defines the structure for result documents in MongoDB
 * Stores detailed exam results for each student
 */
const resultSchema = new mongoose.Schema({
  exam: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Exam',
    required: true
  },
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  answers: [{
    question: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Question',
      required: true
    },
    selectedAnswer: {
      type: mongoose.Schema.Types.Mixed,
      required: true
    },
    isCorrect: {
      type: Boolean,
      required: true
    },
    marksObtained: {
      type: Number,
      required: true
    },
    timeSpent: {
      type: Number,
      default: 0 // in seconds
    },
    attemptedAt: {
      type: Date,
      default: Date.now
    }
  }],
  totalMarks: {
    type: Number,
    required: true
  },
  obtainedMarks: {
    type: Number,
    required: true
  },
  percentage: {
    type: Number,
    required: true
  },
  grade: {
    type: String,
    enum: ['A+', 'A', 'B+', 'B', 'C+', 'C', 'D', 'F'],
    required: true
  },
  status: {
    type: String,
    enum: ['in_progress', 'completed', 'submitted', 'evaluated'],
    default: 'in_progress'
  },
  startTime: {
    type: Date,
    required: true
  },
  endTime: {
    type: Date
  },
  timeTaken: {
    type: Number, // in minutes
    required: true
  },
  tabSwitchCount: {
    type: Number,
    default: 0
  },
  ipAddress: {
    type: String
  },
  userAgent: {
    type: String
  },
  cheatingFlags: [{
    type: {
      type: String,
      enum: ['tab_switch', 'window_blur', 'copy_paste', 'right_click', 'keyboard_shortcut', 'time_anomaly']
    },
    timestamp: Date,
    details: String
  }],
  reviewData: {
    questionsReviewed: {
      type: Number,
      default: 0
    },
    answersChanged: {
      type: Number,
      default: 0
    },
    timePerQuestion: [{
      questionId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Question'
      },
      timeSpent: Number // in seconds
    }]
  },
  analytics: {
    correctAnswers: {
      type: Number,
      default: 0
    },
    incorrectAnswers: {
      type: Number,
      default: 0
    },
    unattempted: {
      type: Number,
      default: 0
    },
    accuracy: {
      type: Number,
      default: 0
    },
    averageTimePerQuestion: {
      type: Number,
      default: 0
    }
  }
}, {
  timestamps: true
});

// Virtual for pass/fail status
resultSchema.virtual('passed').get(function() {
  return this.status === 'evaluated' && this.percentage >= 40; // Assuming 40% is passing
});

// Virtual for rank (will be calculated dynamically)
resultSchema.virtual('rank').get(function() {
  // This would be calculated when fetching results
  return null;
});

// Method to calculate grade based on percentage
resultSchema.methods.calculateGrade = function() {
  const percentage = this.percentage;
  
  if (percentage >= 90) return 'A+';
  if (percentage >= 80) return 'A';
  if (percentage >= 70) return 'B+';
  if (percentage >= 60) return 'B';
  if (percentage >= 50) return 'C+';
  if (percentage >= 40) return 'C';
  if (percentage >= 30) return 'D';
  return 'F';
};

// Method to add answer
resultSchema.methods.addAnswer = function(questionId, selectedAnswer, isCorrect, marksObtained, timeSpent = 0) {
  // Check if answer already exists
  const existingAnswerIndex = this.answers.findIndex(
    answer => answer.question.toString() === questionId.toString()
  );
  
  const answerData = {
    question: questionId,
    selectedAnswer,
    isCorrect,
    marksObtained,
    timeSpent,
    attemptedAt: new Date()
  };
  
  if (existingAnswerIndex !== -1) {
    // Update existing answer
    this.answers[existingAnswerIndex] = answerData;
  } else {
    // Add new answer
    this.answers.push(answerData);
  }
  
  this.calculateAnalytics();
  return this.save();
};

// Method to calculate analytics
resultSchema.methods.calculateAnalytics = function() {
  const totalQuestions = this.answers.length;
  const correctAnswers = this.answers.filter(answer => answer.isCorrect).length;
  const incorrectAnswers = this.answers.filter(answer => !answer.isCorrect).length;
  const unattempted = 0; // This would be calculated based on total questions in exam
  
  const accuracy = totalQuestions > 0 ? (correctAnswers / totalQuestions) * 100 : 0;
  const totalTimeSpent = this.answers.reduce((sum, answer) => sum + answer.timeSpent, 0);
  const averageTimePerQuestion = totalQuestions > 0 ? totalTimeSpent / totalQuestions : 0;
  
  this.analytics = {
    correctAnswers,
    incorrectAnswers,
    unattempted,
    accuracy: Math.round(accuracy * 100) / 100,
    averageTimePerQuestion: Math.round(averageTimePerQuestion * 100) / 100
  };
  
  return this;
};

// Method to finalize result
resultSchema.methods.finalize = function() {
  this.endTime = new Date();
  this.status = 'submitted';
  
  // Calculate time taken in minutes
  if (this.startTime && this.endTime) {
    this.timeTaken = Math.round((this.endTime - this.startTime) / (1000 * 60));
  }
  
  // Calculate percentage
  if (this.totalMarks > 0) {
    this.percentage = Math.round((this.obtainedMarks / this.totalMarks) * 100);
  }
  
  // Calculate grade
  this.grade = this.calculateGrade();
  
  // Update analytics
  this.calculateAnalytics();
  
  this.status = 'evaluated';
  return this.save();
};

// Method to add cheating flag
resultSchema.methods.addCheatingFlag = function(type, details = '') {
  this.cheatingFlags.push({
    type,
    timestamp: new Date(),
    details
  });
  
  if (type === 'tab_switch') {
    this.tabSwitchCount += 1;
  }
  
  return this.save();
};

// Static method to find results by exam
resultSchema.statics.findByExam = function(examId) {
  return this.find({ exam: examId })
    .populate('student', 'firstName lastName email studentId')
    .populate('answers.question', 'questionText questionType marks')
    .sort({ percentage: -1 });
};

// Static method to find results by student
resultSchema.statics.findByStudent = function(studentId) {
  return this.find({ student: studentId })
    .populate('exam', 'title subject startTime endTime')
    .populate('answers.question', 'questionText questionType marks')
    .sort({ createdAt: -1 });
};

// Static method to get exam statistics
resultSchema.statics.getExamStats = function(examId) {
  return this.aggregate([
    { $match: { exam: mongoose.Types.ObjectId(examId), status: 'evaluated' } },
    {
      $group: {
        _id: '$exam',
        totalParticipants: { $sum: 1 },
        averageScore: { $avg: '$percentage' },
        highestScore: { $max: '$percentage' },
        lowestScore: { $min: '$percentage' },
        passCount: {
          $sum: {
            $cond: [{ $gte: ['$percentage', 40] }, 1, 0]
          }
        }
      }
    },
    {
      $addFields: {
        passRate: {
          $multiply: [
            { $divide: ['$passCount', '$totalParticipants'] },
            100
          ]
        }
      }
    }
  ]);
};

// Pre-save middleware to calculate percentage and grade - DISABLED for testing
// resultSchema.pre('save', function(next) {
//   // Calculate obtained marks from answers
//   if (this.answers && this.answers.length > 0) {
//     this.obtainedMarks = this.answers.reduce((sum, answer) => sum + answer.marksObtained, 0);
//   }
//   
//   if (this.totalMarks > 0) {
//     this.percentage = Math.round((this.obtainedMarks / this.totalMarks) * 100);
//   }
//   
//   // Recalculate grade
//   this.grade = this.calculateGrade();
//   
//   next();
// });

module.exports = mongoose.model('Result', resultSchema);
