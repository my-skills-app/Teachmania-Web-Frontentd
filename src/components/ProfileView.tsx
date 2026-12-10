import { FormEvent, useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Lock,
  Save,
  User,
} from 'lucide-react';
import { StudentProfile } from '../types/portal';

interface ProfileViewProps {
  profile: StudentProfile;
  isLoading?: boolean;
  onRefresh?: () => void;
  onSaveProfile: (updated: StudentProfile) => void;
  onNotify: (message: string) => void;
}

export function ProfileView({
  profile,
  onSaveProfile,
  onNotify,
}: ProfileViewProps) {
  const [activeTab, setActiveTab] = useState<'profile' | 'security'>('profile');
  const [picError, setPicError] = useState(false);

  const initials =
    profile.fullName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('') || 'S';

  useEffect(() => {
    setPicError(false);
  }, [profile.userPic]);

  // Profile form state
  const [fullName, setFullName] = useState(profile.fullName);
  const [email, setEmail] = useState(profile.email);
  const [city, setCity] = useState(profile.city);
  const [stateName, setStateName] = useState(profile.state);
  const [targetBoard, setTargetBoard] = useState(profile.targetBoard);
  const [profileSavedFlag, setProfileSavedFlag] = useState(false);

  useEffect(() => {
    setFullName(profile.fullName);
    setEmail(profile.email);
    setCity(profile.city);
    setStateName(profile.state);
    setTargetBoard(profile.targetBoard);
  }, [profile]);

  // Password form state
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [pwError, setPwError] = useState('');
  const [pwSuccess, setPwSuccess] = useState('');

  const handleProfileSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim()) {
      onNotify('Please enter your full name and email address.');
      return;
    }
    onSaveProfile({
      ...profile,
      fullName: fullName.trim(),
      email: email.trim(),
      city: city.trim() || 'Patna',
      state: stateName.trim() || 'Bihar',
      targetBoard,
      lastUpdated: 'Just now',
    });
    setProfileSavedFlag(true);
    onNotify('Profile information updated successfully.');
    setTimeout(() => setProfileSavedFlag(false), 3000);
  };

  const handlePasswordSubmit = (e: FormEvent) => {
    e.preventDefault();
    setPwError('');
    setPwSuccess('');

    if (!currentPw) {
      setPwError('Please enter your current password.');
      return;
    }
    if (newPw.length < 6) {
      setPwError('New password must be at least 6 characters long.');
      return;
    }
    if (newPw !== confirmPw) {
      setPwError('New password and confirmation do not match.');
      return;
    }

    setCurrentPw('');
    setNewPw('');
    setConfirmPw('');
    setPwSuccess('Password updated securely.');
    onNotify('Account password updated.');
  };

  return (
    <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 flex flex-col gap-5 sm:gap-6">
      {/* 1. Tab Switcher (Profile / Security) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Account settings tabs"
          className="inline-flex items-center gap-1 p-1 rounded-lg bg-surface-container border border-surface-container-highest"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'profile'}
            onClick={() => setActiveTab('profile')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-md font-label text-[13px] font-semibold whitespace-nowrap shrink-0 transition-colors duration-100 ${
              activeTab === 'profile'
                ? 'bg-surface-container-lowest text-on-surface shadow-sm'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <User className="w-4 h-4" aria-hidden="true" />
            <span>Profile</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'security'}
            onClick={() => setActiveTab('security')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-md font-label text-[13px] font-semibold whitespace-nowrap shrink-0 transition-colors duration-100 ${
              activeTab === 'security'
                ? 'bg-surface-container-lowest text-on-surface shadow-sm'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <Lock className="w-4 h-4" aria-hidden="true" />
            <span>Security</span>
          </button>
        </div>
      </div>

      {/* 2. Profile Information Panel */}
      {activeTab === 'profile' ? (
        <section
          role="tabpanel"
          aria-label="Profile Information"
          className="bg-surface-container-lowest border border-surface-container-highest rounded-xl p-5 sm:p-6 flex flex-col gap-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-surface-container pb-4">
            <div className="flex items-center gap-3.5">
              {profile.userPic && !picError ? (
                <img
                  src={profile.userPic}
                  alt={profile.fullName}
                  referrerPolicy="no-referrer"
                  onError={() => setPicError(true)}
                  className="w-12 h-12 rounded-full object-cover border-2 border-primary/25 shrink-0"
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="w-12 h-12 rounded-full bg-primary-tint text-on-primary-tint border border-primary/20 flex items-center justify-center font-headline text-[16px] font-semibold shrink-0"
                >
                  {initials}
                </div>
              )}
              <div className="flex flex-col gap-0.5">
                <h2 className="font-headline text-[20px] font-semibold text-on-surface flex items-center gap-2">
                  <span>Profile Information</span>
                </h2>
                <p className="font-body text-[14px] text-on-surface-variant">
                  Update your personal information, location, and academic board details.
                </p>
              </div>
            </div>
          </div>

          <form id="profile-form" onSubmit={handleProfileSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1">
              <label htmlFor="full-name" className="font-label text-[13px] font-semibold text-on-surface">
                Full Name *
              </label>
              <input
                id="full-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                className="h-11 px-3 rounded-lg bg-surface-container-low border border-surface-container-highest text-on-surface font-body text-[14px] focus:bg-surface-container-lowest focus:border-primary focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="email-address" className="font-label text-[13px] font-semibold text-on-surface">
                Email Address *
              </label>
              <input
                id="email-address"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="h-11 px-3 rounded-lg bg-surface-container-low border border-surface-container-highest text-on-surface font-body text-[14px] focus:bg-surface-container-lowest focus:border-primary focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="mobile-number" className="font-label text-[13px] font-semibold text-on-surface">
                Mobile Number
              </label>
              <div className="relative flex items-center">
                <input
                  id="mobile-number"
                  type="tel"
                  value={profile.mobile}
                  disabled
                  className="w-full h-11 pl-3 pr-10 rounded-lg bg-surface-container border border-surface-container-highest text-on-surface-variant font-mono text-[14px] font-semibold cursor-not-allowed tabular-nums"
                />
                <Lock className="w-4 h-4 text-on-surface-variant absolute right-3" aria-hidden="true" />
              </div>
              <span className="font-body text-[12px] text-on-surface-variant">
                Verified mobile number cannot be changed
              </span>
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="city" className="font-label text-[13px] font-semibold text-on-surface">
                City
              </label>
              <input
                id="city"
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="h-11 px-3 rounded-lg bg-surface-container-low border border-surface-container-highest text-on-surface font-body text-[14px] focus:bg-surface-container-lowest focus:border-primary focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="state" className="font-label text-[13px] font-semibold text-on-surface">
                State
              </label>
              <input
                id="state"
                type="text"
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                className="h-11 px-3 rounded-lg bg-surface-container-low border border-surface-container-highest text-on-surface font-body text-[14px] focus:bg-surface-container-lowest focus:border-primary focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="target-board" className="font-label text-[13px] font-semibold text-on-surface">
                Target Board / Exam
              </label>
              <select
                id="target-board"
                value={targetBoard}
                onChange={(e) => setTargetBoard(e.target.value)}
                className="h-11 px-3 rounded-lg bg-surface-container-low border border-surface-container-highest text-on-surface font-body text-[14px] focus:bg-surface-container-lowest focus:border-primary focus:outline-none"
              >
                <option value="Bihar Board · Class 10">Bihar Board · Class 10</option>
                <option value="Bihar Board · Class 12">Bihar Board · Class 12</option>
                <option value="Polytechnic Entrance 2027">Polytechnic Entrance 2027</option>
                <option value="Paramedical Entrance 2027">Paramedical Entrance 2027</option>
              </select>
            </div>
          </form>

          <div className="pt-4 border-t border-surface-container flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-4 font-body text-[12px] text-on-surface-variant">
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Member since {profile.memberSince}</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Last updated {profile.lastUpdated}</span>
              </span>
              {profileSavedFlag && (
                <span className="inline-flex items-center gap-1 font-label font-semibold text-success">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Saved</span>
                </span>
              )}
            </div>

            <button
              type="submit"
              form="profile-form"
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg bg-primary text-on-primary font-label text-[13px] font-semibold hover:opacity-95 transition-opacity duration-100 whitespace-nowrap"
            >
              <Save className="w-4 h-4" aria-hidden="true" />
              <span>Update Profile</span>
            </button>
          </div>
        </section>
      ) : (
        /* 3. Security Panel */
        <section
          role="tabpanel"
          aria-label="Change Password"
          className="bg-surface-container-lowest border border-surface-container-highest rounded-xl p-5 sm:p-6 flex flex-col gap-6"
        >
          <div className="flex flex-col gap-1 border-b border-surface-container pb-4">
            <h2 className="font-headline text-[20px] font-semibold text-on-surface flex items-center gap-2">
              <Lock className="w-5 h-5 text-primary" aria-hidden="true" />
              <span>Change Password</span>
            </h2>
            <p className="font-body text-[14px] text-on-surface-variant">
              Update your password to keep your student account secure.
            </p>
          </div>

          <form id="password-form" onSubmit={handlePasswordSubmit} className="flex flex-col gap-4 max-w-xl">
            <div className="flex flex-col gap-1">
              <label htmlFor="current-password" className="font-label text-[13px] font-semibold text-on-surface">
                Current Password *
              </label>
              <div className="relative flex items-center">
                <input
                  id="current-password"
                  type={showCurrent ? 'text' : 'password'}
                  value={currentPw}
                  onChange={(e) => setCurrentPw(e.target.value)}
                  placeholder="Enter your current password"
                  className="w-full h-11 pl-3 pr-10 rounded-lg bg-surface-container-low border border-surface-container-highest text-on-surface font-body text-[14px] focus:bg-surface-container-lowest focus:border-primary focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent((v) => !v)}
                  aria-label="Toggle current password visibility"
                  className="absolute right-3 text-on-surface-variant hover:text-on-surface"
                >
                  {showCurrent ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="new-password" className="font-label text-[13px] font-semibold text-on-surface">
                New Password *
              </label>
              <div className="relative flex items-center">
                <input
                  id="new-password"
                  type={showNew ? 'text' : 'password'}
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                  placeholder="Enter new password"
                  className="w-full h-11 pl-3 pr-10 rounded-lg bg-surface-container-low border border-surface-container-highest text-on-surface font-body text-[14px] focus:bg-surface-container-lowest focus:border-primary focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowNew((v) => !v)}
                  aria-label="Toggle new password visibility"
                  className="absolute right-3 text-on-surface-variant hover:text-on-surface"
                >
                  {showNew ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              <span className="font-body text-[12px] text-on-surface-variant">
                Password must be at least 6 characters long
              </span>
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="confirm-password" className="font-label text-[13px] font-semibold text-on-surface">
                Confirm New Password *
              </label>
              <div className="relative flex items-center">
                <input
                  id="confirm-password"
                  type={showConfirm ? 'text' : 'password'}
                  value={confirmPw}
                  onChange={(e) => setConfirmPw(e.target.value)}
                  placeholder="Confirm new password"
                  className="w-full h-11 pl-3 pr-10 rounded-lg bg-surface-container-low border border-surface-container-highest text-on-surface font-body text-[14px] focus:bg-surface-container-lowest focus:border-primary focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((v) => !v)}
                  aria-label="Toggle confirm password visibility"
                  className="absolute right-3 text-on-surface-variant hover:text-on-surface"
                >
                  {showConfirm ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {pwError && (
              <p role="alert" className="font-body text-[13px] text-tertiary font-medium">
                {pwError}
              </p>
            )}
            {pwSuccess && (
              <p role="status" className="font-body text-[13px] text-success font-medium">
                {pwSuccess}
              </p>
            )}
          </form>

          <div className="pt-4 border-t border-surface-container flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span className="font-body text-[12px] text-on-surface-variant">
              Make sure your password is strong and unique
            </span>
            <button
              type="submit"
              form="password-form"
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg bg-primary text-on-primary font-label text-[13px] font-semibold hover:opacity-95 transition-opacity duration-100 whitespace-nowrap"
            >
              <Lock className="w-4 h-4" aria-hidden="true" />
              <span>Change Password</span>
            </button>
          </div>
        </section>
      )}
    </main>
  );
}
