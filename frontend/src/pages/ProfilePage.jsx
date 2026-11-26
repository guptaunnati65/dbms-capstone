import { useState } from 'react';
import { Save, Lock, UserCircle, Shield } from 'lucide-react';
import { authService, getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import StatusBadge from '../components/StatusBadge';
import { formatDate } from '../utils/formatters';

const ProfilePage = () => {
  const { user, updateUserState } = useAuth();
  const { showToast } = useToast();

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    department: user?.department || '',
    course: user?.course || '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [pwdForm, setPwdForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingPwd, setSavingPwd] = useState(false);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await authService.updateProfile(profileForm);
      updateUserState(res.user);
      showToast('Profile updated successfully.', 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to update profile.'), 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSave = async (e) => {
    e.preventDefault();
    if (pwdForm.newPassword.length < 6) {
      showToast('New password must be at least 6 characters.', 'warning');
      return;
    }
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      showToast('New passwords do not match.', 'warning');
      return;
    }

    setSavingPwd(true);
    try {
      await authService.changePassword({
        currentPassword: pwdForm.currentPassword,
        newPassword: pwdForm.newPassword,
      });
      showToast('Password changed successfully.', 'success');
      setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to change password.'), 'error');
    } finally {
      setSavingPwd(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-navy-900">User Profile</h1>
        <p className="text-sm text-slate-500">
          Manage your personal details, academic affiliation, and account security
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Identity Card */}
        <div className="lg:col-span-4 card-surface p-6 space-y-5 h-fit">
          <div className="flex flex-col items-center text-center">
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-navy-800 to-lavender-600 text-white flex items-center justify-center text-2xl font-extrabold shadow-md">
              {user?.name?.charAt(0)?.toUpperCase() || 'U'}
            </div>
            <h2 className="text-lg font-extrabold text-navy-900 mt-3">{user?.name}</h2>
            <p className="text-xs text-slate-500">{user?.email}</p>
            <div className="mt-2.5">
              <StatusBadge status={user?.role} />
            </div>
          </div>

          <div className="pt-4 border-t border-lavender-100 space-y-2.5 text-xs">
            {user?.memberProfile?.studentId && (
              <div className="flex justify-between">
                <span className="text-slate-500">Member ID</span>
                <span className="font-mono font-bold text-navy-900">
                  {user.memberProfile.studentId}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-slate-500">Department</span>
              <span className="font-semibold text-navy-900">{user?.department || '—'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Member Since</span>
              <span className="font-semibold text-navy-900">{formatDate(user?.createdAt)}</span>
            </div>
          </div>
        </div>

        {/* Forms */}
        <div className="lg:col-span-8 space-y-6">
          <form onSubmit={handleProfileSave} className="card-surface p-6 space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-lavender-100">
              <UserCircle className="w-5 h-5 text-lavender-600" />
              <h3 className="text-base font-bold text-navy-900">Personal Information</h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={profileForm.name}
                  onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Phone Number
                </label>
                <input
                  type="text"
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Department
                </label>
                <input
                  type="text"
                  value={profileForm.department}
                  onChange={(e) => setProfileForm({ ...profileForm, department: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Course / Title
                </label>
                <input
                  type="text"
                  value={profileForm.course}
                  onChange={(e) => setProfileForm({ ...profileForm, course: e.target.value })}
                  className="input-field"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button type="submit" disabled={savingProfile} className="btn-primary">
                <Save className="w-4 h-4" />
                {savingProfile ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>

          <form onSubmit={handlePasswordSave} className="card-surface p-6 space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-lavender-100">
              <Shield className="w-5 h-5 text-lavender-600" />
              <h3 className="text-base font-bold text-navy-900">Change Password</h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Current Password
                </label>
                <input
                  type="password"
                  required
                  value={pwdForm.currentPassword}
                  onChange={(e) => setPwdForm({ ...pwdForm, currentPassword: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  New Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={pwdForm.newPassword}
                  onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  required
                  value={pwdForm.confirmPassword}
                  onChange={(e) => setPwdForm({ ...pwdForm, confirmPassword: e.target.value })}
                  className="input-field"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button type="submit" disabled={savingPwd} className="btn-lavender">
                <Lock className="w-4 h-4" />
                {savingPwd ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
