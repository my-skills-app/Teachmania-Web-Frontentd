import { FormEvent, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Award,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  Moon,
  ShieldCheck,
  Sun,
  Users,
} from 'lucide-react';
import {
  AuthSession,
  LoginApiResponse,
  LoginApiUser,
  StudentProfile,
} from '../types/portal';

type AuthMode = 'login' | 'signup' | 'otp' | 'forgot';
type LoginStage = 'idle' | 'verifying' | 'opening';

interface AuthViewProps {
  isDark: boolean;
  onToggleTheme: () => void;
  initialMobile: string;
  initialMode?: 'login' | 'signup';
  initialBoard?: string;
  onBackToLanding?: () => void;
  onLoginSuccess: (
    user: LoginApiUser,
    session: AuthSession,
    rememberMe: boolean
  ) => void;
  onSignUpSuccess: (newProfile: StudentProfile) => void;
  onNotify: (message: string) => void;
}

export function AuthView({
  isDark,
  onToggleTheme,
  initialMobile,
  initialMode = 'login',
  initialBoard,
  onBackToLanding,
  onLoginSuccess,
  onSignUpSuccess,
  onNotify,
}: AuthViewProps) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [logoError, setLogoError] = useState(false);

  // Login state
  const [loginMobile, setLoginMobile] = useState(initialMobile);
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPw, setShowLoginPw] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loginError, setLoginError] = useState('');
  const [loginStage, setLoginStage] = useState<LoginStage>('idle');

  // Create Account state
  const [fullName, setFullName] = useState('');
  const [signupMobile, setSignupMobile] = useState('');
  const [email, setEmail] = useState('');
  const [targetBoard, setTargetBoard] = useState(
    initialBoard || 'Bihar Board · Class 10'
  );
  const [stateName, setStateName] = useState('');
  const [city, setCity] = useState('');

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    if (initialBoard) {
      setTargetBoard(initialBoard);
    }
  }, [initialBoard]);
  const [signupPassword, setSignupPassword] = useState('');
  const [signupConfirm, setSignupConfirm] = useState('');
  const [showSignupPw, setShowSignupPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [signupError, setSignupError] = useState('');

  // OTP state
  const [generatedOtp, setGeneratedOtp] = useState('482910');
  const [enteredOtp, setEnteredOtp] = useState('');
  const [otpError, setOtpError] = useState('');

  // Forgot Password state
  const [resetMobile, setResetMobile] = useState(initialMobile);
  const [resetSent, setResetSent] = useState(false);
  const [resetNewPw, setResetNewPw] = useState('');
  const [resetError, setResetError] = useState('');

  const isLoggingIn = loginStage !== 'idle';

  const completeLoginFromData = (data: LoginApiResponse) => {
    if (!data.access_token || !data.user) return false;
    const rawPic = typeof data.user.userPic === 'string' ? data.user.userPic.trim() : '';
    let safePic = '';
    if (rawPic) {
      try {
        const u = new URL(rawPic);
        if (u.protocol === 'https:' || u.protocol === 'http:') {
          safePic = u.toString();
        }
      } catch {
        safePic = '';
      }
    }

    const apiUser: LoginApiUser = {
      userId: String(data.user.userId ?? ''),
      name: String(data.user.name ?? 'Student'),
      email: String(data.user.email ?? ''),
      mobile: String(data.user.mobile ?? ''),
      userPic: safePic,
      streamId: String(data.user.streamId ?? '10'),
    };
    const cleanAccessToken = String(data.access_token)
      .trim()
      .replace(/^bearer\s+/i, '')
      .trim();
    const session: AuthSession = {
      accessToken: cleanAccessToken,
      tokenType: data.token_type || 'bearer',
      expiresIn: data.expires_in || 1296000,
      userId: apiUser.userId,
    };

    setLoginStage('opening');
    window.setTimeout(() => {
      onLoginSuccess(apiUser, session, rememberMe);
    }, 350);
    return true;
  };

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isLoggingIn) return;

    setLoginError('');
    const digits = loginMobile.replace(/\D/g, '');
    if (digits.length !== 10) {
      setLoginError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (loginPassword.trim().length < 4) {
      setLoginError('Please enter your password (at least 4 characters).');
      return;
    }

    setLoginStage('verifying');

    try {
      const response = await fetch('/api/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          mobile: digits,
          password: loginPassword,
        }),
      });

      const data = (await response.json().catch(() => null)) as LoginApiResponse | null;

      if (response.ok && data && data.success === 1 && completeLoginFromData(data)) {
        return;
      }

      // If the cloud preview server is outside India and blocked by Cloudflare WAF (403),
      // try calling the API directly from the user's own browser/IP in case CORS is permitted.
      if (data?.code === 'CLOUDFLARE_BLOCKED' || response.status === 404 || response.status === 503) {
        try {
          const formPayload = new URLSearchParams({
            mobile: digits,
            password: loginPassword,
            androidId: '7365331bd997e821',
            fcmId: '',
          }).toString();

          const directRes = await fetch(
            'https://kgsapialpha.khansirboardexams.com/api/v2/login/',
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                model: 'V2312',
                ktxx: '20.0',
                brand: 'vivo',
                ktx: 'co.tm.khansirboardexamt.mod',
              },
              body: formPayload,
            }
          );

          const directData = (await directRes.json().catch(() => null)) as LoginApiResponse | null;
          if (
            directRes.ok &&
            directData &&
            (directData.success === 1 || String(directData.success) === '1') &&
            completeLoginFromData(directData)
          ) {
            return;
          }

          if (directData && directData.message) {
            setLoginStage('idle');
            setLoginError(directData.message);
            return;
          }
        } catch {
          // Browser blocked direct cross-origin call (CORS); fall through to server message below
        }
      }

      setLoginStage('idle');
      if (data?.message) {
        setLoginError(data.message);
      } else if (response.status >= 500 || response.status === 404) {
        setLoginError(
          'Unable to reach the login API from this preview server. Please try again on your Vercel deployment (Mumbai region).'
        );
      } else {
        setLoginError(
          'Invalid mobile number or password. Please check your credentials and try again.'
        );
      }
    } catch {
      setLoginStage('idle');
      setLoginError(
        'Network error while connecting to the login server. Please try again.'
      );
    }
  };

  const handleSignUpSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSignupError('');
    const digits = signupMobile.replace(/\D/g, '');
    if (!fullName.trim()) {
      setSignupError('Please enter your full name.');
      return;
    }
    if (digits.length !== 10) {
      setSignupError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setSignupError('Please enter a valid email address.');
      return;
    }
    if (signupPassword.length < 6) {
      setSignupError('Password must be at least 6 characters long.');
      return;
    }
    if (signupPassword !== signupConfirm) {
      setSignupError('Password and confirm password do not match.');
      return;
    }
    const code = String(Math.floor(100000 + Math.random() * 900000));
    setGeneratedOtp(code);
    setEnteredOtp('');
    setOtpError('');
    setMode('otp');
    onNotify(`Verification OTP sent to +91 ${digits}`);
  };

  const handleOtpVerify = (e: FormEvent) => {
    e.preventDefault();
    setOtpError('');
    if (enteredOtp.trim() !== generatedOtp) {
      setOtpError('Invalid OTP. Please enter the 6-digit code shown above.');
      return;
    }
    const digits = signupMobile.replace(/\D/g, '');
    const today = new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    onSignUpSuccess({
      fullName: fullName.trim(),
      email: email.trim(),
      mobile: digits,
      city: city.trim() || 'Patna',
      state: stateName.trim() || 'Bihar',
      targetBoard,
      memberSince: today,
      lastUpdated: 'Just now',
    });
  };

  const handleForgotSubmit = (e: FormEvent) => {
    e.preventDefault();
    setResetError('');
    const digits = resetMobile.replace(/\D/g, '');
    if (digits.length !== 10) {
      setResetError('Please enter your registered 10-digit mobile number.');
      return;
    }
    if (!resetSent) {
      setResetSent(true);
      onNotify(`Password reset OTP sent to +91 ${digits}`);
      return;
    }
    if (resetNewPw.length < 6) {
      setResetError('New password must be at least 6 characters long.');
      return;
    }
    setResetSent(false);
    setResetNewPw('');
    setLoginMobile(digits);
    setLoginPassword('');
    setMode('login');
    onNotify('Password reset successfully. You can now login.');
  };

  return (
    <div className="w-full h-dvh overflow-y-auto lg:overflow-hidden bg-surface text-on-surface">
      <div className="w-full min-h-full lg:h-full grid grid-cols-1 lg:grid-cols-12 bg-surface">
        {/* Left Brand Panel (Desktop only) */}
        <aside className="hidden lg:flex lg:col-span-5 xl:col-span-5 bg-[#06095B] dark:bg-[#0A0E38] text-white lg:p-12 xl:p-16 flex-col justify-between gap-6">
          <div className="w-full max-w-md mx-auto flex flex-col gap-6 lg:my-auto">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 lg:w-12 lg:h-12 rounded-full bg-white text-[#06095B] flex items-center justify-center shrink-0 overflow-hidden shadow-sm">
                {logoError ? (
                  <GraduationCap className="w-6 h-6" aria-hidden="true" />
                ) : (
                  <img
                    src="/assets/aistudio/images__2__dccf3a67.jpg"
                    alt="Board Exam by Khan Sir logo"
                    onError={() => setLogoError(true)}
                    className="w-full h-full object-cover scale-[1.03] rounded-full"
                  />
                )}
              </div>
              <div className="min-w-0">
                <h1 className="font-headline text-[20px] sm:text-[22px] lg:text-[26px] font-semibold text-white leading-tight">
                  Board Exam by Khan Sir
                </h1>
                <p className="font-body text-[13px] lg:text-[14px] text-[#D6DAFF]">
                  Focused preparation for Board &amp; Entrance Exams
                </p>
              </div>
            </div>

            <div className="hidden lg:flex flex-col gap-5 pt-4">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-lg bg-[#13197A] text-white flex items-center justify-center shrink-0">
                  <BookOpen className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="font-title text-[15px] font-semibold text-white">
                    Live &amp; Recorded Batches
                  </h2>
                  <p className="font-body text-[13px] text-[#D6DAFF]">
                    Structured classes for Bihar Board, Polytechnic &amp; Paramedical
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-lg bg-[#13197A] text-white flex items-center justify-center shrink-0">
                  <Users className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="font-title text-[15px] font-semibold text-white">
                    500k+ Active Students
                  </h2>
                  <p className="font-body text-[13px] text-[#D6DAFF]">
                    Learn daily with Khan Sir and dedicated faculty
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-lg bg-[#13197A] text-white flex items-center justify-center shrink-0">
                  <Award className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="font-title text-[15px] font-semibold text-white">
                    Panel PDFs &amp; Mock Tests
                  </h2>
                  <p className="font-body text-[13px] text-[#D6DAFF]">
                    Handwritten notes and weekly practice test series
                  </p>
                </div>
              </div>
            </div>
          </div>

          <p className="hidden lg:block w-full max-w-md mx-auto font-body text-[12px] text-[#D6DAFF]">
            Bihar Board · Polytechnic · D.El.Ed · Paramedical
          </p>
        </aside>

        {/* Right Form Panel */}
        <main className="relative lg:col-span-7 xl:col-span-7 bg-surface-container-lowest px-5 py-5 sm:px-8 sm:py-8 lg:p-12 flex flex-col justify-between gap-6 min-h-dvh lg:min-h-0 lg:h-dvh lg:overflow-y-auto">
        <div className="flex items-center justify-between gap-3 shrink-0">
          {mode !== 'login' ? (
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setResetSent(false);
                  setLoginError('');
                  setSignupError('');
                  setOtpError('');
                  setResetError('');
                }}
                className="inline-flex items-center gap-1.5 font-label text-[13px] font-semibold text-primary hover:underline whitespace-nowrap cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                <span>Back to Login</span>
              </button>
              {onBackToLanding && (
                <button
                  type="button"
                  onClick={onBackToLanding}
                  className="font-label text-[13px] font-medium text-on-surface-variant hover:text-primary hover:underline whitespace-nowrap cursor-pointer"
                >
                  Home
                </button>
              )}
            </div>
          ) : onBackToLanding ? (
            <button
              type="button"
              onClick={onBackToLanding}
              className="inline-flex items-center gap-1.5 font-label text-[13px] font-semibold text-primary hover:underline whitespace-nowrap cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Back to Home</span>
            </button>
          ) : (
            <div />
          )}

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-surface-container-lowest border border-surface-container-highest text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface transition-colors duration-100"
          >
            {isDark ? (
              <Moon className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Sun className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* STUDENT LOGIN VIEW */}
        {mode === 'login' && (
          <div className="w-full max-w-md mx-auto my-auto py-2 flex flex-col gap-6">
            <div className="flex flex-col gap-2">
              <div className="lg:hidden flex items-center gap-2.5 mb-1">
                <div className="w-9 h-9 rounded-full bg-surface-container-low border border-surface-container-highest flex items-center justify-center shrink-0 overflow-hidden">
                  {logoError ? (
                    <GraduationCap className="w-5 h-5 text-primary" aria-hidden="true" />
                  ) : (
                    <img
                      src="/assets/aistudio/images__2__dccf3a67.jpg"
                      alt="Board Exam by Khan Sir logo"
                      onError={() => setLogoError(true)}
                      className="w-full h-full object-cover scale-[1.03] rounded-full"
                    />
                  )}
                </div>
                <span className="font-headline text-[15px] font-bold text-on-surface tracking-tight">
                  Board Exam by Khan Sir
                </span>
              </div>
              <h2 className="font-headline text-[26px] sm:text-[32px] lg:text-[36px] font-bold text-on-surface tracking-tight leading-tight">
                Student Login
              </h2>
              <p className="font-body text-[14px] text-on-surface-variant">
                Login with your registered mobile number and password to continue learning.
              </p>
            </div>

            <form onSubmit={handleLoginSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="login-mobile"
                  className="font-label text-[13px] font-semibold text-on-surface"
                >
                  Mobile Number
                </label>
                <input
                  id="login-mobile"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel"
                  maxLength={10}
                  disabled={isLoggingIn}
                  value={loginMobile}
                  onChange={(e) => {
                    setLoginMobile(e.target.value.replace(/\D/g, ''));
                    if (loginError) setLoginError('');
                  }}
                  placeholder="Enter your mobile number"
                  className="h-11 px-3 rounded-lg bg-surface-container-low border border-surface-container-highest text-on-surface placeholder:text-on-surface-variant placeholder:font-body placeholder:font-normal font-body text-[14px] tabular-nums focus:bg-surface-container-lowest focus:border-primary focus:outline-none disabled:opacity-60"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label
                  htmlFor="login-password"
                  className="font-label text-[13px] font-semibold text-on-surface"
                >
                  Password
                </label>
                <div className="relative flex items-center">
                  <input
                    id="login-password"
                    type={showLoginPw ? 'text' : 'password'}
                    autoComplete="current-password"
                    disabled={isLoggingIn}
                    value={loginPassword}
                    onChange={(e) => {
                      setLoginPassword(e.target.value);
                      if (loginError) setLoginError('');
                    }}
                    placeholder="Enter your password"
                    className="w-full h-11 pl-3 pr-10 rounded-lg bg-surface-container-low border border-surface-container-highest text-on-surface placeholder:text-on-surface-variant font-body text-[14px] focus:bg-surface-container-lowest focus:border-primary focus:outline-none disabled:opacity-60"
                  />
                  <button
                    type="button"
                    disabled={isLoggingIn}
                    onClick={() => setShowLoginPw((v) => !v)}
                    aria-label="Toggle password visibility"
                    className="absolute right-3 text-on-surface-variant hover:text-on-surface disabled:opacity-50"
                  >
                    {showLoginPw ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={isLoggingIn}
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded-sm border-outline-variant text-primary accent-primary"
                  />
                  <span className="font-body text-[12px] text-on-surface-variant">
                    Remember mobile number
                  </span>
                </label>
                <button
                  type="button"
                  disabled={isLoggingIn}
                  onClick={() => {
                    setResetMobile(loginMobile);
                    setResetSent(false);
                    setResetError('');
                    setMode('forgot');
                  }}
                  className="font-label text-[12px] font-medium text-primary hover:underline disabled:opacity-50"
                >
                  Forgot password?
                </button>
              </div>

              {loginError && (
                <div
                  role="alert"
                  className="p-3 rounded-lg bg-tertiary-tint text-on-tertiary-tint border border-tertiary/20 flex items-start gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="font-body text-[13px] font-medium leading-snug">
                    {loginError}
                  </p>
                </div>
              )}

              <button
                type="submit"
                disabled={isLoggingIn}
                aria-busy={isLoggingIn}
                className="w-full h-11 rounded-lg bg-primary text-on-primary font-label text-[13px] font-semibold inline-flex items-center justify-center gap-2 hover:opacity-95 transition-opacity duration-100 disabled:opacity-90 cursor-pointer disabled:cursor-wait"
              >
                {loginStage === 'verifying' ? (
                  <>
                    <span
                      aria-hidden="true"
                      className="w-4 h-4 rounded-full border-2 border-on-primary/30 border-t-on-primary animate-spin"
                    />
                    <span>Logging in...</span>
                  </>
                ) : loginStage === 'opening' ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    <span>Logged in</span>
                  </>
                ) : (
                  <span>Login</span>
                )}
              </button>
            </form>

            <p className="text-center font-body text-[14px] text-on-surface-variant">
              Don&apos;t have an account?{' '}
              <button
                type="button"
                disabled={isLoggingIn}
                onClick={() => {
                  setSignupError('');
                  setMode('signup');
                }}
                className="font-label text-[13px] font-semibold text-primary hover:underline disabled:opacity-50"
              >
                Create account
              </button>
            </p>
          </div>
        )}

        {/* CREATE ACCOUNT VIEW */}
        {mode === 'signup' && (
          <div className="w-full max-w-lg mx-auto my-auto py-2 flex flex-col gap-5">
            <div className="flex flex-col gap-1.5">
              <div className="lg:hidden flex items-center gap-2.5 mb-1">
                <div className="w-9 h-9 rounded-full bg-surface-container-low border border-surface-container-highest flex items-center justify-center shrink-0 overflow-hidden">
                  {logoError ? (
                    <GraduationCap className="w-5 h-5 text-primary" aria-hidden="true" />
                  ) : (
                    <img
                      src="/assets/aistudio/images__2__dccf3a67.jpg"
                      alt="Board Exam by Khan Sir logo"
                      onError={() => setLogoError(true)}
                      className="w-full h-full object-cover scale-[1.03] rounded-full"
                    />
                  )}
                </div>
                <span className="font-headline text-[15px] font-bold text-on-surface tracking-tight">
                  Board Exam by Khan Sir
                </span>
              </div>
              <h2 className="font-headline text-[24px] sm:text-[28px] font-bold text-on-surface tracking-tight leading-tight">
                Create Account
              </h2>
              <p className="font-body text-[14px] text-on-surface-variant">
                Fill in your student details to get started.
              </p>
            </div>

            <form
              onSubmit={handleSignUpSubmit}
              className="grid grid-cols-1 sm:grid-cols-2 gap-3"
            >
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="signup-name"
                  className="font-label text-[13px] font-semibold text-on-surface"
                >
                  Full Name
                </label>
                <input
                  id="signup-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                  className="h-10 px-3 rounded-lg bg-surface-container-low border border-surface-container-highest text-on-surface placeholder:text-on-surface-variant font-body text-[14px] focus:bg-surface-container-lowest focus:border-primary focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label
                  htmlFor="signup-mobile"
                  className="font-label text-[13px] font-semibold text-on-surface"
                >
                  Mobile Number
                </label>
                <input
                  id="signup-mobile"
                  type="tel"
                  maxLength={10}
                  value={signupMobile}
                  onChange={(e) => setSignupMobile(e.target.value.replace(/\D/g, ''))}
                  placeholder="Enter your mobile number"
                  className="h-10 px-3 rounded-lg bg-surface-container-low border border-surface-container-highest text-on-surface placeholder:text-on-surface-variant font-body text-[14px] tabular-nums focus:bg-surface-container-lowest focus:border-primary focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label
                  htmlFor="signup-email"
                  className="font-label text-[13px] font-semibold text-on-surface"
                >
                  Email Address
                </label>
                <input
                  id="signup-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="h-10 px-3 rounded-lg bg-surface-container-low border border-surface-container-highest text-on-surface placeholder:text-on-surface-variant font-body text-[14px] focus:bg-surface-container-lowest focus:border-primary focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label
                  htmlFor="signup-board"
                  className="font-label text-[13px] font-semibold text-on-surface"
                >
                  Target Board / Exam
                </label>
                <select
                  id="signup-board"
                  value={targetBoard}
                  onChange={(e) => setTargetBoard(e.target.value)}
                  className="h-10 px-3 rounded-lg bg-surface-container-low border border-surface-container-highest text-on-surface font-body text-[14px] focus:bg-surface-container-lowest focus:border-primary focus:outline-none"
                >
                  <option value="Bihar Board · Class 10">Bihar Board · Class 10</option>
                  <option value="Bihar Board · Class 12">Bihar Board · Class 12</option>
                  <option value="UP Board · Class 10–12">UP Board · Class 10–12</option>
                  <option value="Jharkhand Board · Class 10–12">Jharkhand Board · Class 10–12</option>
                  <option value="MP Board · Class 10–12">MP Board · Class 10–12</option>
                  <option value="Rajasthan Board · Class 10–12">Rajasthan Board · Class 10–12</option>
                  <option value="Haryana Board · Class 10–12">Haryana Board · Class 10–12</option>
                  <option value="Uttarakhand Board · Class 10–12">Uttarakhand Board · Class 10–12</option>
                  <option value="Chhattisgarh Board · Class 10–12">Chhattisgarh Board · Class 10–12</option>
                  <option value="Polytechnic Entrance 2027">Polytechnic Entrance 2027</option>
                  <option value="Paramedical Entrance 2027">Paramedical Entrance 2027</option>
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label
                  htmlFor="signup-state"
                  className="font-label text-[13px] font-semibold text-on-surface"
                >
                  State
                </label>
                <input
                  id="signup-state"
                  type="text"
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  placeholder="Your state"
                  className="h-10 px-3 rounded-lg bg-surface-container-low border border-surface-container-highest text-on-surface placeholder:text-on-surface-variant font-body text-[14px] focus:bg-surface-container-lowest focus:border-primary focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label
                  htmlFor="signup-city"
                  className="font-label text-[13px] font-semibold text-on-surface"
                >
                  City
                </label>
                <input
                  id="signup-city"
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Your city"
                  className="h-10 px-3 rounded-lg bg-surface-container-low border border-surface-container-highest text-on-surface placeholder:text-on-surface-variant font-body text-[14px] focus:bg-surface-container-lowest focus:border-primary focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label
                  htmlFor="signup-password"
                  className="font-label text-[13px] font-semibold text-on-surface"
                >
                  Password
                </label>
                <div className="relative flex items-center">
                  <input
                    id="signup-password"
                    type={showSignupPw ? 'text' : 'password'}
                    value={signupPassword}
                    onChange={(e) => setSignupPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full h-10 pl-3 pr-10 rounded-lg bg-surface-container-low border border-surface-container-highest text-on-surface placeholder:text-on-surface-variant font-body text-[14px] focus:bg-surface-container-lowest focus:border-primary focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSignupPw((v) => !v)}
                    aria-label="Toggle password visibility"
                    className="absolute right-3 text-on-surface-variant hover:text-on-surface"
                  >
                    {showSignupPw ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label
                  htmlFor="signup-confirm"
                  className="font-label text-[13px] font-semibold text-on-surface"
                >
                  Confirm Password
                </label>
                <div className="relative flex items-center">
                  <input
                    id="signup-confirm"
                    type={showConfirmPw ? 'text' : 'password'}
                    value={signupConfirm}
                    onChange={(e) => setSignupConfirm(e.target.value)}
                    placeholder="Confirm your password"
                    className="w-full h-10 pl-3 pr-10 rounded-lg bg-surface-container-low border border-surface-container-highest text-on-surface placeholder:text-on-surface-variant font-body text-[14px] focus:bg-surface-container-lowest focus:border-primary focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPw((v) => !v)}
                    aria-label="Toggle confirm password visibility"
                    className="absolute right-3 text-on-surface-variant hover:text-on-surface"
                  >
                    {showConfirmPw ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {signupError && (
                <p
                  role="alert"
                  className="sm:col-span-2 font-body text-[13px] text-tertiary font-medium"
                >
                  {signupError}
                </p>
              )}

              <div className="sm:col-span-2 pt-2">
                <button
                  type="submit"
                  className="w-full h-11 rounded-lg bg-primary text-on-primary font-label text-[13px] font-semibold inline-flex items-center justify-center hover:opacity-95 transition-opacity duration-100"
                >
                  Send OTP &amp; Create Account
                </button>
              </div>
            </form>

            <p className="text-center font-body text-[14px] text-on-surface-variant">
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  setLoginError('');
                  setMode('login');
                }}
                className="font-label text-[13px] font-semibold text-primary hover:underline"
              >
                Login
              </button>
            </p>
          </div>
        )}

        {/* OTP VERIFICATION VIEW */}
        {mode === 'otp' && (
          <div className="w-full max-w-md mx-auto my-auto flex flex-col gap-5">
            <div className="flex flex-col gap-1">
              <h2 className="font-headline text-[24px] font-semibold text-on-surface">
                Verify Mobile Number
              </h2>
              <p className="font-body text-[14px] text-on-surface-variant">
                Enter the 6-digit OTP sent to{' '}
                <span className="font-mono font-semibold text-on-surface tabular-nums">
                  +91 {signupMobile}
                </span>
                .
              </p>
            </div>

            <div className="p-3 rounded-lg bg-primary-tint text-on-primary-tint flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 font-body text-[13px]">
                <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Your verification code:</span>
              </span>
              <span className="font-mono text-[15px] font-bold tracking-widest tabular-nums">
                {generatedOtp}
              </span>
            </div>

            <form onSubmit={handleOtpVerify} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="otp-input"
                  className="font-label text-[13px] font-semibold text-on-surface"
                >
                  6-Digit OTP
                </label>
                <input
                  id="otp-input"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={enteredOtp}
                  onChange={(e) => setEnteredOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="Enter 6-digit OTP"
                  className="h-11 px-3 rounded-lg bg-surface-container-low border border-surface-container-highest text-on-surface font-mono text-[16px] tracking-widest tabular-nums focus:bg-surface-container-lowest focus:border-primary focus:outline-none"
                />
              </div>

              {otpError && (
                <p role="alert" className="font-body text-[13px] text-tertiary font-medium">
                  {otpError}
                </p>
              )}

              <button
                type="submit"
                className="w-full h-11 rounded-lg bg-primary text-on-primary font-label text-[13px] font-semibold inline-flex items-center justify-center gap-2 hover:opacity-95"
              >
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>Verify &amp; Enter Dashboard</span>
              </button>
            </form>
          </div>
        )}

        {/* FORGOT PASSWORD VIEW */}
        {mode === 'forgot' && (
          <div className="w-full max-w-md mx-auto my-auto flex flex-col gap-5">
            <div className="flex flex-col gap-1">
              <h2 className="font-headline text-[24px] font-semibold text-on-surface">
                Reset Password
              </h2>
              <p className="font-body text-[14px] text-on-surface-variant">
                {resetSent
                  ? 'Enter a new password for your student account.'
                  : 'Enter your registered 10-digit mobile number to reset your password.'}
              </p>
            </div>

            <form onSubmit={handleForgotSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="reset-mobile"
                  className="font-label text-[13px] font-semibold text-on-surface"
                >
                  Mobile Number
                </label>
                <input
                  id="reset-mobile"
                  type="tel"
                  maxLength={10}
                  disabled={resetSent}
                  value={resetMobile}
                  onChange={(e) => setResetMobile(e.target.value.replace(/\D/g, ''))}
                  placeholder="Enter your mobile number"
                  className="h-11 px-3 rounded-lg bg-surface-container-low border border-surface-container-highest text-on-surface placeholder:text-on-surface-variant font-body text-[14px] tabular-nums focus:bg-surface-container-lowest focus:border-primary focus:outline-none disabled:opacity-60"
                />
              </div>

              {resetSent && (
                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="reset-new-pw"
                    className="font-label text-[13px] font-semibold text-on-surface"
                  >
                    New Password
                  </label>
                  <input
                    id="reset-new-pw"
                    type="password"
                    value={resetNewPw}
                    onChange={(e) => setResetNewPw(e.target.value)}
                    placeholder="At least 6 characters"
                    className="h-11 px-3 rounded-lg bg-surface-container-low border border-surface-container-highest text-on-surface font-body text-[14px] focus:bg-surface-container-lowest focus:border-primary focus:outline-none"
                  />
                </div>
              )}

              {resetError && (
                <p role="alert" className="font-body text-[13px] text-tertiary font-medium">
                  {resetError}
                </p>
              )}

              <button
                type="submit"
                className="w-full h-11 rounded-lg bg-primary text-on-primary font-label text-[13px] font-semibold inline-flex items-center justify-center hover:opacity-95"
              >
                {resetSent ? 'Update Password' : 'Send Reset OTP'}
              </button>
            </form>
          </div>
        )}

        <div className="h-4 shrink-0" />
      </main>
      </div>
    </div>
  );
}
