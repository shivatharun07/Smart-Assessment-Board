const mongoose = require('mongoose');
const path = require('path');
const Result = require(path.join(__dirname, './models/Result'));
const User = require(path.join(__dirname, './models/User')); 

const URI = 'mongodb://127.0.0.1:27017/smart-board-exam';

async function checkResults() {
  try {
    await mongoose.connect(URI);
    console.log('Connected to DB');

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
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'studentInfo'
        }
      },
      {
        $unwind: '$studentInfo'
      }
    ]);
    console.log('Aggregation result (with lookup and unwind):', JSON.stringify(leaderboardData, null, 2));

    await mongoose.connection.close();
  } catch (error) {
    console.error('Error:', error);
  }
}

checkResults();
