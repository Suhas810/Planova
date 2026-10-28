import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, ArrowRight, AlertCircle, Sparkles } from 'lucide-react';
import { useAuth } from '../features/auth/AuthContext';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string; general?: string }>({});
  const validate = (): boolean => {
    const newErrors: { email?: string; password?: string } = {};

    if (!email.trim()) {
      newErrors.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      newErrors.email = 'Please provide a valid email address.';
    }

    if (!password) {
      newErrors.password = 'Password is required.';
    } else if (password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    setErrors({});

    try {
      await login({ email: email.trim(), password });
      let target = '/dashboard';
      const state = location.state as { from?: { pathname?: string; search?: string; hash?: string } | string } | null;
      if (state?.from) {
        if (typeof state.from === 'string') {
          target = state.from;
        } else if (typeof state.from === 'object' && state.from.pathname) {
          target = `${state.from.pathname}${state.from.search || ''}${state.from.hash || ''}`;
        }
      }
      const authRoutes = ['/login', '/signup', '/register', '/forgot-password', '/'];
      if (!target || authRoutes.includes(target)) {
        target = '/dashboard';
      }
      navigate(target, { replace: true });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Invalid credentials. Please verify and try again.';
      setErrors({ general: message });
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface-base flex flex-col justify-center py-12 sm:px-6 lg:px-8 animate-fadeIn">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        {/* Subtle Brand Monogram */}
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-brand-600 dark:bg-[#24392B] dark:border dark:border-[#7FA88A]/40 text-white dark:text-[#7FA88A] shadow-xs mb-4">
          <Sparkles className="w-6 h-6" aria-hidden="true" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-navy-950 dark:text-[#F2F4EF] font-serif">
          Sign in to Planova
        </h1>
        <p className="mt-2 text-xs sm:text-sm text-navy-600 dark:text-[#A7B2A8] max-w-sm mx-auto">
          Welcome back. Manage your celebrations, intelligent budgets, and curated vendor lists.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-0">
        <div className="bg-surface-card py-8 px-6 sm:px-8 border border-surface-border rounded-card shadow-card">
          {errors.general && (
            <div
              role="alert"
              className="mb-5 p-3.5 bg-rose-50 dark:bg-[#271415] border border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-200 rounded-lg text-xs flex items-start gap-2.5 animate-fadeIn"
            >
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              <span>{errors.general}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <Input
                label="Email Address"
                type="email"
                id="login-email"
                autoComplete="email"
                placeholder="planner@planova.ai"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={errors.email}
                leftIcon={<Mail className="w-4 h-4" />}
                required
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label
                  htmlFor="login-password"
                  className="block text-xs font-semibold text-navy-800 dark:text-[#A7B2A8] uppercase tracking-wider"
                >
                  Password <span className="text-rose-600 dark:text-rose-400 ml-0.5">*</span>
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-medium text-brand-600 dark:text-[#7FA88A] hover:text-brand-700 dark:hover:text-[#96B9A0] focus-visible:outline-none focus-visible:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  error={errors.password}
                  leftIcon={<Lock className="w-4 h-4" />}
                  rightIcon={
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="p-1 text-navy-500 hover:text-navy-800 dark:text-[#828E83] dark:hover:text-[#F2F4EF] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-500 rounded"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  }
                  required
                />
              </div>
            </div>

            <div className="pt-2">
              <Button
                type="submit"
                variant="primary"
                size="md"
                isLoading={isSubmitting}
                className="w-full"
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                Sign In
              </Button>
            </div>
          </form>

          <div className="mt-6 pt-5 border-t border-surface-border text-center">
            <p className="text-xs text-navy-600 dark:text-[#A7B2A8]">
              New to Planova?{' '}
              <Link
                to="/register"
                className="font-semibold text-brand-600 dark:text-[#7FA88A] hover:text-brand-700 dark:hover:text-[#96B9A0] focus-visible:outline-none focus-visible:underline"
              >
                Create an account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
