const cron = require('node-cron');
const { cleanupOldFiles } = require('./utils/fileProcessor');

// Schedule cleanup task to run daily at 2 AM
cron.schedule('0 2 * * *', async () => {
  console.log('Running daily cleanup task...');
  try {
    await cleanupOldFiles(30); // Clean files older than 30 days
    console.log('Daily cleanup completed successfully');
  } catch (error) {
    console.error('Error in daily cleanup:', error);
  }
});

// Schedule health check every 5 minutes
cron.schedule('*/5 * * * *', () => {
  console.log('Health check - Server is running');
});

console.log('Cron jobs scheduled successfully');
