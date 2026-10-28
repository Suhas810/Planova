import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  ArrowRight,
  Compass,
  CheckCircle2,
  Menu,
  X,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { useAuth } from '../features/auth/AuthContext';
import { ProductShowcase } from '../features/landing/ProductShowcase';
import { CapabilitiesBento } from '../features/landing/CapabilitiesBento';
import { WorkflowSection } from '../features/landing/WorkflowSection';
import { ProductDetailsSection } from '../features/landing/ProductDetailsSection';
import { ResponsibleAiSection } from '../features/landing/ResponsibleAiSection';

export function LandingPage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Close mobile drawer on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    if (mobileMenuOpen) {
      window.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [mobileMenuOpen]);

  return (
    <div className="dark min-h-screen bg-[#101411] text-[#F3F4EF] flex flex-col selection:bg-brand-500/25 selection:text-content-primary">
      {/* 1. Refined Navigation Header */}
      <header className="h-20 border-b border-surface-border bg-surface-card/90 backdrop-blur-md sticky top-0 z-50 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex items-center justify-between">
          {/* Logo & Brand Identity */}
          <Link
            to="/"
            className="flex items-center gap-3 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7FA88A] rounded-lg"
          >
            <div className="w-10 h-10 rounded-xl bg-brand-600 dark:bg-[#24392B] dark:border dark:border-[#7FA88A]/40 text-white dark:text-[#7FA88A] flex items-center justify-center shadow-xs transition-transform group-hover:scale-105">
              <Sparkles className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <span className="text-xl font-bold tracking-tight text-navy-950 dark:text-[#F2F4EF] font-serif leading-none block">
                Planova AI
              </span>
              <span className="text-[11px] font-semibold text-navy-600 dark:text-[#828E83] tracking-tight">
                Your vision. Our intelligence.
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-8 text-sm font-semibold text-navy-700 dark:text-[#A7B2A8]">
            <a href="#capabilities" className="hover:text-brand-600 dark:hover:text-[#F2F4EF] transition-colors">
              Capabilities
            </a>
            <a href="#showcase" className="hover:text-brand-600 dark:hover:text-[#F2F4EF] transition-colors">
              Live Showcase
            </a>
            <a href="#workflow" className="hover:text-brand-600 dark:hover:text-[#F2F4EF] transition-colors">
              Workflow
            </a>
            <a href="#product-details" className="hover:text-brand-600 dark:hover:text-[#F2F4EF] transition-colors">
              Deep Dive
            </a>
            <a href="#responsible-ai" className="hover:text-brand-600 dark:hover:text-[#F2F4EF] transition-colors">
              Responsible AI
            </a>
          </nav>

          {/* Desktop Right Action Buttons */}
          <div className="hidden sm:flex items-center gap-3">
            {isAuthenticated ? (
              <Button
                onClick={() => navigate('/dashboard')}
                variant="primary"
                size="sm"
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                Go to Workspace
              </Button>
            ) : (
              <div className="flex items-center gap-2">
                <Link to="/login">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-navy-800 dark:text-[#A7B2A8] hover:text-navy-950 dark:hover:text-[#F2F4EF]"
                  >
                    Sign In
                  </Button>
                </Link>
                <Link to="/register">
                  <Button
                    variant="primary"
                    size="sm"
                    rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                  >
                    Get Started Free
                  </Button>
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Menu Trigger Button */}
          <div className="flex items-center gap-2 sm:hidden">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-navy-700 dark:text-[#A7B2A8] hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7FA88A]"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="sm:hidden border-b border-surface-border bg-surface-card px-4 pt-3 pb-6 space-y-4 shadow-xl animate-fade-in">
            <nav className="flex flex-col space-y-2 text-sm font-semibold text-navy-800 dark:text-[#A7B2A8]">
              <a
                href="#capabilities"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg hover:bg-surface-subtle"
              >
                Capabilities
              </a>
              <a
                href="#showcase"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg hover:bg-surface-subtle"
              >
                Live Showcase
              </a>
              <a
                href="#workflow"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg hover:bg-surface-subtle"
              >
                Workflow
              </a>
              <a
                href="#product-details"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg hover:bg-surface-subtle"
              >
                Deep Dive
              </a>
              <a
                href="#responsible-ai"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg hover:bg-surface-subtle"
              >
                Responsible AI
              </a>
            </nav>

            <div className="pt-2 border-t border-surface-border flex flex-col gap-2">
              {isAuthenticated ? (
                <Button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    navigate('/dashboard');
                  }}
                  variant="primary"
                  className="w-full"
                >
                  Go to Workspace
                </Button>
              ) : (
                <>
                  <Link to="/login" onClick={() => setMobileMenuOpen(false)} className="w-full">
                    <Button variant="outline" className="w-full">
                      Sign In
                    </Button>
                  </Link>
                  <Link to="/register" onClick={() => setMobileMenuOpen(false)} className="w-full">
                    <Button variant="primary" className="w-full">
                      Get Started Free
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* 2. Hero Section with Ambient Glow & Animated Stagger */}
      <section className="relative pt-16 sm:pt-24 pb-20 sm:pb-32 px-4 sm:px-6 lg:px-8 border-b border-surface-border overflow-hidden">
        {/* Subtle radial green ambient glow behind hero content */}
        <div
          aria-hidden="true"
          className="absolute -top-40 left-1/2 -translate-x-1/2 w-[800px] h-[550px] bg-[radial-gradient(ellipse_60%_50%_at_50%_0%,rgba(127,168,138,0.16),transparent_70%)] pointer-events-none animate-glow-pulse"
        />

        {/* Fine dark grid texture overlay */}
        <div aria-hidden="true" className="absolute inset-0 bg-grid-pattern opacity-40 pointer-events-none" />

        <div className="relative max-w-5xl mx-auto text-center space-y-6">
          {/* Architectural Badge */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-surface-subtle border border-surface-border text-navy-800 dark:text-[#A7B2A8] text-xs font-semibold tracking-wide animate-fade-up">
            <Compass className="w-4 h-4 text-brand-600 dark:text-[#7FA88A]" />
            <span>Event & Celebration Architecture</span>
          </div>

          {/* Primary Headline with Deliberate Line Breaks & Editorial Serif */}
          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-bold tracking-tight text-navy-950 dark:text-[#F2F4EF] font-serif leading-[1.12] animate-fade-up animate-stagger-1">
            Every detail planned. <br />
            <span className="italic font-normal text-brand-600 dark:text-[#7FA88A]">
              Every celebration yours.
            </span>
          </h1>

          {/* Product-Focused Supporting Description */}
          <p className="text-base sm:text-lg text-navy-700 dark:text-[#A7B2A8] max-w-2xl mx-auto leading-relaxed animate-fade-up animate-stagger-2">
            Planova AI unites grounded intelligence with exact decimal budgeting, countdown milestone roadmaps, and isolated PostgreSQL storage. Designed for planners who value calm precision over guesswork.
          </p>

          {/* Primary & Secondary Call-To-Action Buttons */}
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 animate-fade-up animate-stagger-3">
            <Link to={isAuthenticated ? '/dashboard' : '/register'} className="w-full sm:w-auto">
              <Button
                variant="primary"
                size="lg"
                className="w-full sm:w-auto px-8"
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                {isAuthenticated ? 'Open Workspace' : 'Begin Planning Free'}
              </Button>
            </Link>
            <a href="#showcase" className="w-full sm:w-auto">
              <Button
                variant="outline"
                size="lg"
                className="w-full sm:w-auto"
                leftIcon={<Sparkles className="w-4 h-4 text-brand-600 dark:text-[#7FA88A]" />}
              >
                Explore Interactive Showcase
              </Button>
            </a>
          </div>

          {/* Value Assurances Badges */}
          <div className="pt-6 flex flex-wrap items-center justify-center gap-6 sm:gap-8 text-xs font-semibold text-navy-700 dark:text-[#A7B2A8] animate-fade-up animate-stagger-4">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-brand-600 dark:text-[#7FA88A]" />
              <span>Exact Decimal Calculations</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-brand-600 dark:text-[#7FA88A]" />
              <span>Countdown Task Roadmaps</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-brand-600 dark:text-[#7FA88A]" />
              <span>Isolated PostgreSQL Storage</span>
            </div>
          </div>
        </div>

        {/* 3. Product Showcase Component Embedded in Hero Flow */}
        <div id="showcase" className="relative max-w-6xl mx-auto mt-14 sm:mt-20 scroll-mt-24 animate-fade-up animate-stagger-4">
          <ProductShowcase />
        </div>
      </section>

      {/* 4. Product Capabilities Bento Grid */}
      <CapabilitiesBento />

      {/* 5. Progressive Four-Stage Workflow */}
      <WorkflowSection />

      {/* 6. Product Deep Dive Feature Spotlights */}
      <ProductDetailsSection />

      {/* 7. Responsible AI & Transparency Standards */}
      <ResponsibleAiSection />

      {/* 8. Final High-Contrast Call to Action */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 border-t border-surface-border bg-surface-card relative overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(ellipse_70%_50%_at_50%_100%,rgba(127,168,138,0.12),transparent_70%)] pointer-events-none"
        />

        <div className="relative max-w-4xl mx-auto text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-surface-subtle border border-surface-border text-xs font-semibold text-[#7FA88A]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Ready When You Are</span>
          </div>

          <h2 className="text-3xl sm:text-5xl font-bold text-navy-950 dark:text-[#F2F4EF] font-serif leading-tight">
            Bring composure to your next celebration
          </h2>

          <p className="text-sm sm:text-base text-navy-700 dark:text-[#A7B2A8] max-w-xl mx-auto leading-relaxed">
            Start organizing your upcoming gathering today with structured budgets, milestone checklists, and grounded AI synthesis.
          </p>

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link to={isAuthenticated ? '/dashboard' : '/register'}>
              <Button
                variant="primary"
                size="lg"
                className="px-8"
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                {isAuthenticated ? 'Open Dashboard' : 'Get Started Free'}
              </Button>
            </Link>
            {!isAuthenticated && (
              <Link to="/login">
                <Button variant="outline" size="lg" className="px-6">
                  Sign In to Workspace
                </Button>
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* 9. Premium SaaS Footer */}
      <footer className="mt-auto border-t border-surface-border bg-surface-card py-12 px-4 sm:px-6 lg:px-8 transition-colors">
        <div className="max-w-7xl mx-auto space-y-10">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-8">
            {/* Brand identity column */}
            <div className="lg:col-span-2 space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-brand-600 dark:bg-[#24392B] dark:border dark:border-[#7FA88A]/40 text-white dark:text-[#7FA88A] flex items-center justify-center">
                  <Sparkles className="w-4 h-4" />
                </div>
                <span className="font-bold text-navy-950 dark:text-[#F2F4EF] font-serif text-lg">
                  Planova AI
                </span>
              </div>
              <p className="text-xs text-navy-600 dark:text-[#828E83] leading-relaxed max-w-sm">
                Your vision. Our intelligence. Precision celebration architecture uniting grounded AI planning, deterministic decimal budgets, and milestone roadmaps.
              </p>
            </div>

            {/* Column 1: Product Navigation */}
            <div className="space-y-3 text-xs">
              <p className="font-bold uppercase tracking-wider text-navy-950 dark:text-[#F2F4EF]">
                Product
              </p>
              <ul className="space-y-2 text-navy-600 dark:text-[#A7B2A8]">
                <li>
                  <a href="#capabilities" className="hover:text-navy-950 dark:hover:text-[#F2F4EF] transition-colors">
                    Capabilities
                  </a>
                </li>
                <li>
                  <a href="#showcase" className="hover:text-navy-950 dark:hover:text-[#F2F4EF] transition-colors">
                    Live Showcase
                  </a>
                </li>
                <li>
                  <a href="#workflow" className="hover:text-navy-950 dark:hover:text-[#F2F4EF] transition-colors">
                    Workflow
                  </a>
                </li>
                <li>
                  <a href="#product-details" className="hover:text-navy-950 dark:hover:text-[#F2F4EF] transition-colors">
                    Deep Dive
                  </a>
                </li>
              </ul>
            </div>

            {/* Column 2: Application Features */}
            <div className="space-y-3 text-xs">
              <p className="font-bold uppercase tracking-wider text-navy-950 dark:text-[#F2F4EF]">
                Workspaces
              </p>
              <ul className="space-y-2 text-navy-600 dark:text-[#A7B2A8]">
                <li>
                  <Link to="/dashboard" className="hover:text-navy-950 dark:hover:text-[#F2F4EF] transition-colors">
                    Event Portfolio
                  </Link>
                </li>
                <li>
                  <Link to="/planner" className="hover:text-navy-950 dark:hover:text-[#F2F4EF] transition-colors">
                    Planning Studio
                  </Link>
                </li>
                <li>
                  <Link to="/budget" className="hover:text-navy-950 dark:hover:text-[#F2F4EF] transition-colors">
                    Decimal Financials
                  </Link>
                </li>
                <li>
                  <Link to="/timeline" className="hover:text-navy-950 dark:hover:text-[#F2F4EF] transition-colors">
                    Countdown Checklists
                  </Link>
                </li>
              </ul>
            </div>

            {/* Column 3: Trust & Privacy */}
            <div className="space-y-3 text-xs">
              <p className="font-bold uppercase tracking-wider text-navy-950 dark:text-[#F2F4EF]">
                Integrity & Privacy
              </p>
              <ul className="space-y-2 text-navy-600 dark:text-[#A7B2A8]">
                <li>
                  <a href="#responsible-ai" className="hover:text-navy-950 dark:hover:text-[#F2F4EF] transition-colors">
                    Responsible AI
                  </a>
                </li>
                <li>
                  <span className="text-[#828E83]">Thoughtful, transparent AI</span>
                </li>
                <li>
                  <span className="text-[#828E83]">Private, account-isolated events</span>
                </li>
                <li>
                  <span className="text-[#828E83]">Accessible, inclusive experience</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="pt-8 border-t border-surface-border flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-medium text-navy-600 dark:text-[#828E83]">
            <p>
              © {new Date().getFullYear()} Planova AI. All rights reserved. Your vision. Our intelligence.
            </p>
            <div className="flex items-center gap-6">
              <Link to="/login" className="hover:text-navy-950 dark:hover:text-[#F2F4EF] transition-colors">
                Sign In
              </Link>
              <Link to="/register" className="hover:text-navy-950 dark:hover:text-[#F2F4EF] transition-colors">
                Create Account
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
