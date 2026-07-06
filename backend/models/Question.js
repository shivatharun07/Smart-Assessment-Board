const mongoose = require('mongoose');

/**
 * Question Schema
 * Defines the structure for question documents in MongoDB
 * Supports multiple question types: MCQ, True/False, Short Answer
 */
const questionSchema = new mongoose.Schema({
  questionText: {
    type: String,
    required: [true, 'Question text is required'],
    trim: true,
    maxlength: [1000, 'Question text cannot exceed 1000 characters']
  },
  questionType: {
    type: String,
    enum: ['mcq', 'true_false', 'short_answer'],
    required: [true, 'Question type is required']
  },
  options: [{
    type: String,
    trim: true,
    required: function() {
      return this.questionType === 'mcq';
    }
  }],
  correctAnswer: {
    type: mongoose.Schema.Types.Mixed,
    required: [true, 'Correct answer is required'],
    validate: {
      validator: function(value) {
        if (this.questionType === 'mcq') {
          return typeof value === 'number' && value >= 0 && value < this.options.length;
        } else if (this.questionType === 'true_false') {
          return typeof value === 'boolean';
        } else if (this.questionType === 'short_answer') {
          return typeof value === 'string';
        }
        return false;
      },
      message: 'Invalid correct answer format for the question type'
    }
  },
  explanation: {
    type: String,
    trim: true,
    maxlength: [500, 'Explanation cannot exceed 500 characters']
  },
  marks: {
    type: Number,
    required: [true, 'Marks is required'],
    min: [0.5, 'Marks must be at least 0.5'],
    max: [100, 'Marks cannot exceed 100']
  },
  difficulty: {
    type: String,
    enum: ['easy', 'medium', 'hard'],
    default: 'medium'
  },
  category: {
    type: String,
    trim: true
  },
  tags: [{
    type: String,
    trim: true
  }],
  imageUrl: {
    type: String,
    trim: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  isActive: {
    type: Boolean,
    default: true
  },
  usageCount: {
    type: Number,
    default: 0
  },
  correctCount: {
    type: Number,
    default: 0
  },
  incorrectCount: {
    type: Number,
    default: 0
  },
  analytics: {
    averageTimeSpent: {
      type: Number,
      default: 0 // in seconds
    },
    successRate: {
      type: Number,
      default: 0
    }
  }
}, {
  timestamps: true
});

// Virtual for question statistics
questionSchema.virtual('stats').get(function() {
  const totalAttempts = this.correctCount + this.incorrectCount;
  const successRate = totalAttempts > 0 ? (this.correctCount / totalAttempts) * 100 : 0;
  
  return {
    totalAttempts,
    successRate: Math.round(successRate * 100) / 100,
    usageCount: this.usageCount
  };
});

// Method to validate answer
questionSchema.methods.validateAnswer = function(userAnswer) {
  let isCorrect = false;
  
  switch (this.questionType) {
    case 'mcq':
      isCorrect = parseInt(userAnswer) === this.correctAnswer;
      break;
    case 'true_false':
      isCorrect = Boolean(userAnswer) === this.correctAnswer;
      break;
    case 'short_answer':
      // Case-insensitive comparison for short answers
      isCorrect = userAnswer.toLowerCase().trim() === this.correctAnswer.toLowerCase().trim();
      break;
  }
  
  // Update analytics
  this.usageCount += 1;
  if (isCorrect) {
    this.correctCount += 1;
  } else {
    this.incorrectCount += 1;
  }
  
  // Update success rate
  const totalAttempts = this.correctCount + this.incorrectCount;
  this.analytics.successRate = totalAttempts > 0 ? (this.correctCount / totalAttempts) * 100 : 0;
  
  return this.save().then(() => ({
    isCorrect,
    marks: isCorrect ? this.marks : 0,
    explanation: this.explanation
  }));
};

// Method to get formatted question for exam
questionSchema.methods.getForExam = function() {
  const questionData = {
    _id: this._id,
    questionText: this.questionText,
    questionType: this.questionType,
    marks: this.marks,
    difficulty: this.difficulty
  };
  
  if (this.questionType === 'mcq') {
    // Create a copy of options and shuffle them if needed
    const options = [...this.options];
    questionData.options = options;
    // Don't include correctAnswer in exam view
  } else if (this.questionType === 'true_false') {
    questionData.options = ['True', 'False'];
  }
  
  if (this.imageUrl) {
    questionData.imageUrl = this.imageUrl;
  }
  
  return questionData;
};

// Method to get question with correct answer (for admin/results)
questionSchema.methods.getWithAnswer = function() {
  const questionData = this.getForExam();
  questionData.correctAnswer = this.correctAnswer;
  questionData.explanation = this.explanation;
  return questionData;
};

// Static method to find questions by type
questionSchema.statics.findByType = function(questionType) {
  return this.find({ questionType, isActive: true }).populate('createdBy', 'firstName lastName');
};

// Static method to find questions by difficulty
questionSchema.statics.findByDifficulty = function(difficulty) {
  return this.find({ difficulty, isActive: true }).populate('createdBy', 'firstName lastName');
};

// Static method to search questions
questionSchema.statics.searchQuestions = function(searchTerm, filters = {}) {
  const query = {
    isActive: true,
    ...filters
  };
  
  if (searchTerm) {
    query.$or = [
      { questionText: { $regex: searchTerm, $options: 'i' } },
      { category: { $regex: searchTerm, $options: 'i' } },
      { tags: { $in: [new RegExp(searchTerm, 'i')] } }
    ];
  }
  
  return this.find(query).populate('createdBy', 'firstName lastName');
};

// Pre-save middleware to validate MCQ questions have at least 2 options
questionSchema.pre('save', function(next) {
  if (this.questionType === 'mcq' && (!this.options || this.options.length < 2)) {
    const error = new Error('MCQ questions must have at least 2 options');
    return next(error);
  }
  
  if (this.questionType === 'mcq' && this.options.length > 6) {
    const error = new Error('MCQ questions cannot have more than 6 options');
    return next(error);
  }
  
  next();
});

module.exports = mongoose.model('Question', questionSchema);
