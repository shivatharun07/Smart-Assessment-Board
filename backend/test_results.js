const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

mongoose.connect('mongodb://localhost:27017/smart-board-exam').then(async () => {
  const User = require('./models/User');
  const student = await User.findOne({ role: 'student' });
  
  const token = jwt.sign({ id: student._id, role: student.role }, 'your-super-secret-jwt-key-change-this-in-production', {
    expiresIn: '1h'
  });
  
  const axios = require('axios');
  try {
    const fs = require('fs');
    const res = await axios.get(`http://localhost:5000/api/results/student/${student._id}?limit=100`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    fs.writeFileSync('results_dump.json', JSON.stringify(res.data, null, 2));
    console.log('Results written to results_dump.json');
  } catch (err) {
    console.log('Error:', err.response ? err.response.data : err.message);
  }
  
  mongoose.connection.close();
}).catch(err => {
  console.error(err);
});
