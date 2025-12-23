const { validationResult } = require('express-validator');

// Handle validation errors
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array()
    });
  }
  next();
};

// Validation rules
const validateUser = [
  require('express-validator').body('name')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Name must be between 2 and 50 characters'),
  
  require('express-validator').body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  
  require('express-validator').body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long')
];

const validateLogin = [
  require('express-validator').body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  
  require('express-validator').body('password')
    .notEmpty()
    .withMessage('Password is required')
];

const validateAnalysis = [
  require('express-validator').body('title')
    .trim()
    .isLength({ min: 5, max: 200 })
    .withMessage('Title must be between 5 and 200 characters'),
  
  require('express-validator').body('researchQuestion')
    .trim()
    .isLength({ min: 10, max: 500 })
    .withMessage('Research question must be between 10 and 500 characters'),
  
  require('express-validator').body('type')
    .isIn(['thematic', 'quantitative', 'comprehensive'])
    .withMessage('Analysis type must be thematic, quantitative, or comprehensive'),
  
  require('express-validator').body('files')
    .isArray({ min: 1 })
    .withMessage('At least one file is required for analysis')
];

const validateNewsletter = [
  require('express-validator').body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email')
];

module.exports = {
  handleValidationErrors,
  validateUser,
  validateLogin,
  validateAnalysis,
  validateNewsletter
};
