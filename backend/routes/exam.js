const express = require('express');
const mongoose = require('mongoose');
const { body, validationResult } = require('express-validator');
const Exam = require('../models/Exam');
const Question = require('../models/Question');
const Result = require('../models/Result');
const User = require('../models/User');
const { authenticate, authorize, studentOnly, adminOnly } = require('../middleware/auth');
const { examSecurity, logExamActivity } = require('../middleware/examSecurity');

const router = express.Router();

/**
 * @route   POST /api/exams
 * @desc    Create a new exam
 * @access  Private (Admin only)
 */
router.post('/', authenticate, adminOnly, [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Exam title is required')
    .isLength({ max: 100 })
    .withMessage('Title cannot exceed 100 characters'),
  
  body('subject')
    .trim()
    .notEmpty()
    .withMessage('Subject is required'),
  
  body('department')
    .trim()
    .notEmpty()
    .withMessage('Department is required'),
  
  body('semester')
    .isInt({ min: 1, max: 10 })
    .withMessage('Semester must be between 1 and 10'),
  
  body('duration')
    .isInt({ min: 5 })
    .withMessage('Duration must be at least 5 minutes'),
  
  body('totalMarks')
    .isFloat({ min: 1 })
    .withMessage('Total marks must be at least 1'),
  
  body('passingMarks')
    .isFloat({ min: 0 })
    .withMessage('Passing marks cannot be negative'),
  
  body('startTime')
    .isISO8601()
    .withMessage('Start time must be a valid date'),
  
  body('endTime')
    .isISO8601()
    .withMessage('End time must be a valid date')
], async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { questions, ...examData } = req.body;
    
    console.log('🔍 Received exam data:', examData);
    console.log('🔍 Received questions:', questions);
    console.log('🔍 Questions type:', typeof questions);
    
    // Handle questions - create them first or embed them
    let createdQuestions = [];
    
    if (questions && questions.length > 0) {
      // Parse questions if they come as a string
      let parsedQuestions = questions;
      if (typeof questions === 'string') {
        console.log('🔍 Parsing questions from string...');
        try {
          parsedQuestions = JSON.parse(questions);
          console.log('✅ Questions parsed successfully');
        } catch (e) {
          console.error('❌ Error parsing questions:', e);
        }
      }
      
      console.log('🔍 Processing', parsedQuestions.length, 'questions');
      
      // For now, embed the questions directly in the exam
      createdQuestions = parsedQuestions.map((q, index) => {
        console.log(`🔍 Processing question ${index + 1}:`, q.questionText);
        return {
          questionText: q.questionText,
          options: q.options,
          correctAnswer: q.correctAnswer,
          marks: q.marks,
          questionNumber: index + 1
        };
      });
      
      console.log('✅ Created', createdQuestions.length, 'question objects');
    }

    const exam = new Exam({
      ...examData,
      questions: createdQuestions, // Embed questions directly
      createdBy: req.user._id,
      startTime: new Date(examData.startTime),
      endTime: new Date(examData.endTime)
    });

    // Validate end time is after start time
    if (exam.endTime <= exam.startTime) {
      return res.status(400).json({
        success: false,
        message: 'End time must be after start time'
      });
    }

    await exam.save();

    // Populate creator details
    await exam.populate('createdBy', 'firstName lastName email');

    res.status(201).json({
      success: true,
      message: 'Exam created successfully',
      data: { exam }
    });

  } catch (error) {
    console.error('Create exam error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while creating exam',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * @route   GET /api/exams
 * @desc    Get all exams (filtered by user role)
 * @access  Private
 */
router.get('/', authenticate, async (req, res) => {
  try {
    const { status, subject, page = 1, limit = 10 } = req.query;
    const filter = {};

    // Apply filters
    if (status) {
      filter.status = status;
    }
    if (subject) {
      filter.subject = { $regex: subject, $options: 'i' };
    }

    let exams;
    
    if (req.user.role === 'admin') {
      // Admin can see all exams they created
      filter.createdBy = req.user._id;
      exams = await Exam.find(filter)
        .populate('createdBy', 'firstName lastName email')
        .populate('questions', 'questionText questionType marks')
        .sort({ createdAt: -1 })
        .limit(limit * 1)
        .skip((page - 1) * limit);
    } else {
      // Students can only see published exams
      filter.status = 'published';
      exams = await Exam.find(filter)
        .populate('createdBy', 'firstName lastName')
        .populate('questions', 'questionText questionType marks')
        .select('-participants -analytics')
        .sort({ startTime: 1 })
        .limit(limit * 1)
        .skip((page - 1) * limit);
    }

    const total = await Exam.countDocuments(filter);

    res.json({
      success: true,
      data: {
        exams,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(total / limit),
          totalExams: total
        }
      }
    });

  } catch (error) {
    console.error('Get exams error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching exams'
    });
  }
});

