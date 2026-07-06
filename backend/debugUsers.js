const mongoose = require('mongoose');
require('dotenv').config();

async function debugUsers() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Get all users
    const users = await mongoose.connection.db.collection('users').find({}).toArray();
    
    console.log('\n📋 Users in database:');
    console.log('====================');
    
    if (users.length === 0) {
      console.log('❌ No users found in database');
    } else {
      users.forEach((user, index) => {
        console.log(`\n${index + 1}. Email: ${user.email}`);
        console.log(`   Role: ${user.role}`);
        console.log(`   Active: ${user.isActive}`);
        console.log(`   Has Password: ${user.password ? 'Yes' : 'No'}`);
        console.log(`   Password Hash: ${user.password ? user.password.substring(0, 30) + '...' : 'None'}`);
        console.log(`   Created: ${user.createdAt}`);
      });
    }

    // Test admin login specifically
    const adminUser = await mongoose.connection.db.collection('users').findOne({ 
      email: 'admin@smartboard.com' 
    });
    
    if (adminUser) {
      console.log('\n🔍 Admin User Details:');
      console.log('======================');
      console.log('Found admin user:', !!adminUser);
      console.log('Email:', adminUser.email);
      console.log('Role:', adminUser.role);
      console.log('Active:', adminUser.isActive);
      console.log('Password exists:', !!adminUser.password);
      
      // Test password comparison
      const bcrypt = require('bcryptjs');
      const isMatch = await bcrypt.compare('admin123', adminUser.password);
      console.log('Password comparison (admin123):', isMatch);
    } else {
      console.log('\n❌ Admin user not found!');
    }

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await mongoose.disconnect();
    console.log('\n📴 Disconnected from MongoDB');
  }
}

debugUsers();
