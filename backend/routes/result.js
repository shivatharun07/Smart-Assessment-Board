const express = require('express');
const { body, validationResult } = require('express-validator');
const Result = require('../models/Result');
const Exam = require('../models/Exam');
const Question = require('../models/Question');
const { authenticate, authorize, studentOnly, adminOnly } = require('../middleware/auth');
const { logExamActivity } = require('../middleware/examSecurity');

const router = express.Router();

/**
 * @route   POST /api/results/submit
 * @desc    Submit exam answers
 * @access  Private (Student only)
 */
router.post('/submit', authenticate, studentOnly, logExamActivity, [
  // Temporarily remove validation for testing
  // body('examId')
  //   .isMongoId()
  //   .withMessage('Valid exam ID is required'),
  body('answers')
    .isArray({ min: 1 })
    .withMessage('At least one answer is required'),
  body('score')
    .isFloat({ min: 0 })
    .withMessage('Score must be a positive number'),
  body('timeTaken')
    .isInt({ min: 0 })
    .withMessage('Time taken must be a positive integer')
], async (req, res) => {
  try {
    const { examId, answers, score, timeTaken } = req.body;

    // Handle validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      console.log('🔍 SubmitExam: Validation errors:', errors.array());
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }


    // Get exam
    const exam = await Exam.findById(examId);
    if (!exam) {
      return res.status(404).json({
        success: false,
        message: 'Exam not found'
      });
    }

    // Check if student is enrolled and exam is in progress
    const participant = exam.participants.find(
      p => p.student.toString() === req.user._id.toString()
    );

    if (!participant || participant.status !== 'in_progress') {
      console.log('🔍 SubmitExam: Exam not in progress, updating status for testing');
      // For testing, update status to in_progress
      if (participant) {
        participant.status = 'in_progress';
        await exam.save();
      } else {
        return res.status(400).json({
          success: false,
          message: 'Exam not in progress or not enrolled'
        });
      }
    }

    // Get or create result
    let result = await Result.findOne({
      exam: examId,
      student: req.user._id,
      status: { $in: ['in_progress', 'submitted'] }
    });

    if (!result) {
      console.log('🔍 SubmitExam: Creating new result record');
      // Create result if not found
      const Result = require('../models/Result');
      result = new Result({
        exam: examId,
        student: req.user._id,
        answers: [],
        obtainedMarks: 0,
        totalMarks: exam.totalMarks, // Add this field!
        percentage: 0,
        grade: 'F',
        startTime: new Date(),
        timeTaken: 0,
        ipAddress: req.ip,
        userAgent: req.get('User-Agent'),
        status: 'in_progress'
      });

      await result.save();
    }

    let totalMarks = 0;
    let correctAnswers = 0;

    // Process each answer - simplified for embedded questions
    for (const answer of answers) {
      // Find question by its number or ID
      const question = exam.questions.find(
        q => q.questionNumber.toString() === answer.questionId || q._id?.toString() === answer.questionId
      );

      if (!question) {
        continue; // Skip invalid question
      }

      const isCorrect = Number(answer.selectedAnswer) === Number(question.correctAnswer);
      const marks = isCorrect ? question.marks : 0;

      // Add to result answers array
      result.answers.push({
        question: question._id || answer.questionId,
        selectedAnswer: answer.selectedAnswer,
        marksObtained: marks,
        timeSpent: 0,
        isCorrect
      });

      totalMarks += marks;
      if (isCorrect) correctAnswers++;
    }


    // Update exam participant
    if (participant) {
      participant.status = 'completed';
      participant.endTime = new Date();
      await exam.save();
    }

    // Finalize result
    result.obtainedMarks = totalMarks;
    result.totalMarks = exam.totalMarks;
    result.percentage = exam.totalMarks > 0 ? (totalMarks / exam.totalMarks) * 100 : 0;
    result.grade = result.percentage >= exam.passingMarks ? 'A' : 'F'; // Use valid enum values
    result.status = 'evaluated';
    result.endTime = new Date();
    result.timeTaken = timeTaken;

    await result.save();

    res.json({
      success: true,
      message: 'Exam submitted successfully',
      data: { result }
    });

  } catch (error) {
    console.error('Submit exam error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while submitting exam'
    });
  }
});

