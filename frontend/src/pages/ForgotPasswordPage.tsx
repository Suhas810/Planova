import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowLeft, ArrowRight, AlertCircle, CheckCircle2, Sparkles } from 'lucide-react';
import { apiClient } from '../services/apiClient';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setError('Email address is required.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please provide a valid email address.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      await apiClient.forgotPassword(email.trim());
      setIsSuccess(true);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unable to submit request. Please try again.';
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface-base flex flex-col justify-center py-12 sm:px-6 lg:px-8 animate-fadeIn">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-brand-600 dark:bg-[#24392B] dark:border dark:border-[#7FA88A]/40 text-white dark:text-[#7FA88A] shadow-xs mb-4">
          <Sparkles className="w-6 h-6" aria-hidden="true" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-navy-950 dark:text-[#F2F4EF] font-serif">
          Reset your password
        </h1>
        <p className="mt-2 text-xs sm:text-sm text-navy-600 dark:text-[#A7B2A8] max-w-sm mx-auto">
          Enter the email address associated with your Planova account to receive reset instructions.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-0">
        <div className="bg-surface-card py-8 px-6 sm:px-8 border border-surface-border rounded-card shadow-card">
          {isSuccess ? (
            <div className="space-y-5 text-center animate-fadeIn">
              <div className="w-12 h-12 rounded-full bg-emerald-50 dark:bg-[#1E3325] text-emerald-700 dark:text-[#7FA88A] flex items-center justify-center mx-auto border border-emerald-200 dark:border-[#7FA88A]/40">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-navy-950 dark:text-[#F2F4EF]">Instructions Dispatched</h3>
                <p className="mt-1 text-xs text-navy-600 dark:text-[#A7B2A8] leading-relaxed">
                  If an account is associated with{' '}
                  <span className="font-semibold text-navy-900 dark:text-[#F2F4EF]">{email}</span>, you will receive password reset instructions shortly.
                </p>
              </div>
              <div className="pt-2">
                <Link to="/login">
                  <Button variant="outline" size="md" className="w-full" leftIcon={<ArrowLeft className="w-4 h-4" />}>
                    Return to sign in
                  </Button>
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {error && (
                <div
                  role="alert"
                  className="p-3.5 bg-rose-50 dark:bg-[#271415] border border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-200 rounded-lg text-xs flex items-start gap-2.5 animate-fadeIn"
                >
                  <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <div>
                <Input
                  label="Registered Email Address"
                  type="email"
                  id="forgot-email"
                  autoComplete="email"
                  placeholder="planner@planova.ai"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError(null);
                  }}
                  leftIcon={<Mail className="w-4 h-4" />}
                  required
                />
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
                  Send Reset Link
                </Button>
              </div>

              <div className="pt-3 text-center">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700 dark:text-[#7FA88A] hover:text-brand-900 dark:hover:text-[#96B9A0] focus-visible:outline-none focus-visible:underline"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to sign in</span>
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
