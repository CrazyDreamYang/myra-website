const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;
const File = require('../models/File');
const { protect, checkOwnership } = require('../middleware/auth');
const { handleValidationErrors } = require('../middleware/validation');
const { processFile } = require('../utils/fileProcessor');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const uploadPath = process.env.UPLOAD_PATH || './uploads';
    try {
      await fs.mkdir(uploadPath, { recursive: true });
      cb(null, uploadPath);
    } catch (error) {
      cb(error);
    }
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const fileFilter = (req, file, cb) => {
  // Allow common document formats
  const allowedTypes = [
    'application/pdf',
    'text/plain',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/csv',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  ];

  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only PDF, DOC, DOCX, TXT, CSV, and XLS files are allowed.'), false);
  }
};

const upload = multer({
  storage: storage,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024 // 10MB default
  },
  fileFilter: fileFilter
});

// @desc    Upload files
// @route   POST /api/files/upload
// @access  Private
router.post('/upload', protect, upload.array('files', 10), async (req, res, next) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No files uploaded'
      });
    }

    const uploadedFiles = [];

    for (const file of req.files) {
      // Create file record in database
      const fileRecord = await File.create({
        filename: file.filename,
        originalName: file.originalname,
        mimetype: file.mimetype,
        size: file.size,
        path: file.path,
        uploadedBy: req.user.id,
        status: 'uploaded'
      });

      // Process file asynchronously
      processFile(fileRecord._id).catch(error => {
        console.error(`Error processing file ${fileRecord._id}:`, error);
      });

      uploadedFiles.push(fileRecord);
    }

    res.status(201).json({
      success: true,
      message: 'Files uploaded successfully',
      files: uploadedFiles
    });
  } catch (error) {
    // Clean up uploaded files if database operation fails
    if (req.files) {
      for (const file of req.files) {
        try {
          await fs.unlink(file.path);
        } catch (unlinkError) {
          console.error('Error cleaning up file:', unlinkError);
        }
      }
    }
    next(error);
  }
});

// @desc    Get all user's files
// @route   GET /api/files
// @access  Private
router.get('/', protect, async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const files = await File.find({ uploadedBy: req.user.id })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await File.countDocuments({ uploadedBy: req.user.id });

    res.status(200).json({
      success: true,
      count: files.length,
      total,
      page,
      pages: Math.ceil(total / limit),
      files
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Get single file
// @route   GET /api/files/:id
// @access  Private
router.get('/:id', protect, checkOwnership(File), async (req, res, next) => {
  try {
    res.status(200).json({
      success: true,
      file: req.resource
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Download file
// @route   GET /api/files/:id/download
// @access  Private
router.get('/:id/download', protect, checkOwnership(File), async (req, res, next) => {
  try {
    const file = req.resource;
    
    if (!await fs.access(file.path).then(() => true).catch(() => false)) {
      return res.status(404).json({
        success: false,
        message: 'File not found on disk'
      });
    }

    res.download(file.path, file.originalName);
  } catch (error) {
    next(error);
  }
});

// @desc    Update file metadata
// @route   PUT /api/files/:id
// @access  Private
router.put('/:id', protect, checkOwnership(File), [
  require('express-validator').body('tags').optional().isArray().withMessage('Tags must be an array'),
  require('express-validator').body('isPublic').optional().isBoolean().withMessage('isPublic must be boolean')
], handleValidationErrors, async (req, res, next) => {
  try {
    const file = await File.findByIdAndUpdate(
      req.params.id,
      {
        tags: req.body.tags,
        isPublic: req.body.isPublic
      },
      {
        new: true,
        runValidators: true
      }
    );

    res.status(200).json({
      success: true,
      file
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Delete file
// @route   DELETE /api/files/:id
// @access  Private
router.delete('/:id', protect, checkOwnership(File), async (req, res, next) => {
  try {
    const file = req.resource;

    // Delete file from disk
    try {
      await fs.unlink(file.path);
    } catch (unlinkError) {
      console.error('Error deleting file from disk:', unlinkError);
    }

    // Delete file record from database
    await File.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: 'File deleted successfully'
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Get file content (for analysis)
// @route   GET /api/files/:id/content
// @access  Private
router.get('/:id/content', protect, checkOwnership(File), async (req, res, next) => {
  try {
    const file = req.resource;

    if (file.status !== 'processed' || !file.content) {
      return res.status(400).json({
        success: false,
        message: 'File is not processed yet or has no content'
      });
    }

    res.status(200).json({
      success: true,
      content: file.content,
      metadata: file.metadata
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
