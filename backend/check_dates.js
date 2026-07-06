const mongoose = require('mongoose');

mongoose.connect('mongodb://127.0.0.1:27017/smart-board-exam').then(async () => {
  console.log('Connected to DB');
  
  const Exam = require('./models/Exam');
  const exams = await Exam.find({});
  
  exams.forEach(exam => {
    console.log(`Exam: ${exam.title}, Status: ${exam.status}`);
    console.log(`  StartTime: ${exam.startTime}`);
    console.log(`  EndTime: ${exam.endTime}`);
    const now = new Date();
    console.log(`  CurrentTime: ${now}`);
    console.log(`  Is Active: ${exam.startTime <= now && exam.endTime >= now}`);
    console.log(`  Is Upcoming: ${exam.startTime > now}`);
  });
  
  mongoose.connection.close();
}).catch(err => {
  console.error(err);
});
