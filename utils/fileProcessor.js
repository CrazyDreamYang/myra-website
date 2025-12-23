const fs = require('fs').promises;
const path = require('path');
const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');
const csv = require('csv-parser');
const File = require('../models/File');

// Process uploaded file and extract text content
const processFile = async (fileId) => {
  try {
    const file = await File.findById(fileId);
    if (!file) {
      throw new Error('File not found');
    }

    // Update status to processing
    file.status = 'processing';
    await file.save();

    const filePath = file.path;
    const mimetype = file.mimetype;
    let content = '';
    let metadata = {};

    try {
      // Process different file types
      if (mimetype === 'application/pdf') {
        const dataBuffer = await fs.readFile(filePath);
        const pdfData = await pdfParse(dataBuffer);
        content = pdfData.text;
        metadata = {
          pages: pdfData.numpages,
          wordCount: pdfData.text.split(/\s+/).length,
          language: detectLanguage(content)
        };
      } else if (mimetype === 'text/plain') {
        content = await fs.readFile(filePath, 'utf-8');
        metadata = {
          wordCount: content.split(/\s+/).length,
          language: detectLanguage(content),
          encoding: 'utf-8'
        };
      } else if (mimetype === 'application/msword' || 
                 mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
        const dataBuffer = await fs.readFile(filePath);
        const result = await mammoth.extractRawText({ buffer: dataBuffer });
        content = result.value;
        metadata = {
          wordCount: content.split(/\s+/).length,
          language: detectLanguage(content)
        };
      } else if (mimetype === 'text/csv') {
        const csvContent = await parseCSV(filePath);
        content = csvContent;
        metadata = {
          wordCount: content.split(/\s+/).length,
          language: detectLanguage(content)
        };
      } else {
        throw new Error('Unsupported file type');
      }

      // Update file with processed content
      file.content = content;
      file.metadata = metadata;
      file.status = 'processed';
      await file.save();

      console.log(`File ${fileId} processed successfully`);
    } catch (processingError) {
      console.error(`Error processing file ${fileId}:`, processingError);
      file.status = 'error';
      await file.save();
      throw processingError;
    }
  } catch (error) {
    console.error(`Error in processFile for ${fileId}:`, error);
    throw error;
  }
};

// Parse CSV file and convert to readable text
const parseCSV = async (filePath) => {
  return new Promise((resolve, reject) => {
    const results = [];
    fs.createReadStream(filePath)
      .pipe(csv())
      .on('data', (data) => results.push(data))
      .on('end', () => {
        // Convert CSV data to readable text
        const textContent = results.map(row => 
          Object.entries(row).map(([key, value]) => `${key}: ${value}`).join(', ')
        ).join('\n');
        resolve(textContent);
      })
      .on('error', reject);
  });
};

// Simple language detection (basic implementation)
const detectLanguage = (text) => {
  // This is a basic implementation. In production, you might want to use a proper language detection library
  const sample = text.substring(0, 1000).toLowerCase();
  
  // Check for common English words
  const englishWords = ['the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by'];
  const englishCount = englishWords.reduce((count, word) => {
    return count + (sample.split(word).length - 1);
  }, 0);

  // Check for common Chinese characters
  const chineseChars = /[\u4e00-\u9fff]/g;
  const chineseCount = (sample.match(chineseChars) || []).length;

  // Check for common Spanish words
  const spanishWords = ['el', 'la', 'de', 'que', 'y', 'a', 'en', 'un', 'es', 'se', 'no', 'te', 'lo', 'le'];
  const spanishCount = spanishWords.reduce((count, word) => {
    return count + (sample.split(word).length - 1);
  }, 0);

  if (chineseCount > 10) return 'zh';
  if (spanishCount > englishCount) return 'es';
  return 'en'; // Default to English
};

// Clean up old files
const cleanupOldFiles = async (daysOld = 30) => {
  try {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);

    const oldFiles = await File.find({
      createdAt: { $lt: cutoffDate },
      uploadedBy: { $exists: true }
    });

    for (const file of oldFiles) {
      try {
        // Delete file from disk
        await fs.unlink(file.path);
        
        // Delete file record
        await File.findByIdAndDelete(file._id);
        
        console.log(`Cleaned up old file: ${file.filename}`);
      } catch (error) {
        console.error(`Error cleaning up file ${file._id}:`, error);
      }
    }

    console.log(`Cleaned up ${oldFiles.length} old files`);
  } catch (error) {
    console.error('Error in cleanupOldFiles:', error);
  }
};

// Get file statistics
const getFileStats = async (userId) => {
  try {
    const stats = await File.aggregate([
      { $match: { uploadedBy: userId } },
      {
        $group: {
          _id: null,
          totalFiles: { $sum: 1 },
          totalSize: { $sum: '$size' },
          processedFiles: {
            $sum: { $cond: [{ $eq: ['$status', 'processed'] }, 1, 0] }
          },
          errorFiles: {
            $sum: { $cond: [{ $eq: ['$status', 'error'] }, 1, 0] }
          }
        }
      }
    ]);

    return stats[0] || {
      totalFiles: 0,
      totalSize: 0,
      processedFiles: 0,
      errorFiles: 0
    };
  } catch (error) {
    console.error('Error getting file stats:', error);
    throw error;
  }
};

module.exports = {
  processFile,
  parseCSV,
  detectLanguage,
  cleanupOldFiles,
  getFileStats
};