/**
 * @route   GET /api/exams/active
 * @desc    Get currently active exams
 * @access  Private (Student only)
 */
router.get('/active', authenticate, studentOnly, async (req, res) => {
  try {
    console.log('🔍 ActiveExams: Fetching active exams for student:', req.user._id);

    const now = new Date();
    // Get published exams that are currently running
    const allPublishedExams = await Exam.find({
      status: 'published',
      startTime: { $lte: now },
      endTime: { $gte: now }
    })
      .populate('createdBy', 'firstName lastName')
      .select('-participants -analytics');

    console.log('🔍 ActiveExams: Found', allPublishedExams.length, 'active published exams');
    console.log('🔍 ActiveExams: Active exam IDs:', allPublishedExams.map(e => e._id.toString()));

    // Get student's completed exam results
    const Result = require('../models/Result');
    const completedResults = await Result.find({ 
      student: req.user._id, 
      status: { $in: ['submitted', 'evaluated', 'completed'] } 
    }).select('exam');

    const completedExamIds = completedResults.map(result => {
      // Handle both string and object cases
      if (typeof result.exam === 'string') {
        return result.exam;
      }
      return result.exam._id.toString();
    });
    console.log('🔍 ActiveExams: Student completed exams:', completedExamIds);

    // Filter out completed exams
    const activeExams = allPublishedExams.filter(exam => 
      !completedExamIds.includes(exam._id.toString())
    );

    console.log('🔍 ActiveExams: Filtered active exams count:', activeExams.length);
    console.log('🔍 ActiveExams: Filtered exam IDs:', activeExams.map(e => e._id.toString()));

    res.json({
      success: true,
      data: { exams: activeExams }
    });

  } catch (error) {
    console.error('Get active exams error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching active exams'
    });
  }
});

/**
 * @route   GET /api/exams/upcoming
 * @desc    Get upcoming exams
 * @access  Private (Student only)
 */
router.get('/upcoming', authenticate, studentOnly, async (req, res) => {
  try {
    console.log('🔍 UpcomingExams: Fetching upcoming exams for student:', req.user._id);
    
    const now = new Date();
    // Get published exams that start in the future
    const allPublishedExams = await Exam.find({
      status: 'published',
      startTime: { $gt: now }
    })
      .populate('createdBy', 'firstName lastName')
      .select('-participants -analytics');

    console.log('🔍 UpcomingExams: Found', allPublishedExams.length, 'upcoming published exams');
    console.log('🔍 UpcomingExams: Upcoming exam IDs:', allPublishedExams.map(e => e._id.toString()));

    // Get student's completed exam results
    const Result = require('../models/Result');
    const completedResults = await Result.find({ 
      student: req.user._id, 
      status: { $in: ['submitted', 'evaluated', 'completed'] } 
    }).select('exam');

    const completedExamIds = completedResults.map(result => {
      // Handle both string and object cases
      if (typeof result.exam === 'string') {
        return result.exam;
      }
      return result.exam._id.toString();
    });
    console.log('🔍 UpcomingExams: Student completed exams:', completedExamIds);

    // Filter out completed exams
    const upcomingExams = allPublishedExams.filter(exam => 
      !completedExamIds.includes(exam._id.toString())
    );

    console.log('🔍 UpcomingExams: Filtered upcoming exams count:', upcomingExams.length);
    console.log('🔍 UpcomingExams: Filtered exam IDs:', upcomingExams.map(e => e._id.toString()));

    res.json({
      success: true,
      data: { exams: upcomingExams }
    });

  } catch (error) {
    console.error('Get upcoming exams error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching upcoming exams'
    });
  }
});

