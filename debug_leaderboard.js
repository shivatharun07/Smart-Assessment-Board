const mongoose = require('mongoose');
const Result = require('./backend/models/Result');
const User = require('./backend/models/User'); 

const URI = 'mongodb://127.0.0.1:27017/smart-board-exam';

async function checkResults() {
  try {
    await mongoose.connect(URI);
    console.log('Connected to DB');

    const statusCounts = await Result.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);
    console.log('Result Status Counts:', JSON.stringify(statusCounts));

    const totalResults = await Result.countDocuments();
    console.log('Total Results in DB:', totalResults);

    const leaderboardData = await Result.aggregate([
      {
        $match: { status: { $in: ['submitted', 'evaluated'] } }
      },
      {
        $group: {
          _id: '$student',
          examsTaken: { $sum: 1 },
          avgScore: { $avg: '$percentage' },
          totalPoints: { $sum: '$obtainedMarks' }
        }
      }
    ]);
    console.log('Aggregation result (pre-lookup):', JSON.stringify(leaderboardData));

    await mongoose.connection.close();
  } catch (error) {
    console.error('Error:', error);
  }
}

checkResults();
