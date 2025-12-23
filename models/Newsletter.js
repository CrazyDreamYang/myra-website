const mongoose = require('mongoose');

const newsletterSchema = new mongoose.Schema({
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    match: [
      /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
      'Please provide a valid email'
    ]
  },
  status: {
    type: String,
    enum: ['subscribed', 'unsubscribed', 'bounced'],
    default: 'subscribed'
  },
  source: {
    type: String,
    enum: ['website', 'api', 'import'],
    default: 'website'
  },
  preferences: {
    frequency: {
      type: String,
      enum: ['weekly', 'monthly', 'quarterly'],
      default: 'weekly'
    },
    categories: [{
      type: String,
      enum: ['research', 'product-updates', 'ai-insights', 'case-studies']
    }]
  },
  metadata: {
    ipAddress: String,
    userAgent: String,
    referrer: String,
    subscribedAt: {
      type: Date,
      default: Date.now
    },
    unsubscribedAt: Date,
    lastEmailSent: Date,
    emailCount: {
      type: Number,
      default: 0
    }
  },
  verification: {
    isVerified: {
      type: Boolean,
      default: false
    },
    verificationToken: String,
    verificationExpires: Date
  }
}, {
  timestamps: true
});

// Indexes for better query performance
newsletterSchema.index({ email: 1 });
newsletterSchema.index({ status: 1 });
newsletterSchema.index({ 'metadata.subscribedAt': -1 });

// Method to unsubscribe
newsletterSchema.methods.unsubscribe = function() {
  this.status = 'unsubscribed';
  this.metadata.unsubscribedAt = new Date();
  return this.save();
};

// Method to resubscribe
newsletterSchema.methods.resubscribe = function() {
  this.status = 'subscribed';
  this.metadata.unsubscribedAt = undefined;
  return this.save();
};

// Method to mark email as sent
newsletterSchema.methods.markEmailSent = function() {
  this.metadata.lastEmailSent = new Date();
  this.metadata.emailCount += 1;
  return this.save();
};

// Method to verify email
newsletterSchema.methods.verify = function() {
  this.verification.isVerified = true;
  this.verification.verificationToken = undefined;
  this.verification.verificationExpires = undefined;
  return this.save();
};

module.exports = mongoose.model('Newsletter', newsletterSchema);