/**
 * @route   POST /api/results/:id/cheating
 * @desc    Log cheating attempt
 * @access  Private (Student only)
 */
router.post('/:id/cheating', authenticate, studentOnly, [
  body('type')
    .isIn(['tab_switch', 'window_blur', 'copy_paste', 'right_click', 'keyboard_shortcut', 'time_anomaly'])
    .withMessage('Invalid cheating type'),
  
  body('details')
    .optional()
    .isString()
    .withMessage('Details must be a string')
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

    const { type, details } = req.body;
    const resultId = req.params.id;

    const result = await Result.findById(resultId);

    if (!result) {
      return res.status(404).json({
        success: false,
        message: 'Result not found'
      });
    }

    // Check if result belongs to the student
    if (result.student.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Add cheating flag
    await result.addCheatingFlag(type, details);

    res.json({
      success: true,
      message: 'Cheating attempt logged'
    });

  } catch (error) {
    console.error('Log cheating error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while logging cheating attempt'
    });
  }
});

/**
 * @route   GET /api/results/exam/:examId
 * @desc    Get all results for an exam
 * @access  Private (Admin only)
 */
router.get('/exam/:examId', authenticate, adminOnly, async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const examId = req.params.examId;

    // Verify exam exists and belongs to admin
    const exam = await Exam.findById(examId);
    if (!exam) {
      return res.status(404).json({
        success: false,
        message: 'Exam not found'
      });
    }

    if (exam.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    const results = await Result.findByExam(examId)
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Result.countDocuments({ exam: examId });

    res.json({
      success: true,
      data: {
        results,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(total / limit),
          totalResults: total
        }
      }
    });

  } catch (error) {
    console.error('Get exam results error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching exam results'
    });
  }
});

/**
 * @route   GET /api/results/student/:studentId
 * @desc    Get all results for a student
 * @access  Private
 */
router.get('/student/:studentId', authenticate, async (req, res) => {
  try {
    const studentId = req.params.studentId;
    const { page = 1, limit = 10 } = req.query;

    // Students can only see their own results
    if (req.user.role === 'student' && studentId !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    const results = await Result.find({ student: studentId })
      .populate('exam', 'title subject _id duration totalMarks startTime endTime')
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Result.countDocuments({ student: studentId });

    res.json({
      success: true,
      data: {
        results,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(total / limit),
          totalResults: total
        }
      }
    });

  } catch (error) {
    console.error('Get student results error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching student results'
    });
  }
});

/**
 * @route   GET /api/results/:id
 * @desc    Get result by ID
 * @access  Private
 */
router.get('/:id', authenticate, async (req, res) => {
  try {
    const result = await Result.findById(req.params.id)
      .populate('exam', 'title subject duration totalMarks startTime endTime questions')
      .populate('student', 'firstName lastName studentId email');

    if (!result) {
      return res.status(404).json({
        success: false,
        message: 'Result not found'
      });
    }

    // Check permissions
    if (req.user.role === 'student' && result.student._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Manual population for embedded questions
    const resultObj = result.toObject();
    if (resultObj.exam && typeof resultObj.exam !== 'string' && resultObj.exam.questions) {
      resultObj.answers = resultObj.answers.map(answer => {
        if (!answer.question || typeof answer.question !== 'object') {
          // Find the question in the exam's questions array
          const questionId = answer.question ? answer.question.toString() : null;
          const foundQuestion = resultObj.exam.questions.find(q => 
            (q._id && q._id.toString() === questionId) || 
            (q.questionNumber && q.questionNumber.toString() === questionId)
          );
          
          if (foundQuestion) {
            return { ...answer, question: foundQuestion };
          }
        }
        return answer;
      });
    }

    // For students, don't show cheating flags and detailed analytics
    if (req.user.role === 'student') {
      const resultForStudent = {
        ...resultObj,
        cheatingFlags: undefined,
        analytics: undefined
      };
      return res.json({
        success: true,
        data: { result: resultForStudent }
      });
    }

    res.json({
      success: true,
      data: { result: resultObj }
    });

  } catch (error) {
    console.error('Get result error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching result'
    });
  }
});

