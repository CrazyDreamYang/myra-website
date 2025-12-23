const express = require('express');
const Newsletter = require('../models/Newsletter');
const { handleValidationErrors, validateNewsletter } = require('../middleware/validation');
const { sendNewsletterEmail } = require('../utils/email');

const router = express.Router();

// @desc    Subscribe to newsletter
// @route   POST /api/newsletter/subscribe
// @access  Public
router.post('/subscribe', validateNewsletter, handleValidationErrors, async (req, res, next) => {
  try {
    const { email, preferences } = req.body;

    // Check if email already exists
    const existingSubscription = await Newsletter.findOne({ email });

    if (existingSubscription) {
      if (existingSubscription.status === 'subscribed') {
        return res.status(400).json({
          success: false,
          message: 'Email is already subscribed to newsletter'
        });
      } else if (existingSubscription.status === 'unsubscribed') {
        // Resubscribe
        await existingSubscription.resubscribe();
        return res.status(200).json({
          success: true,
          message: 'Successfully resubscribed to newsletter'
        });
      }
    }

    // Create new subscription
    const subscription = await Newsletter.create({
      email,
      preferences: preferences || {},
      metadata: {
        ipAddress: req.ip,
        userAgent: req.get('User-Agent'),
        referrer: req.get('Referer')
      }
    });

    // Send welcome email
    try {
      await sendNewsletterEmail(email, 'welcome', {
        unsubscribeUrl: `${process.env.CLIENT_URL}/unsubscribe?token=${subscription.verification.verificationToken}`
      });
    } catch (emailError) {
      console.error('Error sending welcome email:', emailError);
    }

    res.status(201).json({
      success: true,
      message: 'Successfully subscribed to newsletter'
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Unsubscribe from newsletter
// @route   POST /api/newsletter/unsubscribe
// @access  Public
router.post('/unsubscribe', validateNewsletter, handleValidationErrors, async (req, res, next) => {
  try {
    const { email } = req.body;

    const subscription = await Newsletter.findOne({ email });

    if (!subscription) {
      return res.status(404).json({
        success: false,
        message: 'Email not found in newsletter subscriptions'
      });
    }

    if (subscription.status === 'unsubscribed') {
      return res.status(400).json({
        success: false,
        message: 'Email is already unsubscribed'
      });
    }

    await subscription.unsubscribe();

    res.status(200).json({
      success: true,
      message: 'Successfully unsubscribed from newsletter'
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Verify newsletter subscription
// @route   GET /api/newsletter/verify/:token
// @access  Public
router.get('/verify/:token', async (req, res, next) => {
  try {
    const subscription = await Newsletter.findOne({
      'verification.verificationToken': req.params.token,
      'verification.verificationExpires': { $gt: Date.now() }
    });

    if (!subscription) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired verification token'
      });
    }

    await subscription.verify();

    res.status(200).json({
      success: true,
      message: 'Email verified successfully'
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Update newsletter preferences
// @route   PUT /api/newsletter/preferences
// @access  Public
router.put('/preferences', validateNewsletter, [
  require('express-validator').body('frequency').optional().isIn(['weekly', 'monthly', 'quarterly']).withMessage('Invalid frequency'),
  require('express-validator').body('categories').optional().isArray().withMessage('Categories must be an array')
], handleValidationErrors, async (req, res, next) => {
  try {
    const { email, frequency, categories } = req.body;

    const subscription = await Newsletter.findOne({ email });

    if (!subscription) {
      return res.status(404).json({
        success: false,
        message: 'Email not found in newsletter subscriptions'
      });
    }

    subscription.preferences.frequency = frequency || subscription.preferences.frequency;
    subscription.preferences.categories = categories || subscription.preferences.categories;

    await subscription.save();

    res.status(200).json({
      success: true,
      message: 'Preferences updated successfully'
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Get newsletter statistics (Admin only)
// @route   GET /api/newsletter/stats
// @access  Private/Admin
router.get('/stats', async (req, res, next) => {
  try {
    const totalSubscribers = await Newsletter.countDocuments({ status: 'subscribed' });
    const totalUnsubscribed = await Newsletter.countDocuments({ status: 'unsubscribed' });
    const verifiedSubscribers = await Newsletter.countDocuments({ 
      status: 'subscribed',
      'verification.isVerified': true
    });

    const recentSubscriptions = await Newsletter.find({ status: 'subscribed' })
      .sort({ createdAt: -1 })
      .limit(10)
      .select('email createdAt');

    res.status(200).json({
      success: true,
      stats: {
        totalSubscribers,
        totalUnsubscribed,
        verifiedSubscribers,
        recentSubscriptions
      }
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
