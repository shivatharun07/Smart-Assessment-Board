const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

// Import models
const User = require('./models/User');

// Demo accounts
const demoAccounts = [
  {
    firstName: 'Admin',
    lastName: 'User',
    email: 'admin@smartboard.com',
    password: 'admin123',
    role: 'admin',
    isActive: true
  },
  {
    firstName: 'Student',
    lastName: 'User',
    email: 'student@smartboard.com',
    password: 'student123',
    role: 'student',
    isActive: true,
    studentId: 'ST001',
    department: 'Computer Science',
    semester: 1
  }
];

async function seedDatabase() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Clear existing demo accounts
    await User.deleteMany({ 
      email: { $in: demoAccounts.map(acc => acc.email) }
    });
    console.log('🗑️  Cleared existing demo accounts');

    // Create demo accounts using direct MongoDB insertion
    for (const account of demoAccounts) {
      // Hash password manually
      const hashedPassword = await bcrypt.hash(account.password, 12);
      
      // Insert directly into MongoDB collection
      await mongoose.connection.db.collection('users').insertOne({
        ...account,
        password: hashedPassword,
        createdAt: new Date(),
        updatedAt: new Date()
      });
      
      console.log(`✅ Created ${account.role} account: ${account.email}`);
    }

    console.log('\n🎉 Demo accounts created successfully!');
    console.log('\nLogin Credentials:');
    console.log('-------------------');
    console.log('Admin Account:');
    console.log('  Email: admin@smartboard.com');
    console.log('  Password: admin123');
    console.log('\nStudent Account:');
    console.log('  Email: student@smartboard.com');
    console.log('  Password: student123');

  } catch (error) {
    console.error('❌ Error seeding database:', error);
  } finally {
    await mongoose.disconnect();
    console.log('📴 Disconnected from MongoDB');
  }
}

// Run the seed function
seedDatabase();
