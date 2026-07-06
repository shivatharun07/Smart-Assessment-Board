const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

mongoose.connect('mongodb://localhost:27017/smart-board-exam').then(async () => {
  console.log('Connected to DB');
  
  const User = require('./models/User');
  const student = await User.findOne({ role: 'student' });
  console.log('Found student:', student ? student.email : 'None');
  
  if (!student) {
    console.log('No student found');
    process.exit(1);
  }
  
  const token = jwt.sign({ id: student._id, role: student.role }, 'your-super-secret-jwt-key-change-this-in-production', {
    expiresIn: '1h'
  });
  
  
  const axios = require('axios');
  try {
    const res = await axios.get('http://localhost:5000/api/exams/active', {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log('Active exams:', res.data.data.exams.length);
    console.log(JSON.stringify(res.data.data.exams, null, 2));
  } catch (err) {
    console.log('Error:', err.response ? err.response.data : err.message);
  }
  
  mongoose.connection.close();
}).catch(err => {
  console.error(err);
});
