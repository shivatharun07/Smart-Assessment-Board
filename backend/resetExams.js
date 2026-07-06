const mongoose = require('mongoose');
require('dotenv').config();

async function resetExams() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Drop the exams collection to reset schema
    await mongoose.connection.db.collection('exams').drop();
    console.log('🗑️  Dropped exams collection');

    console.log('✅ Exams collection reset successfully');
    
  } catch (error) {
    if (error.message.includes('ns not found')) {
      console.log('ℹ️  Exams collection does not exist, no need to drop');
    } else {
      console.error('❌ Error resetting exams:', error);
    }
  } finally {
    await mongoose.disconnect();
    console.log('📴 Disconnected from MongoDB');
  }
}

resetExams();
