const express = require('express');
const { body } = require('express-validator');
const User = require('../models/User');
const { protect, authorize } = require('../middleware/auth');
const { handleValidationErrors } = require('../middleware/validation');

const router = express.Router();

// @desc    Get user profile
// @route   GET /api/users/profile
// @access  Private
router.get('/profile', protect, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);

    res.status(200).json({
      success: true,
      user
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Update user profile
// @route   PUT /api/users/profile
// @access  Private
router.put('/profile', protect, [
  body('name').optional().trim().isLength({ min: 2, max: 50 }).withMessage('Name must be between 2 and 50 characters'),
  body('organization').optional().trim().isLength({ max: 100 }).withMessage('Organization name cannot be more than 100 characters'),
  body('researchField').optional().trim().isLength({ max: 100 }).withMessage('Research field cannot be more than 100 characters'),
  body('bio').optional().trim().isLength({ max: 500 }).withMessage('Bio cannot be more than 500 characters')
], handleValidationErrors, async (req, res, next) => {
  try {
    const fieldsToUpdate = {
      name: req.body.name,
      'profile.organization': req.body.organization,
      'profile.researchField': req.body.researchField,
      'profile.bio': req.body.bio
    };

    // Remove undefined fields
    Object.keys(fieldsToUpdate).forEach(key => {
      if (fieldsToUpdate[key] === undefined) {
        delete fieldsToUpdate[key];
      }
    });

    const user = await User.findByIdAndUpdate(
      req.user.id,
      fieldsToUpdate,
      {
        new: true,
        runValidators: true
      }
    );

    res.status(200).json({
      success: true,
      user
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Update user preferences
// @route   PUT /api/users/preferences
// @access  Private
router.put('/preferences', protect, [
  body('emailNotifications').optional().isBoolean().withMessage('Email notifications must be boolean'),
  body('newsletter').optional().isBoolean().withMessage('Newsletter preference must be boolean'),
  body('language').optional().isIn(['en', 'es', 'fr', 'de']).withMessage('Invalid language')
], handleValidationErrors, async (req, res, next) => {
  try {
    const fieldsToUpdate = {
      'preferences.emailNotifications': req.body.emailNotifications,
      'preferences.newsletter': req.body.newsletter,
      'preferences.language': req.body.language
    };

    // Remove undefined fields
    Object.keys(fieldsToUpdate).forEach(key => {
      if (fieldsToUpdate[key] === undefined) {
        delete fieldsToUpdate[key];
      }
    });

    const user = await User.findByIdAndUpdate(
      req.user.id,
      fieldsToUpdate,
      {
        new: true,
        runValidators: true
      }
    );

    res.status(200).json({
      success: true,
      user
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Get user's analyses
// @route   GET /api/users/analyses
// @access  Private
router.get('/analyses', protect, async (req, res, next) => {
  try {
    const Analysis = require('../models/Analysis');
    
    const analyses = await Analysis.find({ createdBy: req.user.id })
      .populate('files', 'filename originalName')
      .sort({ createdAt: -1 })
      .limit(20);

    res.status(200).json({
      success: true,
      count: analyses.length,
      analyses
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Get user's files
// @route   GET /api/users/files
// @access  Private
router.get('/files', protect, async (req, res, next) => {
  try {
    const File = require('../models/File');
    
    const files = await File.find({ uploadedBy: req.user.id })
      .sort({ createdAt: -1 })
      .limit(50);

    res.status(200).json({
      success: true,
      count: files.length,
      files
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Delete user account
// @route   DELETE /api/users/account
// @access  Private
router.delete('/account', protect, async (req, res, next) => {
  try {
    const File = require('../models/File');
    const Analysis = require('../models/Analysis');
    
    // Delete user's files and analyses
    await File.deleteMany({ uploadedBy: req.user.id });
    await Analysis.deleteMany({ createdBy: req.user.id });
    
    // Delete user account
    await User.findByIdAndDelete(req.user.id);

    res.status(200).json({
      success: true,
      message: 'Account deleted successfully'
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Get all users (Admin only)
// @route   GET /api/users
// @access  Private/Admin
router.get('/', protect, authorize('admin'), async (req, res, next) => {
  try {
    const users = await User.find()
      .select('-password')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: users.length,
      users
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Get single user (Admin only)
// @route   GET /api/users/:id
// @access  Private/Admin
router.get('/:id', protect, authorize('admin'), async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.status(200).json({
      success: true,
      user
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
