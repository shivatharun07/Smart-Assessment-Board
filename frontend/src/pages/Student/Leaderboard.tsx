import React, { useState, useEffect } from 'react';
import { TrophyIcon, StarIcon, AcademicCapIcon } from '@heroicons/react/24/outline';
import { motion } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
import { apiService } from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner';

interface LeaderboardUser {
  rank: number;
  _id?: string;
  name: string;
  examsTaken: number;
  avgScore: number;
  points: number;
  avatar?: string;
}

const Leaderboard: React.FC = () => {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<LeaderboardUser[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLeaderboard();
  }, []);

  const fetchLeaderboard = async () => {
    try {
      setLoading(true);
      const response = await apiService.getGlobalLeaderboard({ limit: 20 });
      if (response.success) {
        setUsers(response.data.leaderboard);
      }
    } catch (error) {
      console.error('Error fetching leaderboard:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>;

  if (users.length === 0) {
    return (
      <div className="text-center py-20">
        <TrophyIcon className="h-16 w-16 text-slate-300 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">No Rankings Yet</h2>
        <p className="text-slate-500 dark:text-slate-400 mt-2">Complete some exams to appear on the leaderboard!</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-5xl mx-auto pb-10">
      <div className="text-center">
        <motion.div 
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="inline-block p-3 rounded-2xl bg-warning-50 dark:bg-warning-500/10 mb-4"
        >
          <TrophyIcon className="h-12 w-12 text-warning-600" />
        </motion.div>
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Academic Leaderboard</h1>
        <p className="text-slate-500 dark:text-slate-400 mt-2 text-lg">Celebrating our top-performing students</p>
      </div>

      {/* Top 3 Podium */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end pb-8">
        {/* Silver */}
        {users[1] && (
          <motion.div 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="card text-center order-2 md:order-1 border-t-4 border-slate-300"
          >
            <div className="relative inline-block mb-4">
              <div className="w-20 h-20 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center mx-auto text-2xl font-bold text-slate-400 dark:text-slate-300">
                {users[1].name[0]}
              </div>
              <div className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-slate-400 text-white flex items-center justify-center border-2 border-white dark:border-slate-800 font-bold">2</div>
            </div>
            <h3 className="font-bold text-lg text-slate-900 dark:text-white">{users[1].name}</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">{Math.round(users[1].points)} Points</p>
          </motion.div>
        )}

        {/* Gold */}
        {users[0] && (
          <motion.div 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="card text-center order-1 md:order-2 border-t-4 border-warning-400 py-10 shadow-xl shadow-warning-500/10 scale-105"
          >
            <div className="relative inline-block mb-4">
              <div className="w-24 h-24 rounded-full bg-warning-50 dark:bg-warning-500/10 flex items-center justify-center mx-auto text-3xl font-bold text-warning-600 dark:text-warning-500">
                {users[0].name[0]}
              </div>
              <div className="absolute -bottom-2 -right-2 w-10 h-10 rounded-full bg-warning-400 text-white flex items-center justify-center border-4 border-white dark:border-slate-800 font-bold">1</div>
              <StarIcon className="absolute -top-4 -right-4 h-8 w-8 text-warning-500 animate-pulse" />
            </div>
            <h3 className="font-bold text-xl text-slate-900 dark:text-white">{users[0].name}</h3>
            <p className="text-warning-600 dark:text-warning-400 font-medium">{Math.round(users[0].points)} Points</p>
            <div className="mt-4 inline-flex items-center gap-2 px-3 py-1 bg-warning-100 dark:bg-warning-500/20 text-warning-700 dark:text-warning-400 rounded-full text-sm font-bold">
              <AcademicCapIcon className="h-4 w-4" />
              Top Performer
            </div>
          </motion.div>
        )}

        {/* Bronze */}
        {users[2] && (
          <motion.div 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="card text-center order-3 border-t-4 border-orange-300"
          >
            <div className="relative inline-block mb-4">
              <div className="w-20 h-20 rounded-full bg-orange-50 dark:bg-orange-500/10 flex items-center justify-center mx-auto text-2xl font-bold text-orange-400 dark:text-orange-300">
                {users[2].name[0]}
              </div>
              <div className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-orange-400 text-white flex items-center justify-center border-2 border-white dark:border-slate-800 font-bold">3</div>
            </div>
            <h3 className="font-bold text-lg text-slate-900 dark:text-white">{users[2].name}</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">{Math.round(users[2].points)} Points</p>
          </motion.div>
        )}
      </div>

      {/* Leaderboard Table */}
      <div className="card overflow-hidden !p-0">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-900/50 text-slate-500 dark:text-slate-400 text-sm uppercase font-semibold">
                <th className="px-6 py-4 text-left">Rank</th>
                <th className="px-6 py-4 text-left">Student</th>
                <th className="px-6 py-4 text-center">Exams</th>
                <th className="px-6 py-4 text-center">Avg Score</th>
                <th className="px-6 py-4 text-right">Points</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50">
              {users.map((user: LeaderboardUser, idx: number) => (
                <motion.tr 
                  key={user._id || idx}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: Math.min(idx * 0.05, 1) }}
                  className={`hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors ${
                    (user._id === currentUser?.id || user._id === (currentUser as any)?._id) 
                    ? 'bg-primary-50/50 dark:bg-primary-500/10 ring-1 ring-inset ring-primary-500/20' 
                    : ''
                  }`}
                >
                  <td className="px-6 py-4">
                    <span className={`font-bold ${idx < 3 ? 'text-primary-600' : 'text-slate-400'}`}>#{user.rank}</span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center font-bold text-slate-600 dark:text-slate-300">
                        {user.name[0]}
                      </div>
                      <span className="font-medium text-slate-900 dark:text-white">{user.name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-center text-slate-600 dark:text-slate-400">{user.examsTaken}</td>
                  <td className="px-6 py-4 text-center">
                    <span className="px-2 py-1 rounded-lg bg-success-50 dark:bg-success-500/10 text-success-700 dark:text-success-400 font-bold text-sm">
                      {Math.round(user.avgScore)}%
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right font-bold text-slate-900 dark:text-white">{Math.round(user.points)}</td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Leaderboard;
