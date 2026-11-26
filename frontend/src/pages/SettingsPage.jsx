import { useEffect, useState } from 'react';
import { Settings as SettingsIcon, Save, Bell, BookOpen } from 'lucide-react';
import { settingService, authService, getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';

const SettingsPage = () => {
  const { user, updateUserState } = useAuth();
  const { showToast } = useToast();
  const isAdmin = user?.role === 'admin';

  const [config, setConfig] = useState(null);
  const [prefs, setPrefs] = useState({
    emailNotifications: user?.preferences?.emailNotifications ?? true,
    dueReminders: user?.preferences?.dueReminders ?? true,
    reservationAlerts: user?.preferences?.reservationAlerts ?? true,
  });
  const [loading, setLoading] = useState(true);
  const [savingConfig, setSavingConfig] = useState(false);
  const [savingPrefs, setSavingPrefs] = useState(false);

  useEffect(() => {
    settingService
      .get()
      .then((res) => setConfig(res.settings))
      .catch((err) => showToast(getErrorMessage(err, 'Failed to load settings.'), 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  const handleSaveConfig = async (e) => {
    e.preventDefault();
    setSavingConfig(true);
    try {
      const res = await settingService.update({
        libraryName: config.libraryName,
        defaultBorrowDays: Number(config.defaultBorrowDays),
        finePerDay: Number(config.finePerDay),
        maxBooksPerMember: Number(config.maxBooksPerMember),
        reservationHoldDays: Number(config.reservationHoldDays),
        allowStudentSelfReserve: Boolean(config.allowStudentSelfReserve),
        contactEmail: config.contactEmail,
      });
      setConfig(res.settings);
      showToast('Library circulation policies saved.', 'success');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleSavePrefs = async (e) => {
    e.preventDefault();
    setSavingPrefs(true);
    try {
      const res = await authService.updateProfile({ preferences: prefs });
      updateUserState(res.user);
      showToast('Notification preferences saved.', 'success');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSavingPrefs(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading settings..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-navy-900">Settings</h1>
        <p className="text-sm text-slate-500">
          {isAdmin
            ? 'Configure global borrowing periods, overdue fine rates, and notification preferences'
            : 'View library circulation policies and customize your alert preferences'}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Library Policy Settings */}
        <form onSubmit={handleSaveConfig} className="lg:col-span-7 card-surface p-6 space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-lavender-100">
            <BookOpen className="w-5 h-5 text-lavender-600" />
            <h3 className="text-base font-bold text-navy-900">
              Circulation & Fine Policies {isAdmin ? '' : '(Read-Only)'}
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Library Name
              </label>
              <input
                type="text"
                disabled={!isAdmin}
                value={config?.libraryName || ''}
                onChange={(e) => setConfig({ ...config, libraryName: e.target.value })}
                className="input-field disabled:bg-slate-50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Default Borrowing Period (Days)
              </label>
              <input
                type="number"
                min="1"
                max="90"
                disabled={!isAdmin}
                value={config?.defaultBorrowDays ?? 14}
                onChange={(e) => setConfig({ ...config, defaultBorrowDays: e.target.value })}
                className="input-field disabled:bg-slate-50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Overdue Fine Rate ($ / Day)
              </label>
              <input
                type="number"
                step="0.25"
                min="0"
                disabled={!isAdmin}
                value={config?.finePerDay ?? 1.5}
                onChange={(e) => setConfig({ ...config, finePerDay: e.target.value })}
                className="input-field disabled:bg-slate-50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Max Books Per Member
              </label>
              <input
                type="number"
                min="1"
                max="20"
                disabled={!isAdmin}
                value={config?.maxBooksPerMember ?? 5}
                onChange={(e) => setConfig({ ...config, maxBooksPerMember: e.target.value })}
                className="input-field disabled:bg-slate-50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Reservation Hold Window (Days)
              </label>
              <input
                type="number"
                min="1"
                max="14"
                disabled={!isAdmin}
                value={config?.reservationHoldDays ?? 3}
                onChange={(e) => setConfig({ ...config, reservationHoldDays: e.target.value })}
                className="input-field disabled:bg-slate-50"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Library Contact Email
              </label>
              <input
                type="email"
                disabled={!isAdmin}
                value={config?.contactEmail || ''}
                onChange={(e) => setConfig({ ...config, contactEmail: e.target.value })}
                className="input-field disabled:bg-slate-50"
              />
            </div>
          </div>

          {isAdmin && (
            <div className="flex justify-end pt-2">
              <button type="submit" disabled={savingConfig} className="btn-primary">
                <Save className="w-4 h-4" />
                {savingConfig ? 'Saving...' : 'Save Library Policies'}
              </button>
            </div>
          )}
        </form>

        {/* Personal Notification Preferences */}
        <form onSubmit={handleSavePrefs} className="lg:col-span-5 card-surface p-6 space-y-4 h-fit">
          <div className="flex items-center gap-2 pb-2 border-b border-lavender-100">
            <Bell className="w-5 h-5 text-lavender-600" />
            <h3 className="text-base font-bold text-navy-900">Notification Preferences</h3>
          </div>

          <div className="space-y-3">
            {[
              {
                key: 'emailNotifications',
                title: 'Email Updates',
                desc: 'Receive summaries of borrowing activity and receipts.',
              },
              {
                key: 'dueReminders',
                title: 'Due Date Reminders',
                desc: 'Alert me before borrowed books reach their due date.',
              },
              {
                key: 'reservationAlerts',
                title: 'Reservation Pickup Alerts',
                desc: 'Notify me immediately when reserved books are returned.',
              },
            ].map((item) => (
              <label
                key={item.key}
                className="flex items-start gap-3 p-3.5 rounded-xl bg-lavender-50/60 border border-lavender-100 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={prefs[item.key]}
                  onChange={(e) => setPrefs({ ...prefs, [item.key]: e.target.checked })}
                  className="mt-1 rounded text-lavender-600 focus:ring-lavender-500"
                />
                <div>
                  <p className="text-sm font-bold text-navy-900">{item.title}</p>
                  <p className="text-xs text-slate-500">{item.desc}</p>
                </div>
              </label>
            ))}
          </div>

          <button type="submit" disabled={savingPrefs} className="btn-lavender w-full">
            <SettingsIcon className="w-4 h-4" />
            {savingPrefs ? 'Saving...' : 'Save Preferences'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default SettingsPage;
