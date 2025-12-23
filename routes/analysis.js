const express = require('express');
const Analysis = require('../models/Analysis');
const File = require('../models/File');
const { protect, checkOwnership } = require('../middleware/auth');
const { handleValidationErrors, validateAnalysis } = require('../middleware/validation');
const { runAnalysis } = require('../utils/aiProcessor');

const router = express.Router();

// @desc    Create new analysis
// @route   POST /api/analysis/run
// @access  Private
router.post('/run', protect, validateAnalysis, handleValidationErrors, async (req, res, next) => {
  try {
    const { title, description, researchQuestion, files, type, settings } = req.body;

    // Verify all files belong to the user
    const userFiles = await File.find({
      _id: { $in: files },
      uploadedBy: req.user.id,
      status: 'processed'
    });

    if (userFiles.length !== files.length) {
      return res.status(400).json({
        success: false,
        message: 'Some files are not available or not processed yet'
      });
    }

    // Create analysis record
    const analysis = await Analysis.create({
      title,
      description,
      researchQuestion,
      files,
      createdBy: req.user.id,
      type,
      settings: settings || {},
      status: 'pending'
    });

    // Start analysis asynchronously
    runAnalysis(analysis._id).catch(error => {
      console.error(`Error running analysis ${analysis._id}:`, error);
    });

    res.status(201).json({
      success: true,
      message: 'Analysis started successfully',
      analysis
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Get all user's analyses
// @route   GET /api/analysis
// @access  Private
router.get('/', protect, async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const analyses = await Analysis.find({ createdBy: req.user.id })
      .populate('files', 'filename originalName')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Analysis.countDocuments({ createdBy: req.user.id });

    res.status(200).json({
      success: true,
      count: analyses.length,
      total,
      page,
      pages: Math.ceil(total / limit),
      analyses
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Get single analysis
// @route   GET /api/analysis/:id
// @access  Private
router.get('/:id', protect, checkOwnership(Analysis), async (req, res, next) => {
  try {
    const analysis = await Analysis.findById(req.params.id)
      .populate('files', 'filename originalName')
      .populate('createdBy', 'name email');

    res.status(200).json({
      success: true,
      analysis
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Update analysis
// @route   PUT /api/analysis/:id
// @access  Private
router.put('/:id', protect, checkOwnership(Analysis), [
  require('express-validator').body('title').optional().trim().isLength({ min: 5, max: 200 }).withMessage('Title must be between 5 and 200 characters'),
  require('express-validator').body('description').optional().trim().isLength({ max: 1000 }).withMessage('Description cannot be more than 1000 characters'),
  require('express-validator').body('isPublic').optional().isBoolean().withMessage('isPublic must be boolean'),
  require('express-validator').body('tags').optional().isArray().withMessage('Tags must be an array')
], handleValidationErrors, async (req, res, next) => {
  try {
    const analysis = await Analysis.findByIdAndUpdate(
      req.params.id,
      {
        title: req.body.title,
        description: req.body.description,
        isPublic: req.body.isPublic,
        tags: req.body.tags
      },
      {
        new: true,
        runValidators: true
      }
    ).populate('files', 'filename originalName');

    res.status(200).json({
      success: true,
      analysis
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Delete analysis
// @route   DELETE /api/analysis/:id
// @access  Private
router.delete('/:id', protect, checkOwnership(Analysis), async (req, res, next) => {
  try {
    await Analysis.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Analysis deleted successfully'
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Get analysis results
// @route   GET /api/analysis/:id/results
// @access  Private
router.get('/:id/results', protect, checkOwnership(Analysis), async (req, res, next) => {
  try {
    const analysis = await Analysis.findById(req.params.id);

    if (analysis.status !== 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Analysis is not completed yet',
        status: analysis.status
      });
    }

    // Increment views
    await analysis.incrementViews();

    res.status(200).json({
      success: true,
      results: analysis.results,
      processingInfo: analysis.processingInfo
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Download analysis report
// @route   GET /api/analysis/:id/download
// @access  Private
router.get('/:id/download', protect, checkOwnership(Analysis), async (req, res, next) => {
  try {
    const analysis = await Analysis.findById(req.params.id);

    if (analysis.status !== 'completed' || !analysis.results.report) {
      return res.status(400).json({
        success: false,
        message: 'Analysis report is not available'
      });
    }

    // Increment downloads
    await analysis.incrementDownloads();

    const filename = `${analysis.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_report.txt`;
    
    res.setHeader('Content-Type', 'text/plain');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(analysis.results.report);
  } catch (error) {
    next(error);
  }
});

// @desc    Get public analyses
// @route   GET /api/analysis/public
// @access  Public
router.get('/public', async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const analyses = await Analysis.find({ 
      isPublic: true,
      status: 'completed'
    })
      .populate('files', 'filename originalName')
      .populate('createdBy', 'name')
      .select('-results.report') // Don't include full report in public listing
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Analysis.countDocuments({ 
      isPublic: true,
      status: 'completed'
    });

    res.status(200).json({
      success: true,
      count: analyses.length,
      total,
      page,
      pages: Math.ceil(total / limit),
      analyses
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Retry failed analysis
// @route   POST /api/analysis/:id/retry
// @access  Private
router.post('/:id/retry', protect, checkOwnership(Analysis), async (req, res, next) => {
  try {
    const analysis = await Analysis.findById(req.params.id);

    if (analysis.status !== 'failed') {
      return res.status(400).json({
        success: false,
        message: 'Analysis is not in failed state'
      });
    }

    // Reset analysis status
    analysis.status = 'pending';
    analysis.results = {};
    analysis.processingInfo = {};
    await analysis.save();

    // Start analysis again
    runAnalysis(analysis._id).catch(error => {
      console.error(`Error retrying analysis ${analysis._id}:`, error);
    });

    res.status(200).json({
      success: true,
      message: 'Analysis retry started',
      analysis
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
