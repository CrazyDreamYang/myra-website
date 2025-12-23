const mongoose = require('mongoose');

const analysisSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Analysis title is required'],
    trim: true,
    maxlength: [200, 'Title cannot be more than 200 characters']
  },
  description: {
    type: String,
    trim: true,
    maxlength: [1000, 'Description cannot be more than 1000 characters']
  },
  researchQuestion: {
    type: String,
    required: [true, 'Research question is required'],
    trim: true,
    maxlength: [500, 'Research question cannot be more than 500 characters']
  },
  files: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'File',
    required: true
  }],
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Creator is required']
  },
  status: {
    type: String,
    enum: ['pending', 'processing', 'completed', 'failed'],
    default: 'pending'
  },
  type: {
    type: String,
    enum: ['thematic', 'quantitative', 'comprehensive'],
    required: [true, 'Analysis type is required']
  },
  settings: {
    language: {
      type: String,
      default: 'en'
    },
    outputFormat: {
      type: String,
      enum: ['report', 'summary', 'detailed'],
      default: 'report'
    },
    includeReferences: {
      type: Boolean,
      default: true
    },
    maxWords: {
      type: Number,
      default: 15000,
      min: 1000,
      max: 50000
    }
  },
  results: {
    report: {
      type: String,
      maxlength: [100000, 'Report too large']
    },
    summary: {
      type: String,
      maxlength: [5000, 'Summary too large']
    },
    themes: [{
      name: {
        type: String,
        required: true,
        trim: true
      },
      description: String,
      frequency: Number,
      confidence: Number,
      examples: [String]
    }],
    insights: [{
      type: String,
      trim: true,
      maxlength: [1000, 'Insight too long']
    }],
    recommendations: [{
      type: String,
      trim: true,
      maxlength: [1000, 'Recommendation too long']
    }],
    statistics: {
      totalWords: Number,
      totalFiles: Number,
      processingTime: Number,
      confidenceScore: Number
    }
  },
  processingInfo: {
    startedAt: Date,
    completedAt: Date,
    duration: Number, // in milliseconds
    aiModel: String,
    tokensUsed: Number,
    cost: Number
  },
  isPublic: {
    type: Boolean,
    default: false
  },
  tags: [{
    type: String,
    trim: true,
    maxlength: [50, 'Tag cannot be more than 50 characters']
  }],
  views: {
    type: Number,
    default: 0
  },
  downloads: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

// Indexes for better query performance
analysisSchema.index({ createdBy: 1, createdAt: -1 });
analysisSchema.index({ status: 1 });
analysisSchema.index({ type: 1 });
analysisSchema.index({ isPublic: 1, createdAt: -1 });
analysisSchema.index({ tags: 1 });

// Virtual for analysis URL
analysisSchema.virtual('url').get(function() {
  return `/api/analysis/${this._id}`;
});

// Method to increment views
analysisSchema.methods.incrementViews = function() {
  this.views += 1;
  return this.save();
};

// Method to increment downloads
analysisSchema.methods.incrementDownloads = function() {
  this.downloads += 1;
  return this.save();
};

// Method to check if analysis is completed
analysisSchema.methods.isCompleted = function() {
  return this.status === 'completed' && this.results.report;
};

// Method to get processing duration
analysisSchema.methods.getProcessingDuration = function() {
  if (this.processingInfo.startedAt && this.processingInfo.completedAt) {
    return this.processingInfo.completedAt - this.processingInfo.startedAt;
  }
  return null;
};

module.exports = mongoose.model('Analysis', analysisSchema);
