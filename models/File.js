const mongoose = require('mongoose');

const fileSchema = new mongoose.Schema({
  filename: {
    type: String,
    required: [true, 'Filename is required'],
    trim: true
  },
  originalName: {
    type: String,
    required: [true, 'Original filename is required'],
    trim: true
  },
  mimetype: {
    type: String,
    required: [true, 'MIME type is required']
  },
  size: {
    type: Number,
    required: [true, 'File size is required'],
    min: [1, 'File size must be greater than 0']
  },
  path: {
    type: String,
    required: [true, 'File path is required']
  },
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Uploader is required']
  },
  status: {
    type: String,
    enum: ['uploaded', 'processing', 'processed', 'error'],
    default: 'uploaded'
  },
  metadata: {
    pages: Number, // For PDFs
    wordCount: Number, // For text files
    language: String,
    encoding: String
  },
  content: {
    type: String, // Extracted text content
    maxlength: [1000000, 'Content too large'] // 1MB limit for text content
  },
  tags: [{
    type: String,
    trim: true,
    maxlength: [50, 'Tag cannot be more than 50 characters']
  }],
  isPublic: {
    type: Boolean,
    default: false
  },
  analysisCount: {
    type: Number,
    default: 0
  },
  lastAnalyzed: {
    type: Date,
    default: null
  }
}, {
  timestamps: true
});

// Indexes for better query performance
fileSchema.index({ uploadedBy: 1, createdAt: -1 });
fileSchema.index({ status: 1 });
fileSchema.index({ tags: 1 });
fileSchema.index({ mimetype: 1 });

// Virtual for file URL
fileSchema.virtual('url').get(function() {
  return `/api/files/${this._id}/download`;
});

// Method to increment analysis count
fileSchema.methods.incrementAnalysisCount = function() {
  this.analysisCount += 1;
  this.lastAnalyzed = new Date();
  return this.save();
};

// Method to check if file can be analyzed
fileSchema.methods.canBeAnalyzed = function() {
  return this.status === 'processed' && this.content && this.content.length > 0;
};

module.exports = mongoose.model('File', fileSchema);
