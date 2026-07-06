import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { useAuth } from './context/AuthContext';

// Components
import Layout from './components/Layout';
import Login from './pages/Login';
import Register from './pages/Register';
import LoadingSpinner from './components/LoadingSpinner';

// Pages
import AdminDashboard from './pages/Admin/Dashboard';
import StudentDashboard from './pages/Student/Dashboard';
import ExamList from './pages/ExamList';
import CreateExam from './pages/CreateExam';
import ExamDetails from './pages/ExamDetails';
import TakeExam from './pages/TakeExam';
import Results from './pages/Results';
import ResultDetails from './pages/ResultDetails';
import Leaderboard from './pages/Student/Leaderboard';
import Profile from './pages/Profile';
import NotFound from './pages/NotFound';

// Protected Route Component
const ProtectedRoute: React.FC<{ children: React.ReactNode; role?: 'admin' | 'student' }> = ({ 
  children, 
  role 
}) => {
  const { isAuthenticated, isLoading, user } = useAuth();

  if (isLoading) {
    return <LoadingSpinner />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (role && user?.role !== role) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};

// Public Route Component (redirect if authenticated)
const PublicRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <LoadingSpinner />;
  }

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};

// App Content Component
const AppContent: React.FC = () => {
  const { user } = useAuth();

  return (
    <Router>
      <Routes>
        {/* Public Routes */}
        <Route
          path="/login"
          element={
            <PublicRoute>
              <Login />
            </PublicRoute>
          }
        />
        <Route
          path="/register"
          element={
            <PublicRoute>
              <Register />
            </PublicRoute>
          }
        />

        {/* Protected Routes */}
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }
        >
          {/* Default route based on user role */}
          <Route
            index
            element={
              user?.role === 'admin' ? (
                <Navigate to="/admin/dashboard" replace />
              ) : (
                <Navigate to="/student/dashboard" replace />
              )
            }
          />

          {/* Admin Routes */}
          <Route
            path="admin/dashboard"
            element={
              <ProtectedRoute role="admin">
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="admin/exams"
            element={
              <ProtectedRoute role="admin">
                <ExamList />
              </ProtectedRoute>
            }
          />
          <Route
            path="admin/exams/create"
            element={
              <ProtectedRoute role="admin">
                <CreateExam />
              </ProtectedRoute>
            }
          />
          <Route
            path="admin/exams/:id/edit"
            element={
              <ProtectedRoute role="admin">
                <CreateExam />
              </ProtectedRoute>
            }
          />
          <Route
            path="admin/exams/:id"
            element={
              <ProtectedRoute role="admin">
                <ExamDetails />
              </ProtectedRoute>
            }
          />
          <Route
            path="admin/results"
            element={
              <ProtectedRoute role="admin">
                <Results />
              </ProtectedRoute>
            }
          />
          <Route
            path="admin/results/:id"
            element={
              <ProtectedRoute role="admin">
                <ResultDetails />
              </ProtectedRoute>
            }
          />

          {/* Student Routes */}
          <Route
            path="student/dashboard"
            element={
              <ProtectedRoute role="student">
                <StudentDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="student/exams"
            element={
              <ProtectedRoute role="student">
                <ExamList />
              </ProtectedRoute>
            }
          />
          <Route
            path="student/exams/:id"
            element={
              <ProtectedRoute role="student">
                <ExamDetails />
              </ProtectedRoute>
            }
          />
          <Route
            path="student/exams/:id/take"
            element={
              <ProtectedRoute role="student">
                <TakeExam />
              </ProtectedRoute>
            }
          />
          <Route
            path="student/results"
            element={
              <ProtectedRoute role="student">
                <Results />
              </ProtectedRoute>
            }
          />
          <Route
            path="student/results/:id"
            element={
              <ProtectedRoute role="student">
                <ResultDetails />
              </ProtectedRoute>
            }
          />

          <Route
            path="student/leaderboard"
            element={
              <ProtectedRoute role="student">
                <Leaderboard />
              </ProtectedRoute>
            }
          />

          {/* Common Routes */}
          <Route
            path="profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />
        </Route>

        {/* 404 Route */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Router>
  );
};

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <div className="min-h-screen">
          <AppContent />
        </div>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
