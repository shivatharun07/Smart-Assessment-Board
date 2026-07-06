const express = require('express');
const { body, validationResult } = require('express-validator');
const Question = require('../models/Question');
const { authenticate, authorize, adminOnly } = require('../middleware/auth');

const router = express.Router();

/**
 * @route   POST /api/questions
 * @desc    Create a new question
 * @access  Private (Admin only)
 */
router.post('/', authenticate, adminOnly, [
  body('questionText')
    .trim()
    .notEmpty()
    .withMessage('Question text is required')
    .isLength({ max: 1000 })
    .withMessage('Question text cannot exceed 1000 characters'),
  
  body('questionType')
    .isIn(['mcq', 'true_false', 'short_answer'])
    .withMessage('Invalid question type'),
  
  body('marks')
    .isFloat({ min: 0.5, max: 100 })
    .withMessage('Marks must be between 0.5 and 100'),
  
  body('difficulty')
    .optional()
    .isIn(['easy', 'medium', 'hard'])
    .withMessage('Invalid difficulty level'),
  
  // Custom validation for MCQ options
  body('options')
    .custom((value, { req }) => {
      if (req.body.questionType === 'mcq') {
        if (!Array.isArray(value) || value.length < 2) {
          throw new Error('MCQ questions must have at least 2 options');
        }
        if (value.length > 6) {
          throw new Error('MCQ questions cannot have more than 6 options');
        }
        if (value.some(option => !option || option.trim() === '')) {
          throw new Error('All options must be non-empty');
        }
      }
      return true;
    }),
  
  // Custom validation for correct answer
  body('correctAnswer')
    .custom((value, { req }) => {
      if (req.body.questionType === 'mcq') {
        if (!Number.isInteger(value) || value < 0 || value >= req.body.options.length) {
          throw new Error('Correct answer must be a valid option index');
        }
      } else if (req.body.questionType === 'true_false') {
        if (typeof value !== 'boolean') {
          throw new Error('Correct answer must be true or false');
        }
      } else if (req.body.questionType === 'short_answer') {
        if (typeof value !== 'string' || value.trim() === '') {
          throw new Error('Correct answer is required for short answer questions');
        }
      }
      return true;
    })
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

    const questionData = {
      ...req.body,
      createdBy: req.user._id
    };

    const question = new Question(questionData);
    await question.save();

    // Populate creator details
    await question.populate('createdBy', 'firstName lastName email');

    res.status(201).json({
      success: true,
      message: 'Question created successfully',
      data: { question }
    });

  } catch (error) {
    console.error('Create question error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while creating question',
      error: error.message
    });
  }
});

/**
 * @route   GET /api/questions
 * @desc    Get all questions (admin only)
 * @access  Private (Admin only)
 */
router.get('/', authenticate, adminOnly, async (req, res) => {
  try {
    const { 
      questionType, 
      difficulty, 
      category, 
      search, 
      page = 1, 
      limit = 20 
    } = req.query;

    // Build filter
    const filter = { isActive: true };
    
    if (questionType) filter.questionType = questionType;
    if (difficulty) filter.difficulty = difficulty;
    if (category) filter.category = { $regex: category, $options: 'i' };

    let questions;
    
    if (search) {
      questions = await Question.searchQuestions(search, filter)
        .sort({ createdAt: -1 })
        .limit(limit * 1)
        .skip((page - 1) * limit);
    } else {
      questions = await Question.find(filter)
        .populate('createdBy', 'firstName lastName email')
        .sort({ createdAt: -1 })
        .limit(limit * 1)
        .skip((page - 1) * limit);
    }

    const total = await Question.countDocuments(filter);

    res.json({
      success: true,
      data: {
        questions,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(total / limit),
          totalQuestions: total
        }
      }
    });

  } catch (error) {
    console.error('Get questions error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching questions'
    });
  }
});

/**
 * @route   GET /api/questions/:id
 * @desc    Get question by ID
 * @access  Private (Admin only)
 */
router.get('/:id', authenticate, adminOnly, async (req, res) => {
  try {
    const question = await Question.findById(req.params.id)
      .populate('createdBy', 'firstName lastName email');

    if (!question) {
      return res.status(404).json({
        success: false,
        message: 'Question not found'
      });
    }

    res.json({
      success: true,
      data: { question }
    });

  } catch (error) {
    console.error('Get question error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching question'
    });
  }
});

/**
 * @route   PUT /api/questions/:id
 * @desc    Update question
 * @access  Private (Admin only)
 */
