const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

/**
 * User Schema
 * Defines the structure for user documents in MongoDB
 * Supports two roles: admin and student
 */
const userSchema = new mongoose.Schema({
  firstName: {
    type: String,
    required: [true, 'First name is required'],
    trim: true,
    maxlength: [50, 'First name cannot exceed 50 characters']
  },
  lastName: {
    type: String,
    required: [true, 'Last name is required'],
    trim: true,
    maxlength: [50, 'Last name cannot exceed 50 characters']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [6, 'Password must be at least 6 characters long']
  },
  role: {
    type: String,
    enum: ['admin', 'student'],
    default: 'student'
  },
  studentId: {
    type: String,
    sparse: true,
    unique: true,
    required: function() {
      return this.role === 'student';
    }
  },
  department: {
    type: String,
    required: function() {
      return this.role === 'student';
    },
    trim: true
  },
  semester: {
    type: Number,
    min: 1,
    max: 10,
    required: function() {
      return this.role === 'student';
    }
  },
  profilePicture: {
    type: String,
    default: ''
  },
  isActive: {
    type: Boolean,
    default: true
  },
  lastLogin: {
    type: Date,
    default: null
  },
  examHistory: [{
    examId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Exam'
    },
    score: Number,
    totalMarks: Number,
    percentage: Number,
    submittedAt: Date,
    timeTaken: Number // in minutes
  }]
}, {
  timestamps: true
});

// Pre-save middleware to hash password
userSchema.pre('save', async function() {
  // Only hash the password if it has been modified (or is new)
  if (!this.isModified('password')) return;
  
  // Generate salt and hash password
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
});

// Method to compare password for login
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Method to get user's full name
userSchema.methods.getFullName = function() {
  return `${this.firstName} ${this.lastName}`;
};

// Method to update last login
userSchema.methods.updateLastLogin = async function() {
  this.lastLogin = new Date();
  return this.save();
};

// Static method to find user by email with role
userSchema.statics.findByEmailAndRole = function(email, role) {
  return this.findOne({ email, role, isActive: true });
};

// Virtual for user's exam statistics
userSchema.virtual('examStats').get(function() {
  const history = this.examHistory || [];
  if (history.length === 0) {
    return {
      totalExams: 0,
      averageScore: 0,
      bestScore: 0,
      recentExams: []
    };
  }
  
  const totalExams = history.length;
  const averageScore = history.reduce((acc, exam) => acc + exam.percentage, 0) / totalExams;
  const bestScore = Math.max(...history.map(exam => exam.percentage));
  const recentExams = history.slice(-5).reverse(); // Last 5 exams
  
  return {
    totalExams,
    averageScore: Math.round(averageScore * 100) / 100,
    bestScore,
    recentExams
  };
});

// Hide sensitive fields when converting to JSON
userSchema.methods.toJSON = function() {
  const userObject = this.toObject();
  delete userObject.password;
  return userObject;
};

module.exports = mongoose.model('User', userSchema);
