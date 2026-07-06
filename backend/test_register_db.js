const mongoose = require('mongoose');
require('dotenv').config();
const User = require('./models/User');

async function testMongoose() {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/smart-board-exam');
  
  try {
    const user = new User({
      firstName: 'Test',
      lastName: 'User',
      email: 'test' + Date.now() + '@example.com',
      password: 'Password123!',
      studentId: 'ST' + Date.now(),
      department: 'Computer Science',
      semester: 1,
      role: 'student'
    });

    await user.save();
    console.log('Saved successfully');
  } catch (err) {
    console.error('Mongoose Error:', err);
  } finally {
    process.exit(0);
  }
}

testMongoose();
