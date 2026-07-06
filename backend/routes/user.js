const express = require('express');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const { authenticate, authorize, adminOnly } = require('../middleware/auth');

const router = express.Router();

/**
 * @route   GET /api/users/students
 * @desc    Get all students (admin only)
 * @access  Private (Admin only)
 */
router.get('/students', authenticate, adminOnly, async (req, res) => {
  try {
    const { 
      department, 
      semester, 
      search, 
      page = 1, 
      limit = 20 
    } = req.query;

    // Build filter
    const filter = { role: 'student', isActive: true };
    
    if (department) filter.department = { $regex: department, $options: 'i' };
    if (semester) filter.semester = parseInt(semester);
    
    if (search) {
      filter.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { studentId: { $regex: search, $options: 'i' } }
      ];
    }

    const students = await User.find(filter)
      .select('-password')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await User.countDocuments(filter);

    res.json({
      success: true,
      data: {
        students,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(total / limit),
          totalStudents: total
        }
      }
    });

  } catch (error) {
    console.error('Get students error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching students'
    });
  }
});

/**
 * @route   GET /api/users/stats
 * @desc    Get user statistics (admin only)
 * @access  Private (Admin only)
 */
router.get('/stats', authenticate, adminOnly, async (req, res) => {
  try {
    const totalUsers = await User.countDocuments({ isActive: true });
    const totalStudents = await User.countDocuments({ role: 'student', isActive: true });
    const totalAdmins = await User.countDocuments({ role: 'admin', isActive: true });

    // Department distribution
    const departmentStats = await User.aggregate([
      { $match: { role: 'student', isActive: true } },
      {
        $group: {
          _id: '$department',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } }
    ]);

    // Semester distribution
    const semesterStats = await User.aggregate([
      { $match: { role: 'student', isActive: true } },
      {
        $group: {
          _id: '$semester',
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Recent registrations
    const recentRegistrations = await User.find({ role: 'student', isActive: true })
      .select('firstName lastName email studentId createdAt')
      .sort({ createdAt: -1 })
      .limit(5);

    res.json({
      success: true,
      data: {
        totalUsers,
        totalStudents,
        totalAdmins,
        departmentStats,
        semesterStats,
        recentRegistrations
      }
    });

  } catch (error) {
    console.error('Get user stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching user statistics'
    });
  }
});

/**
 * @route   GET /api/users/:id
 * @desc    Get user by ID (admin only)
 * @access  Private (Admin only)
 */
router.get('/:id', authenticate, adminOnly, async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-password')
      .populate('examHistory.examId', 'title subject startTime endTime');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      data: { user }
    });

  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching user'
    });
  }
});

/**
 * @route   PUT /api/users/:id/status
 * @desc    Activate/deactivate user (admin only)
 * @access  Private (Admin only)
 */
router.put('/:id/status', authenticate, adminOnly, [
  body('isActive')
    .isBoolean()
    .withMessage('isActive must be a boolean')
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

    const { isActive } = req.body;
    const userId = req.params.id;

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Don't allow deactivating yourself
    if (userId === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'You cannot deactivate your own account'
      });
    }

    user.isActive = isActive;
    await user.save();

    const action = isActive ? 'activated' : 'deactivated';
    
    res.json({
      success: true,
      message: `User ${action} successfully`,
      data: { user }
    });

  } catch (error) {
    console.error('Update user status error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating user status'
    });
  }
});

/**
 * @route   POST /api/users/bulk-import
 * @desc    Bulk import students (admin only)
 * @access  Private (Admin only)
 */
router.post('/bulk-import', authenticate, adminOnly, [
  body('students')
    .isArray({ min: 1 })
    .withMessage('Students array is required'),
  
  body('students.*.firstName')
    .trim()
    .notEmpty()
    .withMessage('First name is required'),
  
  body('students.*.lastName')
    .trim()
    .notEmpty()
    .withMessage('Last name is required'),
  
  body('students.*.email')
    .isEmail()
    .withMessage('Valid email is required'),
  
  body('students.*.studentId')
    .trim()
    .notEmpty()
    .withMessage('Student ID is required'),
  
  body('students.*.department')
    .trim()
    .notEmpty()
    .withMessage('Department is required'),
  
  body('students.*.semester')
    .isInt({ min: 1, max: 10 })
    .withMessage('Semester must be between 1 and 10')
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

    const { students, defaultPassword = 'password123' } = req.body;

    const results = {
      successful: [],
      failed: []
    };

    for (const studentData of students) {
      try {
        // Check if student already exists
        const existingStudent = await User.findOne({
          $or: [
            { email: studentData.email },
            { studentId: studentData.studentId }
          ]
        });

        if (existingStudent) {
          results.failed.push({
            ...studentData,
            error: 'Student with this email or student ID already exists'
          });
          continue;
        }

        // Create student
        const student = new User({
          ...studentData,
          password: defaultPassword,
          role: 'student'
        });

        await student.save();
        results.successful.push({
          id: student._id,
          firstName: student.firstName,
          lastName: student.lastName,
          email: student.email,
          studentId: student.studentId
        });

      } catch (error) {
        results.failed.push({
          ...studentData,
          error: error.message
        });
      }
    }

    res.json({
      success: true,
      message: `Import completed. ${results.successful.length} successful, ${results.failed.length} failed`,
      data: results
    });

  } catch (error) {
    console.error('Bulk import error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during bulk import'
    });
  }
});

/**
 * @route   DELETE /api/users/:id
 * @desc    Delete user (admin only)
 * @access  Private (Admin only)
 */
router.delete('/:id', authenticate, adminOnly, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Don't allow deleting yourself
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'You cannot delete your own account'
      });
    }

    // Soft delete by setting isActive to false
    user.isActive = false;
    await user.save();

    res.json({
      success: true,
      message: 'User deleted successfully'
    });

  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while deleting user'
    });
  }
});

/**
 * @route   GET /api/users/export/students
 * @desc    Export students data (admin only)
 * @access  Private (Admin only)
 */
router.get('/export/students', authenticate, adminOnly, async (req, res) => {
  try {
    const { department, semester } = req.query;

    // Build filter
    const filter = { role: 'student', isActive: true };
    
    if (department) filter.department = { $regex: department, $options: 'i' };
    if (semester) filter.semester = parseInt(semester);

    const students = await User.find(filter)
      .select('firstName lastName email studentId department semester createdAt')
      .sort({ department: 1, semester: 1, firstName: 1 });

    // Format data for export
    const exportData = students.map(student => ({
      'First Name': student.firstName,
      'Last Name': student.lastName,
      'Email': student.email,
      'Student ID': student.studentId,
      'Department': student.department,
      'Semester': student.semester,
      'Registration Date': student.createdAt.toLocaleDateString()
    }));

    res.json({
      success: true,
      data: {
        students: exportData,
        total: exportData.length
      }
    });

  } catch (error) {
    console.error('Export students error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while exporting students'
    });
  }
});

module.exports = router;
