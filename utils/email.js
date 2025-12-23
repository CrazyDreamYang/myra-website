const nodemailer = require('nodemailer');

// Create email transporter
const createTransporter = () => {
  return nodemailer.createTransporter({
    host: process.env.EMAIL_HOST,
    port: process.env.EMAIL_PORT,
    secure: false, // true for 465, false for other ports
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    }
  });
};

// Send newsletter email
const sendNewsletterEmail = async (email, type, data = {}) => {
  try {
    const transporter = createTransporter();
    
    let subject, htmlContent;

    switch (type) {
      case 'welcome':
        subject = 'Welcome to MyRA Newsletter!';
        htmlContent = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #2563eb;">Welcome to MyRA!</h2>
            <p>Thank you for subscribing to our newsletter. You'll receive updates about:</p>
            <ul>
              <li>Latest AI research insights</li>
              <li>Product updates and new features</li>
              <li>Case studies and success stories</li>
              <li>Research methodology tips</li>
            </ul>
            <p>If you no longer wish to receive these emails, you can <a href="${data.unsubscribeUrl}">unsubscribe here</a>.</p>
            <p>Best regards,<br>The MyRA Team</p>
          </div>
        `;
        break;

      case 'analysis_complete':
        subject = 'Your MyRA Analysis is Ready!';
        htmlContent = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #2563eb;">Analysis Complete!</h2>
            <p>Your analysis "${data.analysisTitle}" has been completed successfully.</p>
            <p><a href="${data.analysisUrl}" style="background: #2563eb; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">View Results</a></p>
            <p>Best regards,<br>The MyRA Team</p>
          </div>
        `;
        break;

      default:
        throw new Error('Unknown email type');
    }

    const mailOptions = {
      from: `"MyRA" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: subject,
      html: htmlContent
    };

    const result = await transporter.sendMail(mailOptions);
    console.log('Email sent successfully:', result.messageId);
    return result;
  } catch (error) {
    console.error('Error sending email:', error);
    throw error;
  }
};

// Send analysis completion notification
const sendAnalysisNotification = async (userId, analysisId) => {
  try {
    const User = require('../models/User');
    const Analysis = require('../models/Analysis');
    
    const user = await User.findById(userId);
    const analysis = await Analysis.findById(analysisId);

    if (!user || !user.preferences.emailNotifications) {
      return;
    }

    const analysisUrl = `${process.env.CLIENT_URL}/analysis/${analysisId}`;
    
    await sendNewsletterEmail(user.email, 'analysis_complete', {
      analysisTitle: analysis.title,
      analysisUrl: analysisUrl
    });
  } catch (error) {
    console.error('Error sending analysis notification:', error);
  }
};

// Send bulk newsletter
const sendBulkNewsletter = async (subject, content, filters = {}) => {
  try {
    const Newsletter = require('../models/Newsletter');
    const transporter = createTransporter();
    
    // Get subscribers based on filters
    const query = { status: 'subscribed', ...filters };
    const subscribers = await Newsletter.find(query);

    const results = [];
    
    for (const subscriber of subscribers) {
      try {
        const mailOptions = {
          from: `"MyRA" <${process.env.EMAIL_USER}>`,
          to: subscriber.email,
          subject: subject,
          html: content
        };

        const result = await transporter.sendMail(mailOptions);
        results.push({ email: subscriber.email, success: true, messageId: result.messageId });
        
        // Mark email as sent
        await subscriber.markEmailSent();
        
        // Add delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 100));
      } catch (error) {
        results.push({ email: subscriber.email, success: false, error: error.message });
      }
    }

    console.log(`Bulk newsletter sent to ${subscribers.length} subscribers`);
    return results;
  } catch (error) {
    console.error('Error sending bulk newsletter:', error);
    throw error;
  }
};

// Send password reset email
const sendPasswordResetEmail = async (email, resetToken) => {
  try {
    const transporter = createTransporter();
    
    const resetUrl = `${process.env.CLIENT_URL}/reset-password?token=${resetToken}`;
    
    const mailOptions = {
      from: `"MyRA" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: 'Password Reset Request - MyRA',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #2563eb;">Password Reset Request</h2>
          <p>You have requested to reset your password for your MyRA account.</p>
          <p>Click the button below to reset your password:</p>
          <p><a href="${resetUrl}" style="background: #2563eb; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Reset Password</a></p>
          <p>This link will expire in 1 hour.</p>
          <p>If you didn't request this password reset, please ignore this email.</p>
          <p>Best regards,<br>The MyRA Team</p>
        </div>
      `
    };

    const result = await transporter.sendMail(mailOptions);
    console.log('Password reset email sent:', result.messageId);
    return result;
  } catch (error) {
    console.error('Error sending password reset email:', error);
    throw error;
  }
};

module.exports = {
  sendNewsletterEmail,
  sendAnalysisNotification,
  sendBulkNewsletter,
  sendPasswordResetEmail
};
