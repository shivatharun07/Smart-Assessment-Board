const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config();

async function testAuth() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Test admin login
    const email = 'admin@smartboard.com';
    const password = 'admin123';

    console.log('\n🔍 Testing admin login...');
    console.log('Email:', email);
    console.log('Password:', password);

    // Find user
    const user = await mongoose.connection.db.collection('users').findOne({ 
      email, 
      isActive: true 
    });

    if (!user) {
      console.log('❌ User not found');
      return;
    }

    console.log('✅ User found:', user.email);
    console.log('✅ User role:', user.role);
    console.log('✅ User active:', user.isActive);

    // Check password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    console.log('✅ Password valid:', isPasswordValid);

    if (!isPasswordValid) {
      console.log('❌ Invalid password');
      return;
    }

    // Generate JWT token
    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRE }
    );

    console.log('✅ JWT token generated:', token.substring(0, 50) + '...');
    console.log('\n🎉 Login test successful!');

    // Test student login
    console.log('\n🔍 Testing student login...');
    const studentEmail = 'student@smartboard.com';
    const studentPassword = 'student123';

    const student = await mongoose.connection.db.collection('users').findOne({ 
      email: studentEmail, 
      isActive: true 
    });

    if (!student) {
      console.log('❌ Student not found');
      return;
    }

    const isStudentPasswordValid = await bcrypt.compare(studentPassword, student.password);
    console.log('✅ Student password valid:', isStudentPasswordValid);

    if (isStudentPasswordValid) {
      const studentToken = jwt.sign(
        { id: student._id, role: student.role },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRE }
      );
      console.log('✅ Student JWT token generated:', studentToken.substring(0, 50) + '...');
      console.log('\n🎉 Both login tests successful!');
    }

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await mongoose.disconnect();
    console.log('\n📴 Disconnected from MongoDB');
  }
}

testAuth();