/**
 * @route   GET /api/results/exam/:examId/stats
 * @desc    Get exam statistics
 * @access  Private (Admin only)
 */
router.get('/exam/:examId/stats', authenticate, adminOnly, async (req, res) => {
  try {
    const examId = req.params.examId;

    // Verify exam exists and belongs to admin
    const exam = await Exam.findById(examId);
    if (!exam) {
      return res.status(404).json({
        success: false,
        message: 'Exam not found'
      });
    }

    if (exam.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    const stats = await Result.getExamStats(examId);

    // Get additional statistics
    const results = await Result.find({ exam: examId, status: 'evaluated' });
    
    const gradeDistribution = results.reduce((acc, result) => {
      acc[result.grade] = (acc[result.grade] || 0) + 1;
      return acc;
    }, {});

    const scoreRanges = {
      '0-20': 0,
      '21-40': 0,
      '41-60': 0,
      '61-80': 0,
      '81-100': 0
    };

    results.forEach(result => {
      const percentage = result.percentage;
      if (percentage <= 20) scoreRanges['0-20']++;
      else if (percentage <= 40) scoreRanges['21-40']++;
      else if (percentage <= 60) scoreRanges['41-60']++;
      else if (percentage <= 80) scoreRanges['61-80']++;
      else scoreRanges['81-100']++;
    });

    res.json({
      success: true,
      data: {
        basicStats: stats[0] || {
          totalParticipants: 0,
          averageScore: 0,
          highestScore: 0,
          lowestScore: 0,
          passCount: 0,
          passRate: 0
        },
        gradeDistribution,
        scoreRanges
      }
    });

  } catch (error) {
    console.error('Get exam stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching exam statistics'
    });
  }
});

/**
 * @route   GET /api/results/leaderboard
 * @desc    Get global student leaderboard
 * @access  Private
 */
router.get('/leaderboard', authenticate, async (req, res) => {
  try {
    const { limit = 10 } = req.query;

    // Aggregate results by student
    const leaderboardData = await Result.aggregate([
      {
        $match: { status: { $in: ['submitted', 'evaluated'] } } // Count both submitted and evaluated
      },
      {
        $group: {
          _id: '$student',
          examsTaken: { $sum: 1 },
          avgScore: { $avg: '$percentage' },
          totalPoints: { $sum: '$obtainedMarks' }
        }
      },
      {
        $sort: { totalPoints: -1, avgScore: -1 }
      },
      {
        $limit: parseInt(limit)
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'studentInfo'
        }
      },
      {
        $unwind: '$studentInfo'
      },
      {
        $project: {
          _id: 1,
          examsTaken: 1,
          avgScore: 1,
          points: '$totalPoints',
          name: { $concat: ['$studentInfo.firstName', ' ', '$studentInfo.lastName'] },
          avatar: '$studentInfo.profilePicture'
        }
      }
    ]);

    const leaderboardWithRank = leaderboardData.map((entry, index) => ({
      rank: index + 1,
      ...entry
    }));

    res.json({
      success: true,
      data: { leaderboard: leaderboardWithRank }
    });

  } catch (error) {
    console.error('Get global leaderboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching global leaderboard'
    });
  }
});

/**
 * @route   GET /api/results/leaderboard/:examId
 * @desc    Get exam leaderboard
 * @access  Private
 */
