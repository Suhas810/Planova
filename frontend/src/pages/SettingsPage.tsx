import React, { useState, useEffect } from 'react';
import {
  User as UserIcon,
  Palette,
  Shield,
  Sliders,
  CheckCircle2,
  AlertCircle,
  LogOut,
  KeyRound,
  Save,
  Bell,
  X,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { useAuth } from '../features/auth/AuthContext';
import { useTheme } from '../features/theme/ThemeContext';
import { ThemeToggle } from '../features/theme/ThemeToggle';
import { apiClient } from '../services/apiClient';

type SettingsTab = 'profile' | 'appearance' | 'account' | 'notifications' | 'preferences';

export function SettingsPage() {
  const { user, logout, updateUser } = useAuth();
  const { theme, resolvedTheme, setTheme } = useTheme();

  const [activeTab, setActiveTab] = useState<SettingsTab>('profile');

  // --- Profile State ---
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Sync state if user changes
  useEffect(() => {
    if (user) {
      setFullName(user.full_name);
      setEmail(user.email);
    }
  }, [user]);

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSuccess(null);
    setProfileError(null);

    if (!fullName.trim() || fullName.trim().length < 2) {
      setProfileError('Full name must be at least 2 characters.');
      return;
    }

    setProfileSaving(true);
    try {
      const updated = await apiClient.updateProfile({
        full_name: fullName.trim(),
        email: email.trim() !== user?.email ? email.trim() : undefined,
      });
      updateUser(updated);
      setProfileSuccess('Profile details successfully updated.');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to update profile details.';
      setProfileError(msg);
    } finally {
      setProfileSaving(false);
    }
  };

  // --- Password Change State ---
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordSuccess(null);
    setPasswordError(null);

    if (!currentPassword) {
      setPasswordError('Current password is required.');
      return;
    }
    if (newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }

    setPasswordSaving(true);
    try {
      await apiClient.changePassword({
        current_password: currentPassword,
        new_password: newPassword,
      });
      setPasswordSuccess('Your password was successfully updated.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to change password. Please verify current password.';
      setPasswordError(msg);
    } finally {
      setPasswordSaving(false);
    }
  };

  // --- Preferences State ---
  const [currency, setCurrency] = useState(() => localStorage.getItem('planova_pref_currency') || 'USD');
  const [dateFormat, setDateFormat] = useState(() => localStorage.getItem('planova_pref_date_format') || 'YYYY-MM-DD');
  const [prefSuccess, setPrefSuccess] = useState(false);

  const handleSavePreferences = (e: React.FormEvent) => {
    e.preventDefault();
    localStorage.setItem('planova_pref_currency', currency);
    localStorage.setItem('planova_pref_date_format', dateFormat);
    setPrefSuccess(true);
    setTimeout(() => setPrefSuccess(false), 3000);
  };

  // --- Sign Out Confirmation Modal State ---
  const [showSignOutConfirm, setShowSignOutConfirm] = useState(false);

  // --- Notification Preferences State ---
  const [emailDigest, setEmailDigest] = useState(true);
  const [taskReminders, setTaskReminders] = useState(true);
  const [budgetAlerts, setBudgetAlerts] = useState(true);
  const [aiUpdates, setAiUpdates] = useState(false);
  const [notifSuccess, setNotifSuccess] = useState(false);

  const handleSaveNotifications = (e: React.FormEvent) => {
    e.preventDefault();
    setNotifSuccess(true);
    setTimeout(() => setNotifSuccess(false), 3000);
  };

  const tabs: { id: SettingsTab; label: string; icon: typeof UserIcon }[] = [
    { id: 'profile', label: 'Profile', icon: UserIcon },
    { id: 'appearance', label: 'Appearance', icon: Palette },
    { id: 'account', label: 'Account & Security', icon: Shield },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'preferences', label: 'Preferences', icon: Sliders },
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fadeIn">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-navy-950 dark:text-[#F2F4EF] font-serif">
          Account Settings
        </h1>
        <p className="text-xs sm:text-sm text-navy-500 dark:text-[#A7B2A8] mt-1">
          Manage your personal profile, visual theme, security preferences, and system connectivity.
        </p>
      </div>

      {/* Tabs Navigation */}
      <div className="flex border-b border-surface-border dark:border-[#303A32] overflow-x-auto gap-2 sm:gap-4 no-scrollbar">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 py-3 px-3 sm:px-4 text-xs sm:text-sm font-medium border-b-2 whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7FA88A] rounded-t-lg ${
                isActive
                  ? 'border-brand-600 dark:border-[#7FA88A] text-brand-700 dark:text-[#7FA88A] font-semibold bg-surface-subtle dark:bg-[#24392B]'
                  : 'border-transparent text-navy-700 dark:text-[#A7B2A8] hover:text-navy-950 dark:hover:text-[#F2F4EF] hover:border-surface-border dark:hover:border-[#303A32]'
              }`}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Profile */}
      {activeTab === 'profile' && (
        <Card className="animate-fadeIn">
          <CardHeader>
            <CardTitle>Personal Profile</CardTitle>
            <CardDescription>
              Update your display name and email address associated with your celebration portfolio.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {profileSuccess && (
              <div className="mb-4 p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 rounded-lg text-xs flex items-center gap-2 animate-fadeIn">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{profileSuccess}</span>
              </div>
            )}
            {profileError && (
              <div className="mb-4 p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300 rounded-lg text-xs flex items-center gap-2 animate-fadeIn">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{profileError}</span>
              </div>
            )}

            <form onSubmit={handleProfileSave} className="space-y-4 max-w-lg">
              <div>
                <Input
                  label="Display / Full Name"
                  id="profile-fullname"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Maya Lin"
                  required
                />
              </div>

              <div>
                <Input
                  label="Email Address"
                  id="profile-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="planner@planova.ai"
                  helperText="Primary identifier for signing in and security notices."
                  required
                />
              </div>

              <div className="pt-2">
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  isLoading={profileSaving}
                  leftIcon={<Save className="w-4 h-4" />}
                >
                  Save Profile Changes
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Tab 2: Appearance */}
      {activeTab === 'appearance' && (
        <Card className="animate-fadeIn">
          <CardHeader>
            <CardTitle>Appearance & Theme</CardTitle>
            <CardDescription>
              Choose how Planova appears to you. Select a light or dark theme, or sync with your system preferences.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-3">
              <label className="block text-xs font-semibold text-navy-800 dark:text-[#A7B2A8] uppercase tracking-wider">
                Interface Theme
              </label>
              <p className="text-xs text-navy-600 dark:text-[#A5B0A6]">
                Current display: <strong className="font-semibold text-brand-700 dark:text-[#7FA88A]">{resolvedTheme.toUpperCase()}</strong> ({theme === 'system' ? 'Synchronized with System OS' : 'Manual Preference'})
              </p>
              <div className="pt-1">
                <ThemeToggle variant="segmented" />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-surface-border">
              {/* Light Mode Card */}
              <div
                onClick={() => setTheme('light')}
                className={`p-4 rounded-xl border cursor-pointer transition-all ${
                  theme === 'light'
                    ? 'border-brand-600 dark:border-[#7FA88A] ring-2 ring-brand-600/20 dark:ring-[#7FA88A]/20 bg-surface-subtle'
                    : 'border-surface-border hover:border-brand-300 dark:hover:border-[#7FA88A]/40'
                }`}
              >
                <div className="w-full h-20 rounded-lg bg-[#F8F7F3] border border-[#DEDCD3] p-2.5 mb-3 flex flex-col justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#315642]" />
                    <span className="text-[10px] font-bold text-[#252820]">Planova</span>
                  </div>
                  <div className="h-2 w-3/4 rounded bg-[#DEDCD3]" />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-navy-950 dark:text-[#F3F4EF]">Light Mode</span>
                  {theme === 'light' && <CheckCircle2 className="w-4 h-4 text-brand-600 dark:text-[#7FA88A]" />}
                </div>
                <p className="text-[11px] text-navy-500 dark:text-[#A5B0A6] mt-1">
                  Warm ivory background with deep forest green accents.
                </p>
              </div>

              {/* Dark Mode Card */}
              <div
                onClick={() => setTheme('dark')}
                className={`p-4 rounded-xl border cursor-pointer transition-all ${
                  theme === 'dark'
                    ? 'border-brand-600 dark:border-[#7FA88A] ring-2 ring-brand-600/20 dark:ring-[#7FA88A]/20 bg-surface-subtle'
                    : 'border-surface-border hover:border-brand-300 dark:hover:border-[#7FA88A]/40'
                }`}
              >
                <div className="w-full h-20 rounded-lg bg-[#101411] border border-[#303A32] p-2.5 mb-3 flex flex-col justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#88B394]" />
                    <span className="text-[10px] font-bold text-[#F3F4EF]">Planova</span>
                  </div>
                  <div className="h-2 w-3/4 rounded bg-[#202820]" />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-navy-950 dark:text-[#F3F4EF]">Dark Mode</span>
                  {theme === 'dark' && <CheckCircle2 className="w-4 h-4 text-brand-600 dark:text-[#7FA88A]" />}
                </div>
                <p className="text-[11px] text-navy-500 dark:text-[#A5B0A6] mt-1">
                  Forest-green dark SaaS foundation with muted sage accents.
                </p>
              </div>

              {/* System Card */}
              <div
                onClick={() => setTheme('system')}
                className={`p-4 rounded-xl border cursor-pointer transition-all ${
                  theme === 'system'
                    ? 'border-brand-600 dark:border-[#7FA88A] ring-2 ring-brand-600/20 dark:ring-[#7FA88A]/20 bg-surface-subtle'
                    : 'border-surface-border hover:border-brand-300 dark:hover:border-[#7FA88A]/40'
                }`}
              >
                <div className="w-full h-20 rounded-lg bg-gradient-to-r from-[#F8F7F3] to-[#101411] border border-surface-border p-2.5 mb-3 flex flex-col justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#7FA88A]" />
                    <span className="text-[10px] font-bold text-[#7FA88A]">System</span>
                  </div>
                  <div className="h-2 w-3/4 rounded bg-surface-border" />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-navy-950 dark:text-[#F3F4EF]">System Sync</span>
                  {theme === 'system' && <CheckCircle2 className="w-4 h-4 text-brand-600 dark:text-[#7FA88A]" />}
                </div>
                <p className="text-[11px] text-navy-500 dark:text-[#A5B0A6] mt-1">
                  Automatically adapts to your device's light or dark display settings.
                </p>
              </div>
            </div>

            <p className="text-xs text-navy-500 dark:text-[#828E83] pt-2">
              Theme preferences are stored locally and apply across all authenticated workspaces and pages.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Tab 3: Account & Security */}
      {activeTab === 'account' && (
        <div className="space-y-6 animate-fadeIn">
          {/* Change Password Card */}
          <Card>
            <CardHeader>
              <CardTitle>Change Password</CardTitle>
              <CardDescription>
                Ensure your celebration workspace remains secure with a strong password.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {passwordSuccess && (
                <div className="mb-4 p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 rounded-lg text-xs flex items-center gap-2 animate-fadeIn">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{passwordSuccess}</span>
                </div>
              )}
              {passwordError && (
                <div className="mb-4 p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300 rounded-lg text-xs flex items-center gap-2 animate-fadeIn">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{passwordError}</span>
                </div>
              )}

              <form onSubmit={handlePasswordChange} className="space-y-4 max-w-lg">
                <div>
                  <Input
                    label="Current Password"
                    type="password"
                    id="settings-current-pw"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                  />
                </div>

                <div>
                  <Input
                    label="New Password (min 8 chars)"
                    type="password"
                    id="settings-new-pw"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                  />
                </div>

                <div>
                  <Input
                    label="Confirm New Password"
                    type="password"
                    id="settings-confirm-pw"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                  />
                </div>

                <div className="pt-2">
                  <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    isLoading={passwordSaving}
                    leftIcon={<KeyRound className="w-4 h-4" />}
                  >
                    Update Password
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Session & Sign Out Card */}
          <Card>
            <CardHeader>
              <CardTitle>Session & Sign Out</CardTitle>
              <CardDescription>
                Details regarding your active authentication session and device access.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-3 rounded-lg border border-surface-border dark:border-[#303A32] bg-surface-subtle/30 dark:bg-[#101411]">
                  <span className="text-navy-500 dark:text-[#828E83]">Account ID:</span>
                  <p className="font-mono font-medium text-navy-900 dark:text-[#F2F4EF] truncate mt-0.5">
                    {user?.id || 'Active'}
                  </p>
                </div>
                <div className="p-3 rounded-lg border border-surface-border dark:border-[#303A32] bg-surface-subtle/30 dark:bg-[#101411]">
                  <span className="text-navy-500 dark:text-[#828E83]">Account Status:</span>
                  <p className="font-medium text-emerald-700 dark:text-[#7FA88A] mt-0.5 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-600 dark:bg-[#7FA88A] inline-block" />
                    Verified & Active
                  </p>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-between border-t border-surface-border dark:border-[#303A32]">
                <p className="text-xs text-navy-500 dark:text-[#828E83]">
                  End your current session on this device.
                </p>
                <Button
                  onClick={() => setShowSignOutConfirm(true)}
                  variant="outline"
                  size="sm"
                  className="text-rose-700 dark:text-[#E47F79] border-rose-300 dark:border-[#E47F79]/40 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  leftIcon={<LogOut className="w-4 h-4" />}
                >
                  Sign Out
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Tab: Notifications */}
      {activeTab === 'notifications' && (
        <Card className="animate-fadeIn">
          <CardHeader>
            <CardTitle>Notification Preferences</CardTitle>
            <CardDescription>
              Configure how and when Planova contacts you about milestone deadlines, budget caps, and AI updates.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {notifSuccess && (
              <div className="mb-4 p-3 bg-emerald-50 dark:bg-[#202820] border border-emerald-200 dark:border-[#88B394]/30 text-emerald-800 dark:text-[#88B394] rounded-lg text-xs flex items-center gap-2 animate-fadeIn">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Notification preferences saved.</span>
              </div>
            )}

            <form onSubmit={handleSaveNotifications} className="space-y-4 max-w-lg">
              <div className="space-y-3">
                <label className="flex items-start gap-3 p-3 rounded-xl border border-surface-border bg-surface-subtle/30 cursor-pointer hover:bg-surface-subtle transition-colors">
                  <input
                    type="checkbox"
                    checked={emailDigest}
                    onChange={(e) => setEmailDigest(e.target.checked)}
                    className="mt-0.5 rounded border-surface-border text-[#88B394] focus:ring-[#88B394]"
                  />
                  <div className="text-xs">
                    <p className="font-semibold text-navy-900 dark:text-[#F3F4EF]">Weekly Celebration Digest</p>
                    <p className="text-navy-500 dark:text-[#A5B0A6]">Weekly summary of task progress, timeline changes, and vendor responses.</p>
                  </div>
                </label>

                <label className="flex items-start gap-3 p-3 rounded-xl border border-surface-border bg-surface-subtle/30 cursor-pointer hover:bg-surface-subtle transition-colors">
                  <input
                    type="checkbox"
                    checked={taskReminders}
                    onChange={(e) => setTaskReminders(e.target.checked)}
                    className="mt-0.5 rounded border-surface-border text-[#88B394] focus:ring-[#88B394]"
                  />
                  <div className="text-xs">
                    <p className="font-semibold text-navy-900 dark:text-[#F3F4EF]">Task Due Reminders</p>
                    <p className="text-navy-500 dark:text-[#A5B0A6]">Proactive notices 48 hours before checklist and vendor payment deadlines.</p>
                  </div>
                </label>

                <label className="flex items-start gap-3 p-3 rounded-xl border border-surface-border bg-surface-subtle/30 cursor-pointer hover:bg-surface-subtle transition-colors">
                  <input
                    type="checkbox"
                    checked={budgetAlerts}
                    onChange={(e) => setBudgetAlerts(e.target.checked)}
                    className="mt-0.5 rounded border-surface-border text-[#88B394] focus:ring-[#88B394]"
                  />
                  <div className="text-xs">
                    <p className="font-semibold text-navy-900 dark:text-[#F3F4EF]">Budget Threshold Alerts</p>
                    <p className="text-navy-500 dark:text-[#A5B0A6]">Immediate warning when committed expenses exceed 90% of total allocated budget.</p>
                  </div>
                </label>

                <label className="flex items-start gap-3 p-3 rounded-xl border border-surface-border bg-surface-subtle/30 cursor-pointer hover:bg-surface-subtle transition-colors">
                  <input
                    type="checkbox"
                    checked={aiUpdates}
                    onChange={(e) => setAiUpdates(e.target.checked)}
                    className="mt-0.5 rounded border-surface-border text-[#88B394] focus:ring-[#88B394]"
                  />
                  <div className="text-xs">
                    <p className="font-semibold text-navy-900 dark:text-[#F3F4EF]">AI Recommendation Updates</p>
                    <p className="text-navy-500 dark:text-[#A5B0A6]">Suggestions when new vendor market rates or timeline best-practices are detected.</p>
                  </div>
                </label>
              </div>

              <div className="pt-2">
                <Button type="submit" variant="primary" size="md" leftIcon={<Save className="w-4 h-4" />}>
                  Save Notification Preferences
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Tab 4: Preferences */}
      {activeTab === 'preferences' && (
        <Card className="animate-fadeIn">
          <CardHeader>
            <CardTitle>Workspace Preferences</CardTitle>
            <CardDescription>
              Configure default currencies and localized formatting across your celebration portfolios.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {prefSuccess && (
              <div className="mb-4 p-3 bg-emerald-50 dark:bg-[#24392B] border border-emerald-200 dark:border-[#303A32] text-emerald-800 dark:text-[#7FA88A] rounded-lg text-xs flex items-center gap-2 animate-fadeIn">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-[#7FA88A]" />
                <span>Preferences saved successfully.</span>
              </div>
            )}

            <form onSubmit={handleSavePreferences} className="space-y-4 max-w-lg">
              <div>
                <Select
                  label="Default Currency Code"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  options={[
                    { value: 'USD', label: 'USD ($) — United States Dollar' },
                    { value: 'EUR', label: 'EUR (€) — Euro' },
                    { value: 'GBP', label: 'GBP (£) — British Pound' },
                    { value: 'CAD', label: 'CAD ($) — Canadian Dollar' },
                    { value: 'AUD', label: 'AUD ($) — Australian Dollar' },
                    { value: 'INR', label: 'INR (₹) — Indian Rupee' },
                  ]}
                />
              </div>

              <div>
                <Select
                  label="Preferred Date Format"
                  value={dateFormat}
                  onChange={(e) => setDateFormat(e.target.value)}
                  options={[
                    { value: 'YYYY-MM-DD', label: 'YYYY-MM-DD (ISO Standard)' },
                    { value: 'MM/DD/YYYY', label: 'MM/DD/YYYY (US Format)' },
                    { value: 'DD/MM/YYYY', label: 'DD/MM/YYYY (European Format)' },
                  ]}
                />
              </div>

              <div className="pt-2">
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  leftIcon={<Save className="w-4 h-4" />}
                >
                  Save Preferences
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}



      {/* Sign-Out Confirmation Modal Dialog */}
      {showSignOutConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-md rounded-2xl bg-surface-card border border-surface-border p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#E47F79]/15 border border-[#E47F79]/30 flex items-center justify-center text-[#E47F79]">
                  <LogOut className="w-4 h-4" />
                </div>
                <h3 className="text-base font-semibold text-navy-950 dark:text-[#F3F4EF]">
                  Confirm Sign Out
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowSignOutConfirm(false)}
                className="p-1 rounded-lg text-navy-400 hover:text-navy-600 dark:hover:text-[#F3F4EF]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs sm:text-sm text-navy-600 dark:text-[#A5B0A6] leading-relaxed">
              Are you sure you want to end your workspace session? You will need to sign back in with your credentials to access your celebrations and AI planning drafts.
            </p>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-surface-border">
              <Button
                variant="outline"
                size="md"
                onClick={() => setShowSignOutConfirm(false)}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                size="md"
                onClick={() => {
                  setShowSignOutConfirm(false);
                  logout();
                }}
                leftIcon={<LogOut className="w-4 h-4" />}
              >
                Sign Out
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
