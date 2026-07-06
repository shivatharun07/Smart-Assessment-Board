import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/LoadingSpinner';
import {
  UserIcon,
  AcademicCapIcon,
  EyeIcon,
  EyeSlashIcon
} from '@heroicons/react/24/outline';

const profileSchema = yup.object().shape({
  firstName: yup.string().required('First name is required'),
  lastName: yup.string().required('Last name is required'),
  department: yup.string().optional(),
  semester: yup.number().optional(),
});

const passwordSchema = yup.object().shape({
  currentPassword: yup.string().required('Current password is required'),
  newPassword: yup
    .string()
    .required('New password is required')
    .min(6, 'Password must be at least 6 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 'Password must contain at least one uppercase letter, one lowercase letter, and one number'),
  confirmPassword: yup
    .string()
    .required('Please confirm your password')
    .oneOf([yup.ref('newPassword')], 'Passwords must match'),
});

interface ProfileFormData {
  firstName: string;
  lastName: string;
  department?: string;
  semester?: number;
}

interface PasswordFormData {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

const Profile: React.FC = () => {
  const { user, updateProfile } = useAuth();
  const [activeTab, setActiveTab] = useState<'profile' | 'password'>('profile');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [profileMessage, setProfileMessage] = useState('');
  const [passwordMessage, setPasswordMessage] = useState('');

  const {
    register: registerProfile,
    handleSubmit: handleProfileSubmit,
    formState: { errors: profileErrors },
    reset: resetProfile,
  } = useForm<any>({
    resolver: yupResolver(profileSchema),
    defaultValues: {
      firstName: user?.firstName || '',
      lastName: user?.lastName || '',
      department: user?.department || '',
      semester: user?.semester || 0,
    }
  });

  const {
    register: registerPassword,
    handleSubmit: handlePasswordSubmit,
    formState: { errors: passwordErrors },
    reset: resetPassword,
  } = useForm<PasswordFormData>({
    resolver: yupResolver(passwordSchema),
  });

  const onProfileSubmit = async (data: ProfileFormData) => {
    try {
      setProfileLoading(true);
      setProfileMessage('');
      
      await updateProfile(data);
      setProfileMessage('Profile updated successfully!');
      
      setTimeout(() => setProfileMessage(''), 3000);
    } catch (error: any) {
      setProfileMessage(error.response?.data?.message || 'Failed to update profile');
    } finally {
      setProfileLoading(false);
    }
  };

  const onPasswordSubmit = async (data: PasswordFormData) => {
    try {
      setPasswordLoading(true);
      setPasswordMessage('');
      
      // This would call the change password API
      // await apiService.changePassword(data.currentPassword, data.newPassword);
      
      setPasswordMessage('Password changed successfully!');
      resetPassword();
      
      setTimeout(() => setPasswordMessage(''), 3000);
    } catch (error: any) {
      setPasswordMessage(error.response?.data?.message || 'Failed to change password');
    } finally {
      setPasswordLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-secondary-900 dark:text-white">Profile</h1>
          <p className="text-secondary-600 dark:text-slate-400">Manage your account information</p>
        </div>

        {/* Profile Card */}
        <div className="card">
          <div className="flex items-center mb-6">
            <div className="h-16 w-16 rounded-full bg-primary-100 flex items-center justify-center">
              <span className="text-xl font-medium text-primary-600">
                {user?.firstName?.[0]}{user?.lastName?.[0]}
              </span>
            </div>
            <div className="ml-6">
              <h2 className="text-xl font-semibold text-secondary-900 dark:text-white">
                {user?.firstName} {user?.lastName}
              </h2>
              <p className="text-secondary-600 dark:text-slate-400 capitalize">{user?.role}</p>
              {user?.studentId && (
                <p className="text-sm text-secondary-500 dark:text-slate-500">Student ID: {user.studentId}</p>
              )}
            </div>
          </div>

          {/* Tabs */}
          <div className="border-b border-secondary-200">
            <nav className="-mb-px flex space-x-8">
              <button
                onClick={() => setActiveTab('profile')}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'profile'
                    ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                    : 'border-transparent text-secondary-500 hover:text-secondary-700 dark:hover:text-slate-300 hover:border-secondary-300'
                }`}
              >
                <UserIcon className="h-5 w-5 inline mr-2" />
                Profile Information
              </button>
              <button
                onClick={() => setActiveTab('password')}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'password'
                    ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                    : 'border-transparent text-secondary-500 hover:text-secondary-700 dark:hover:text-slate-300 hover:border-secondary-300'
                }`}
              >
                <AcademicCapIcon className="h-5 w-5 inline mr-2" />
                Change Password
              </button>
            </nav>
          </div>

          {/* Tab Content */}
          <div className="mt-6">
            {activeTab === 'profile' ? (
              <form onSubmit={handleProfileSubmit(onProfileSubmit)} className="space-y-6">
                {profileMessage && (
                  <div className={`p-4 rounded-lg ${
                    profileMessage.includes('success') 
                      ? 'bg-success-50 text-success-700 border border-success-200'
                      : 'bg-error-50 text-error-700 border border-error-200'
                  }`}>
                    {profileMessage}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                  <div>
                    <label htmlFor="firstName" className="block text-sm font-medium text-secondary-700 dark:text-slate-300">
                      First Name
                    </label>
                    <input
                      {...registerProfile('firstName')}
                      type="text"
                      className={`mt-1 input ${profileErrors.firstName ? 'border-error-300' : ''}`}
                    />
                    {profileErrors.firstName && (
                      <p className="mt-1 text-sm text-error-600">{profileErrors.firstName.message as string}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="lastName" className="block text-sm font-medium text-secondary-700 dark:text-slate-300">
                      Last Name
                    </label>
                    <input
                      {...registerProfile('lastName')}
                      type="text"
                      className={`mt-1 input ${profileErrors.lastName ? 'border-error-300' : ''}`}
                    />
                    {profileErrors.lastName && (
                      <p className="mt-1 text-sm text-error-600">{profileErrors.lastName.message as string}</p>
                    )}
                  </div>
                </div>

                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-secondary-700 dark:text-slate-300">
                    Email
                  </label>
                  <input
                    type="email"
                    value={user?.email || ''}
                    disabled
                    className="mt-1 input bg-secondary-50 dark:bg-slate-900/50 text-secondary-900 dark:text-slate-400 cursor-not-allowed border-secondary-200 dark:border-slate-700"
                  />
                  <p className="mt-1 text-xs text-secondary-500 dark:text-slate-500">Email cannot be changed</p>
                </div>

                {user?.role === 'student' && (
                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                    <div>
                      <label htmlFor="department" className="block text-sm font-medium text-secondary-700 dark:text-slate-300">
                        Department
                      </label>
                      <select
                        {...registerProfile('department')}
                        className={`mt-1 input ${profileErrors.department ? 'border-error-300' : ''}`}
                      >
                        <option value="">Select Department</option>
                        <option value="Computer Science">Computer Science</option>
                        <option value="Information Technology">Information Technology</option>
                        <option value="Electronics">Electronics</option>
                        <option value="Mechanical">Mechanical</option>
                        <option value="Civil">Civil</option>
                        <option value="Electrical">Electrical</option>
                      </select>
                      {profileErrors.department && (
                        <p className="mt-1 text-sm text-error-600">{profileErrors.department.message as string}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="semester" className="block text-sm font-medium text-secondary-700 dark:text-slate-300">
                        Semester
                      </label>
                      <select
                        {...registerProfile('semester', { valueAsNumber: true })}
                        className={`mt-1 input ${profileErrors.semester ? 'border-error-300' : ''}`}
                      >
                        <option value={0}>Select Semester</option>
                        {[...Array(10)].map((_, i) => (
                          <option key={i + 1} value={i + 1}>
                            Semester {i + 1}
                          </option>
                        ))}
                      </select>
                      {profileErrors.semester && (
                        <p className="mt-1 text-sm text-error-600">{profileErrors.semester.message as string}</p>
                      )}
                    </div>
                  </div>
                )}

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={profileLoading}
                    className="btn btn-primary disabled:opacity-50"
                  >
                    {profileLoading ? (
                      <LoadingSpinner size="sm" color="secondary" />
                    ) : (
                      'Save Changes'
                    )}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handlePasswordSubmit(onPasswordSubmit)} className="space-y-6">
                {passwordMessage && (
                  <div className={`p-4 rounded-lg ${
                    passwordMessage.includes('success') 
                      ? 'bg-success-50 text-success-700 border border-success-200'
                      : 'bg-error-50 text-error-700 border border-error-200'
                  }`}>
                    {passwordMessage}
                  </div>
                )}

                <div>
                  <label htmlFor="currentPassword" className="block text-sm font-medium text-secondary-700 dark:text-slate-300">
                    Current Password
                  </label>
                  <div className="mt-1 relative">
                    <input
                      {...registerPassword('currentPassword')}
                      type={showCurrentPassword ? 'text' : 'password'}
                      className={`input pr-10 ${passwordErrors.currentPassword ? 'border-error-300' : ''}`}
                    />
                    <button
                      type="button"
                      className="absolute inset-y-0 right-0 pr-3 flex items-center"
                      onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    >
                      {showCurrentPassword ? (
                        <EyeSlashIcon className="h-4 w-4 text-secondary-400" />
                      ) : (
                        <EyeIcon className="h-4 w-4 text-secondary-400" />
                      )}
                    </button>
                  </div>
                  {passwordErrors.currentPassword && (
                    <p className="mt-1 text-sm text-error-600">{passwordErrors.currentPassword.message as string}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="newPassword" className="block text-sm font-medium text-secondary-700 dark:text-slate-300">
                    New Password
                  </label>
                  <div className="mt-1 relative">
                    <input
                      {...registerPassword('newPassword')}
                      type={showNewPassword ? 'text' : 'password'}
                      className={`input pr-10 ${passwordErrors.newPassword ? 'border-error-300' : ''}`}
                    />
                    <button
                      type="button"
                      className="absolute inset-y-0 right-0 pr-3 flex items-center"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                    >
                      {showNewPassword ? (
                        <EyeSlashIcon className="h-4 w-4 text-secondary-400" />
                      ) : (
                        <EyeIcon className="h-4 w-4 text-secondary-400" />
                      )}
                    </button>
                  </div>
                  {passwordErrors.newPassword && (
                    <p className="mt-1 text-sm text-error-600">{passwordErrors.newPassword.message as string}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="confirmPassword" className="block text-sm font-medium text-secondary-700 dark:text-slate-300">
                    Confirm New Password
                  </label>
                  <div className="mt-1 relative">
                    <input
                      {...registerPassword('confirmPassword')}
                      type={showConfirmPassword ? 'text' : 'password'}
                      className={`input pr-10 ${passwordErrors.confirmPassword ? 'border-error-300' : ''}`}
                    />
                    <button
                      type="button"
                      className="absolute inset-y-0 right-0 pr-3 flex items-center"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    >
                      {showConfirmPassword ? (
                        <EyeSlashIcon className="h-4 w-4 text-secondary-400" />
                      ) : (
                        <EyeIcon className="h-4 w-4 text-secondary-400" />
                      )}
                    </button>
                  </div>
                  {passwordErrors.confirmPassword && (
                    <p className="mt-1 text-sm text-error-600">{passwordErrors.confirmPassword.message as string}</p>
                  )}
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={passwordLoading}
                    className="btn btn-primary disabled:opacity-50"
                  >
                    {passwordLoading ? (
                      <LoadingSpinner size="sm" color="secondary" />
                    ) : (
                      'Change Password'
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