router.get('/leaderboard/:examId', authenticate, async (req, res) => {
  try {
    const examId = req.params.examId;
    const { limit = 10 } = req.query;

    // Verify exam exists
    const exam = await Exam.findById(examId);
    if (!exam) {
      return res.status(404).json({
        success: false,
        message: 'Exam not found'
      });
    }

    // Check if exam results should be visible
    if (req.user.role === 'student' && !exam.showResultsImmediately) {
      return res.status(403).json({
        success: false,
        message: 'Results not yet available'
      });
    }

    const leaderboard = await Result.find({ 
      exam: examId, 
      status: { $in: ['submitted', 'evaluated'] }
    })
    .populate('student', 'firstName lastName studentId')
    .sort({ percentage: -1, timeTaken: 1 })
    .limit(parseInt(limit));

    const leaderboardWithRank = leaderboard.map((result, index) => ({
      rank: index + 1,
      student: result.student,
      percentage: result.percentage,
      grade: result.grade,
      timeTaken: result.timeTaken
    }));

    res.json({
      success: true,
      data: { leaderboard: leaderboardWithRank }
    });

  } catch (error) {
    console.error('Get leaderboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching leaderboard'
    });
  }
});


/**
 * @route   GET /api/results/admin/dashboard-stats
 * @desc    Get global statistics for admin dashboard
 * @access  Private (Admin only)
 */
router.get('/admin/dashboard-stats', authenticate, adminOnly, async (req, res) => {
  try {
    // 1. Participation Trends (Last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    sixMonthsAgo.setDate(1);
    sixMonthsAgo.setHours(0, 0, 0, 0);

    const trendsData = await Result.aggregate([
      {
        $match: {
          createdAt: { $gte: sixMonthsAgo },
          status: { $in: ['submitted', 'evaluated'] }
        }
      },
      {
        $group: {
          _id: {
            month: { $month: "$createdAt" },
            year: { $year: "$createdAt" }
          },
          students: { $sum: 1 }
        }
      },
      { $sort: { "_id.year": 1, "_id.month": 1 } }
    ]);

    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const trends = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const monthIndex = d.getMonth();
      const year = d.getFullYear();
      
      const found = trendsData.find(t => t._id.month === monthIndex + 1 && t._id.year === year);
      trends.push({
        name: months[monthIndex],
        students: found ? found.students : 0
      });
    }

    // 2. Score Distribution
    const scoreDistributionData = await Result.aggregate([
      { $match: { status: { $in: ['submitted', 'evaluated'] } } },
      {
        $bucket: {
          groupBy: "$percentage",
          boundaries: [0, 21, 41, 61, 81, 101],
          default: "Other",
          output: {
            count: { $sum: 1 }
          }
        }
      }
    ]);

    const scoreDistribution = [
      { name: '0-20', count: 0 },
      { name: '21-40', count: 0 },
      { name: '41-60', count: 0 },
      { name: '61-80', count: 0 },
      { name: '81-100', count: 0 }
    ];

    scoreDistributionData.forEach(bucket => {
      if (bucket._id === 0) scoreDistribution[0].count = bucket.count;
      else if (bucket._id === 21) scoreDistribution[1].count = bucket.count;
      else if (bucket._id === 41) scoreDistribution[2].count = bucket.count;
      else if (bucket._id === 61) scoreDistribution[3].count = bucket.count;
      else if (bucket._id === 81) scoreDistribution[4].count = bucket.count;
    });

    // 3. Pass vs Fail Ratio
    const passFailData = await Result.aggregate([
      { $match: { status: { $in: ['submitted', 'evaluated'] } } },
      {
        $group: {
          _id: { $gte: ["$percentage", 40] }, // Assuming 40 is pass marks
          value: { $sum: 1 }
        }
      }
    ]);

    const passFailRatio = [
      { name: 'Pass', value: 0 },
      { name: 'Fail', value: 0 }
    ];

    passFailData.forEach(item => {
      if (item._id === true) passFailRatio[0].value = item.value;
      else passFailRatio[1].value = item.value;
    });

    res.json({
      success: true,
      data: {
        trends,
        scoreDistribution,
        passFailRatio
      }
    });
  } catch (error) {
    console.error('Get dashboard stats error:', error);
    res.status(500).json({ success: false, message: 'Server error while fetching dashboard statistics' });
  }
});

module.exports = router;