router.put('/:id', authenticate, adminOnly, [
  body('questionText')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Question text cannot be empty'),
  
  body('questionType')
    .optional()
    .isIn(['mcq', 'true_false', 'short_answer'])
    .withMessage('Invalid question type'),
  
  body('marks')
    .optional()
    .isFloat({ min: 0.5, max: 100 })
    .withMessage('Marks must be between 0.5 and 100'),
  
  body('difficulty')
    .optional()
    .isIn(['easy', 'medium', 'hard'])
    .withMessage('Invalid difficulty level')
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

    const question = await Question.findById(req.params.id);

    if (!question) {
      return res.status(404).json({
        success: false,
        message: 'Question not found'
      });
    }

    // Update question
    Object.assign(question, req.body);
    await question.save();

    await question.populate('createdBy', 'firstName lastName email');

    res.json({
      success: true,
      message: 'Question updated successfully',
      data: { question }
    });

  } catch (error) {
    console.error('Update question error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating question'
    });
  }
});

/**
 * @route   DELETE /api/questions/:id
 * @desc    Delete question (soft delete)
 * @access  Private (Admin only)
 */
router.delete('/:id', authenticate, adminOnly, async (req, res) => {
  try {
    const question = await Question.findById(req.params.id);

    if (!question) {
      return res.status(404).json({
        success: false,
        message: 'Question not found'
      });
    }

    // Soft delete by setting isActive to false
    question.isActive = false;
    await question.save();

    res.json({
      success: true,
      message: 'Question deleted successfully'
    });

  } catch (error) {
    console.error('Delete question error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while deleting question'
    });
  }
});

/**
 * @route   POST /api/questions/bulk
 * @desc    Create multiple questions at once
 * @access  Private (Admin only)
 */
router.post('/bulk', authenticate, adminOnly, [
  body('questions')
    .isArray({ min: 1 })
    .withMessage('Questions array is required'),
  
  body('questions.*.questionText')
    .trim()
    .notEmpty()
    .withMessage('Question text is required'),
  
  body('questions.*.questionType')
    .isIn(['mcq', 'true_false', 'short_answer'])
    .withMessage('Invalid question type'),
  
  body('questions.*.marks')
    .isFloat({ min: 0.5, max: 100 })
    .withMessage('Marks must be between 0.5 and 100')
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

    const { questions } = req.body;

    // Add createdBy to each question
    const questionsWithCreator = questions.map(q => ({
      ...q,
      createdBy: req.user._id
    }));

    const createdQuestions = await Question.insertMany(questionsWithCreator);

    res.status(201).json({
      success: true,
      message: `${createdQuestions.length} questions created successfully`,
      data: { 
        questions: createdQuestions,
        count: createdQuestions.length 
      }
    });

  } catch (error) {
    console.error('Bulk create questions error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while creating questions'
    });
  }
});

/**
 * @route   GET /api/questions/types
 * @desc    Get question types and their counts
 * @access  Private (Admin only)
 */
router.get('/types/stats', authenticate, adminOnly, async (req, res) => {
  try {
    const stats = await Question.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: '$questionType',
          count: { $sum: 1 },
          totalMarks: { $sum: '$marks' }
        }
      },
      {
        $group: {
          _id: null,
          types: {
            $push: {
              type: '$_id',
              count: '$count',
              totalMarks: '$totalMarks'
            }
          },
          totalQuestions: { $sum: '$count' },
          totalMarks: { $sum: '$totalMarks' }
        }
      }
    ]);

    const result = stats[0] || {
      types: [],
      totalQuestions: 0,
      totalMarks: 0
    };

    res.json({
      success: true,
      data: result
    });

  } catch (error) {
    console.error('Get question types stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching question statistics'
    });
  }
});

/**
 * @route   GET /api/questions/difficulty/stats
 * @desc    Get difficulty distribution
 * @access  Private (Admin only)
 */
router.get('/difficulty/stats', authenticate, adminOnly, async (req, res) => {
  try {
    const stats = await Question.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: '$difficulty',
          count: { $sum: 1 },
          averageMarks: { $avg: '$marks' }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    res.json({
      success: true,
      data: { stats }
    });

  } catch (error) {
    console.error('Get difficulty stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching difficulty statistics'
    });
  }
});

/**
 * @route   POST /api/questions/import/csv
 * @desc    Import questions from CSV (placeholder for future implementation)
 * @access  Private (Admin only)
 */
router.post('/import/csv', authenticate, adminOnly, async (req, res) => {
  try {
    // This is a placeholder for CSV import functionality
    // In a real implementation, you would use multer to handle file uploads
    // and parse the CSV file to create questions
    
    res.json({
      success: false,
      message: 'CSV import feature coming soon'
    });

  } catch (error) {
    console.error('Import questions error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while importing questions'
    });
  }
});

module.exports = router;
