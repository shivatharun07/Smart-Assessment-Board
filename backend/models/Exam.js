const mongoose = require('mongoose');

/**
 * Exam Schema
 * Defines the structure for exam documents in MongoDB
 * Created by admin, taken by students
 */
const examSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Exam title is required'],
    trim: true,
    maxlength: [100, 'Title cannot exceed 100 characters']
  },
  description: {
    type: String,
    trim: true,
    maxlength: [500, 'Description cannot exceed 500 characters']
  },
  subject: {
    type: String,
    required: [true, 'Subject is required'],
    trim: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  department: {
    type: String,
    required: [true, 'Department is required'],
    trim: true
  },
  semester: {
    type: Number,
    required: [true, 'Semester is required'],
    min: [1, 'Semester must be at least 1'],
    max: [10, 'Semester cannot exceed 10']
  },
  questions: [{
    questionText: {
      type: String,
      required: true
    },
    options: [{
      type: String,
      required: true
    }],
    correctAnswer: {
      type: Number,
      required: true,
      min: 0,
      max: 3 // Assuming 4 options (0-3)
    },
    marks: {
      type: Number,
      required: true,
      min: 1
    },
    questionNumber: {
      type: Number,
      required: true
    }
  }],
  duration: {
    type: Number,
    required: [true, 'Duration is required'],
    min: [5, 'Duration must be at least 5 minutes']
  },
  totalMarks: {
    type: Number,
    required: [true, 'Total marks is required'],
    min: [1, 'Total marks must be at least 1']
  },
  passingMarks: {
    type: Number,
    required: [true, 'Passing marks is required'],
    min: [0, 'Passing marks cannot be negative']
  },
  startTime: {
    type: Date,
    required: [true, 'Start time is required']
  },
  endTime: {
    type: Date,
    required: [true, 'End time is required']
  },
  status: {
    type: String,
    enum: ['draft', 'published', 'active', 'completed', 'cancelled'],
    default: 'draft'
  },
  instructions: {
    type: String,
    default: 'Please read all questions carefully before answering. You cannot go back to previous questions once submitted.'
  },
  allowedAttempts: {
    type: Number,
    default: 1,
    min: [1, 'Allowed attempts must be at least 1']
  },
  randomizeQuestions: {
    type: Boolean,
    default: true
  },
  randomizeOptions: {
    type: Boolean,
    default: true
  },
  showResultsImmediately: {
    type: Boolean,
    default: true
  },
  preventTabSwitch: {
    type: Boolean,
    default: true
  },
  autoSubmit: {
    type: Boolean,
    default: true
  },
  participants: [{
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    enrolledAt: {
      type: Date,
      default: Date.now
    },
    status: {
      type: String,
      enum: ['enrolled', 'in_progress', 'completed', 'abandoned'],
      default: 'enrolled'
    },
    startTime: Date,
    endTime: Date,
    score: Number,
    percentage: Number,
    timeTaken: Number,
    ipAddress: String,
    userAgent: String,
    tabSwitchCount: {
      type: Number,
      default: 0
    }
  }],
  settings: {
    allowReview: {
      type: Boolean,
      default: false
    },
    showCorrectAnswers: {
      type: Boolean,
      default: false
    },
    allowPause: {
      type: Boolean,
      default: false
    },
    webcamMonitoring: {
      type: Boolean,
      default: false
    }
  },
  analytics: {
    totalParticipants: {
      type: Number,
      default: 0
    },
    completedParticipants: {
      type: Number,
      default: 0
    },
    averageScore: {
      type: Number,
      default: 0
    },
    highestScore: {
      type: Number,
      default: 0
    },
    lowestScore: {
      type: Number,
      default: 0
    },
    passRate: {
      type: Number,
      default: 0
    }
  }
}, {
  timestamps: true
});

// Virtual for checking if exam is currently active
examSchema.virtual('isActive').get(function() {
  const now = new Date();
  return this.status === 'published' && 
         this.startTime <= now && 
         this.endTime >= now;
});

// Virtual for checking if exam can be started
examSchema.virtual('canStart').get(function() {
  const now = new Date();
  return this.status === 'published' && 
         this.startTime <= now && 
         this.endTime >= now;
});

