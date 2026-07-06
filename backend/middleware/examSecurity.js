/**
 * Exam Security Middleware
 * Implements anti-cheating measures for online exams
 */

const examSecurity = (req, res, next) => {
  // Add security headers
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  
  // Disable right click context menu (client-side enforcement)
  res.setHeader('Content-Security-Policy', "script-src 'self' 'unsafe-inline'; context-menu 'none'");
  
  next();
};

const validateExamSession = (req, res, next) => {
  const { examId, sessionId } = req.headers;
  
  if (!examId || !sessionId) {
    return res.status(400).json({
      success: false,
      message: 'Exam session validation failed'
    });
  }
  
  // Additional session validation logic would go here
  // For now, just pass through
  next();
};

const logExamActivity = (req, res, next) => {
  const { examId, studentId } = req.params;
  const activity = {
    timestamp: new Date(),
    method: req.method,
    url: req.originalUrl,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    examId,
    studentId
  };
  
  // Log activity (in production, this would go to a database or logging service)
  console.log('Exam Activity:', JSON.stringify(activity));
  
  next();
};

module.exports = {
  examSecurity,
  validateExamSession,
  logExamActivity
};