/**
 * @route   GET /api/exams/:id
 * @desc    Get exam by ID
 * @access  Private
 */
router.get('/:id', authenticate, async (req, res) => {
  try {
    console.log('🔍 Backend: Fetching exam with ID:', req.params.id);
    console.log('🔍 Backend: User role:', req.user.role);
    
    const exam = await Exam.findById(req.params.id)
      .populate('createdBy', 'firstName lastName email');

    console.log('🔍 Backend: Exam found:', !!exam);
    console.log('🔍 Backend: Exam status:', exam?.status);

    if (!exam) {
      console.log('🔍 Backend: Exam not found');
      return res.status(404).json({
        success: false,
        message: 'Exam not found'
      });
    }

    // Check permissions - students can only access published exams
    if (req.user.role === 'student' && exam.status !== 'published') {
      console.log('🔍 Backend: Student trying to access unpublished exam');
      return res.status(403).json({
        success: false,
        message: 'Exam is not available'
      });
    }

    // Admin can only access their own exams
    if (req.user.role === 'admin' && exam.createdBy._id.toString() !== req.user._id.toString()) {
      console.log('🔍 Backend: Admin access denied');
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    console.log('🔍 Backend: Sending exam data');
    
    // For students, don't send sensitive data
    if (req.user.role === 'student') {
      const examForStudent = {
        ...exam.toObject(),
        participants: undefined,
        analytics: undefined
      };
      return res.json({
        success: true,
        data: { exam: examForStudent }
      });
    }

    res.json({
      success: true,
      data: { exam }
    });

  } catch (error) {
    console.error('Get exam error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching exam'
    });
  }
});

/**
 * @route   PUT /api/exams/:id
 * @desc    Update exam
 * @access  Private (Admin only)
 */
router.put('/:id', authenticate, adminOnly, [
  body('title')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Title cannot be empty'),
  
  body('duration')
    .optional()
    .isInt({ min: 5 })
    .withMessage('Duration must be at least 5 minutes'),
  
  body('totalMarks')
    .optional()
    .isFloat({ min: 1 })
    .withMessage('Total marks must be at least 1')
], async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const exam = await Exam.findById(req.params.id);

    if (!exam) {
      return res.status(404).json({
        success: false,
        message: 'Exam not found'
      });
    }

    // Check if exam belongs to this admin
    if (exam.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Don't allow editing if exam is active or completed
    if (exam.status === 'active' || exam.status === 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Cannot edit exam that is active or completed'
      });
    }

    // Update exam
    Object.assign(exam, req.body);
    await exam.save();

    await exam.populate('createdBy', 'firstName lastName email');

    res.json({
      success: true,
      message: 'Exam updated successfully',
      data: { exam }
    });

  } catch (error) {
    console.error('Update exam error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating exam'
    });
  }
});

/**
 * @route   POST /api/exams/:id/publish
 * @desc    Publish exam
 * @access  Private (Admin only)
 */
router.post('/:id/publish', authenticate, adminOnly, async (req, res) => {
  try {
    const exam = await Exam.findById(req.params.id);

    if (!exam) {
      return res.status(404).json({
        success: false,
        message: 'Exam not found'
      });
    }

    // Check if exam belongs to this admin
    if (exam.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Check if exam has questions
    if (!exam.questions || exam.questions.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot publish exam without questions'
      });
    }

    exam.status = 'published';
    await exam.save();

    res.json({
      success: true,
      message: 'Exam published successfully',
      data: { exam }
    });

  } catch (error) {
    console.error('Publish exam error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while publishing exam'
    });
  }
});

/**
 * @route   POST /api/exams/:id/enroll
 * @desc    Enroll student in exam
 * @access  Private (Student only)
 */
router.post('/:id/enroll', authenticate, studentOnly, async (req, res) => {
  try {
    const exam = await Exam.findById(req.params.id);

    if (!exam) {
      return res.status(404).json({
        success: false,
        message: 'Exam not found'
      });
    }

    if (exam.status !== 'published') {
      return res.status(400).json({
        success: false,
        message: 'Exam is not available for enrollment'
      });
    }

    const now = new Date();
    if (now > exam.endTime) {
      return res.status(400).json({
        success: false,
        message: 'Exam has already ended'
      });
    }

    await exam.enrollStudent(req.user._id);

    res.json({
      success: true,
      message: 'Enrolled in exam successfully'
    });

  } catch (error) {
    console.error('Enroll exam error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while enrolling in exam'
    });
  }
});

