const express = require('express');
const { body, validationResult } = require('express-validator');
const QuestionBank = require('../models/QuestionBank');
const { authenticate, adminOnly } = require('../middleware/auth');

const router = express.Router();

/**
 * @route   POST /api/question-banks
 * @desc    Create a new question bank
 * @access  Private (Admin only)
 */
router.post('/', authenticate, adminOnly, [
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('subject').trim().notEmpty().withMessage('Subject is required'),
  body('questions').isArray().withMessage('Questions must be an array')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const questionBank = new QuestionBank({
      ...req.body,
      createdBy: req.user._id
    });

    await questionBank.save();
    res.status(201).json({ success: true, data: questionBank });
  } catch (error) {
    console.error('Create question bank error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

/**
 * @route   GET /api/question-banks
 * @desc    Get all question banks
 * @access  Private
 */
router.get('/', authenticate, async (req, res) => {
  try {
    const questionBanks = await QuestionBank.find({ isActive: true })
      .populate('createdBy', 'firstName lastName')
      .sort({ createdAt: -1 });
    res.json({ success: true, data: questionBanks });
  } catch (error) {
    console.error('Get question banks error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

/**
 * @route   GET /api/question-banks/:id
 * @desc    Get specific question bank
 * @access  Private
 */
router.get('/:id', authenticate, async (req, res) => {
  try {
    const questionBank = await QuestionBank.findById(req.params.id)
      .populate('questions')
      .populate('createdBy', 'firstName lastName');
    
    if (!questionBank) {
      return res.status(404).json({ success: false, message: 'Question bank not found' });
    }
    res.json({ success: true, data: questionBank });
  } catch (error) {
    console.error('Get question bank error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

/**
 * @route   PUT /api/question-banks/:id
 * @desc    Update question bank
 * @access  Private (Admin only)
 */
router.put('/:id', authenticate, adminOnly, async (req, res) => {
  try {
    const questionBank = await QuestionBank.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );
    if (!questionBank) {
      return res.status(404).json({ success: false, message: 'Question bank not found' });
    }
    res.json({ success: true, data: questionBank });
  } catch (error) {
    console.error('Update question bank error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

/**
 * @route   DELETE /api/question-banks/:id
 * @desc    Delete question bank (soft delete)
 * @access  Private (Admin only)
 */
router.delete('/:id', authenticate, adminOnly, async (req, res) => {
  try {
    const questionBank = await QuestionBank.findById(req.params.id);
    if (!questionBank) {
      return res.status(404).json({ success: false, message: 'Question bank not found' });
    }
    questionBank.isActive = false;
    await questionBank.save();
    res.json({ success: true, message: 'Question bank deleted' });
  } catch (error) {
    console.error('Delete question bank error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;