// Virtual for time remaining
examSchema.virtual('timeRemaining').get(function() {
  const now = new Date();
  if (this.endTime <= now) return 0;
  return Math.floor((this.endTime - now) / 1000); // in seconds
});

// Virtual for exam duration in human readable format
examSchema.virtual('durationFormatted').get(function() {
  const hours = Math.floor(this.duration / 60);
  const minutes = this.duration % 60;
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m`;
});

// Pre-save middleware to validate endTime is after startTime
// Temporarily disabled to debug the next function issue
// examSchema.pre('save', function(next) {
//   console.log('🔍 Pre-save hook triggered');
//   console.log('🔍 startTime:', this.startTime, 'type:', typeof this.startTime);
//   console.log('🔍 endTime:', this.endTime, 'type:', typeof this.endTime);
//   
//   try {
//     const startTime = new Date(this.startTime);
//     const endTime = new Date(this.endTime);
//     
//     console.log('🔍 Converted startTime:', startTime);
//     console.log('🔍 Converted endTime:', endTime);
//     console.log('🔍 endTime <= startTime:', endTime <= startTime);
//     
//     if (endTime <= startTime) {
//       const error = new Error('End time must be after start time');
//       console.log('❌ End time validation failed');
//       return next(error);
//     }
//     console.log('✅ End time validation passed');
//     return next();
//   } catch (error) {
//     console.log('❌ Error in pre-save hook:', error);
//     return next(error);
//   }
// });

// Method to enroll a student
examSchema.methods.enrollStudent = function(studentId) {
  // Check if student is already enrolled
  const isEnrolled = this.participants.some(
    participant => participant.student.toString() === studentId.toString()
  );
  
  if (!isEnrolled) {
    this.participants.push({
      student: studentId,
      enrolledAt: new Date()
    });
    this.analytics.totalParticipants += 1;
  }
  
  return this.save();
};

// Method to start exam for a student
examSchema.methods.startExam = function(studentId, ipAddress, userAgent) {
  const participant = this.participants.find(
    p => p.student.toString() === studentId.toString()
  );
  
  if (participant && participant.status === 'enrolled') {
    participant.status = 'in_progress';
    participant.startTime = new Date();
    participant.ipAddress = ipAddress;
    participant.userAgent = userAgent;
  }
  
  return this.save();
};

// Method to submit exam for a student
examSchema.methods.submitExam = function(studentId, score, timeTaken) {
  const participant = this.participants.find(
    p => p.student.toString() === studentId.toString()
  );
  
  if (participant && participant.status === 'in_progress') {
    participant.status = 'completed';
    participant.endTime = new Date();
    participant.score = score;
    participant.percentage = Math.round((score / this.totalMarks) * 100);
    participant.timeTaken = timeTaken;
    
    // Update analytics
    this.analytics.completedParticipants += 1;
    this.updateAnalytics();
  }
  
  return this.save();
};

// Method to update exam analytics
examSchema.methods.updateAnalytics = function() {
  const completedParticipants = this.participants.filter(
    p => p.status === 'completed'
  );
  
  if (completedParticipants.length > 0) {
    const scores = completedParticipants.map(p => p.percentage);
    this.analytics.averageScore = scores.reduce((a, b) => a + b, 0) / scores.length;
    this.analytics.highestScore = Math.max(...scores);
    this.analytics.lowestScore = Math.min(...scores);
    this.analytics.passRate = (completedParticipants.filter(p => p.percentage >= (this.passingMarks / this.totalMarks) * 100).length / completedParticipants.length) * 100;
  }
  
  return this.save();
};

// Static method to find active exams
examSchema.statics.findActive = function() {
  const now = new Date();
  return this.find({
    status: 'published',
    startTime: { $lte: now },
    endTime: { $gte: now }
  }).populate('createdBy', 'firstName lastName email');
};

// Static method to find upcoming exams
examSchema.statics.findUpcoming = function() {
  const now = new Date();
  return this.find({
    status: 'published',
    startTime: { $gt: now }
  }).populate('createdBy', 'firstName lastName email');
};

module.exports = mongoose.model('Exam', examSchema);