/**
 * @route   POST /api/exams/:id/start
 * @desc    Start exam for student
 * @access  Private (Student only)
 */
router.post('/:id/start', authenticate, studentOnly, async (req, res) => {
  try {
    console.log('🔍 StartExam: Route hit! Starting exam for ID:', req.params.id);
    console.log('🔍 StartExam: User:', req.user._id, 'Role:', req.user.role);
    
    const exam = await Exam.findById(req.params.id);

    console.log('🔍 StartExam: Exam found:', !!exam);
    if (exam) {
      console.log('🔍 StartExam: Exam status:', exam.status);
      console.log('🔍 StartExam: Exam title:', exam.title);
    }

    if (!exam) {
      console.log('🔍 StartExam: Exam not found');
      return res.status(404).json({
        success: false,
        message: 'Exam not found'
      });
    }

    if (exam.status !== 'published') {
      console.log('🔍 StartExam: Exam not published');
      return res.status(400).json({
        success: false,
        message: 'Exam is not available'
      });
    }

    const now = new Date();
    // For testing purposes, skip time checks
    // if (now < exam.startTime) {
    //   console.log('🔍 StartExam: Exam has not started yet');
    //   return res.status(400).json({
    //     success: false,
    //     message: 'Exam has not started yet'
    //   });
    // }

    // if (now > exam.endTime) {
    //   console.log('🔍 StartExam: Exam has ended');
    //   return res.status(400).json({
    //     success: false,
    //     message: 'Exam has ended'
    //   });
    // }

    // Check if student is already enrolled
    const participant = exam.participants?.find(
      p => p.student.toString() === req.user._id.toString()
    );

    console.log('🔍 StartExam: Participant found:', !!participant);
    console.log('🔍 StartExam: Participant status:', participant?.status);

    if (!participant) {
      console.log('🔍 StartExam: Student not enrolled, enrolling now');
      // Auto-enroll student if not already enrolled
      await exam.enrollStudent(req.user._id);
    } else if (participant.status !== 'enrolled') {
      console.log('🔍 StartExam: Exam already started or completed, but allowing restart for testing');
      // For testing purposes, allow restarting the exam
      // Reset the participant status to enrolled
      participant.status = 'enrolled';
      participant.startTime = undefined;
      participant.endTime = undefined;
      await exam.save();
      
      // return res.status(400).json({
      //   success: false,
      //   message: 'Exam already started or completed'
      // });
    }

    // Start exam - simplified version for testing
    console.log('🔍 StartExam: Starting exam session');
    
    // For testing, just return success immediately
    res.json({
      success: true,
      message: 'Exam started successfully (test mode)',
      data: {
        exam: {
          _id: exam._id,
          title: exam.title,
          description: exam.description,
          subject: exam.subject,
          department: exam.department,
          semester: exam.semester,
          duration: exam.duration,
          totalMarks: exam.totalMarks,
          passingMarks: exam.passingMarks,
          startTime: exam.startTime,
          endTime: exam.endTime,
          status: exam.status,
          instructions: exam.instructions,
          questions: exam.questions,
          createdBy: exam.createdBy
        },
        questions: exam.questions,
        resultId: 'test-result-id',
        timeRemaining: exam.duration * 60
      }
    });

  } catch (error) {
    console.error('Start exam error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while starting exam'
    });
  }
});

/**
 * @route   DELETE /api/exams/:id
 * @desc    Delete exam
 * @access  Private (Admin only)
 */
router.delete('/:id', authenticate, adminOnly, async (req, res) => {
  try {
    const exam = await Exam.findById(req.params.id);

    if (!exam) {
      return res.status(404).json({
        success: false,
        message: 'Exam not found'
      });
    }

    // Check if exam belongs to this admin
    if (exam.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Don't allow deleting if exam is active
    if (exam.status === 'active') {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete active exam'
      });
    }

    await Exam.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: 'Exam deleted successfully'
    });

  } catch (error) {
    console.error('Delete exam error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while deleting exam'
    });
  }
});

module.exports = router;
