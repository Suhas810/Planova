import { useState, useEffect, useRef, FormEvent, KeyboardEvent } from 'react';
import {
  Sparkles,
  Send,
  Users,
  Wallet,
  CheckCircle2,
  Circle,
  Trash2,
  Edit2,
  Info,
  Check,
  AlertCircle,
  Loader2,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { apiClient, extractFieldErrors } from '../services/apiClient';
import { EventPlanRequest, EventPlanResponse } from '../types/planner';
import { EventResponse } from '../types/event';

interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
  meta?: {
    guests?: number;
    budget?: number;
    currency?: string;
  };
}

export function PlannerPage() {
  // Associated event state
  const [events, setEvents] = useState<EventResponse[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>('');

  // Conversation history state
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'msg-welcome',
      sender: 'ai',
      text: 'Welcome to Planova Planning Studio. Describe your celebration concept, budget envelope, guest cap, and location aesthetic. I will synthesize an actionable blueprint with category allocations, countdown milestones, and vendor checklists.',
      timestamp: 'Just now',
    },
  ]);

  // Composer state
  const [promptInput, setPromptInput] = useState('');
  const [themePreferences, setThemePreferences] = useState('');
  const [specialRequirements, setSpecialRequirements] = useState('');
  const [eventName, setEventName] = useState('');
  const [location, setLocation] = useState('');
  const [showCustomSpecs, setShowCustomSpecs] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string | undefined>>({});

  const clearFieldError = (field: string) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const [currency, setCurrency] = useState<'USD' | 'INR' | 'EUR' | 'GBP'>('USD');
  const [guestCount, setGuestCount] = useState<number>(60);
  const [budgetEnvelope, setBudgetEnvelope] = useState<number>(80000);
  const [eventType, setEventType] = useState('birthday');

  // Generation status and request racing protection
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [planningMode, setPlanningMode] = useState<'live' | 'curated'>('live');
  const activeRequestIdRef = useRef<number>(0);

  // Active Plan Preview state (Right panel) - Start as null to avoid hardcoded fixed initial preview
  const [planResult, setPlanResult] = useState<EventPlanResponse | null>(null);

  // Right panel active tab
  const [activePreviewTab, setActivePreviewTab] = useState<'overview' | 'budget' | 'tasks' | 'vendors'>('overview');

  // Persistence status
  const [isSaved, setIsSaved] = useState(false);
  const [isApplying, setIsApplying] = useState(false);
  const [applyMessage, setApplyMessage] = useState<string | null>(null);

  // Editable states inside preview
  const [editingBudgetIndex, setEditingBudgetIndex] = useState<number | null>(null);
  const [editableBudgetAmount, setEditableBudgetAmount] = useState<number>(0);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Load events list for association
    apiClient.getEvents()
      .then((data) => {
        setEvents(data);
        if (data.length > 0) {
          setSelectedEventId(data[0].id);
        }
      })
      .catch(() => {});
  }, []);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isGenerating]);

  // Parameter extraction helper to sync typed free-form prompt with form controls
  const extractParametersFromPrompt = (text: string) => {
    // 1. Guest count
    const guestMatch = text.match(/\b(\d+)\s*(?:guests?|attendees?|people|pax)\b/i);
    if (guestMatch) {
      const g = parseInt(guestMatch[1], 10);
      if (g > 0) setGuestCount(g);
    }

    // 2. Currency
    if (/\b(?:inr|rs\.?|₹)\b/i.test(text)) {
      setCurrency('INR');
    } else if (/\b(?:usd|\$)\b/i.test(text)) {
      setCurrency('USD');
    } else if (/\b(?:eur|€)\b/i.test(text)) {
      setCurrency('EUR');
    } else if (/\b(?:gbp|£)\b/i.test(text)) {
      setCurrency('GBP');
    }

    // 3. Budget envelope
    const budgetMatch = text.match(/(?:inr|rs\.?|₹|\$|eur|€|gbp|£)\s*([\d,]+)/i)
      || text.match(/\bbudget\s*(?:of|is|:)?\s*(?:inr|rs\.?|₹|\$|eur|€|gbp|£)?\s*([\d,]+)/i)
      || text.match(/\bwithin\s*(?:inr|rs\.?|₹|\$|eur|€|gbp|£)?\s*([\d,]+)/i);
    if (budgetMatch) {
      const b = parseInt(budgetMatch[1].replace(/,/g, ''), 10);
      if (b > 0) setBudgetEnvelope(b);
    }

    // 4. Event type
    if (/\b(?:birthday|bday)\b/i.test(text)) {
      setEventType('birthday');
    } else if (/\b(?:wedding|nuptials?)\b/i.test(text)) {
      setEventType('wedding');
    } else if (/\b(?:corporate|conference|summit|hackathon|seminar)\b/i.test(text)) {
      setEventType('corporate');
    } else if (/\b(?:anniversary)\b/i.test(text)) {
      setEventType('anniversary');
    } else if (/\b(?:gala|fundraiser|charity)\b/i.test(text)) {
      setEventType('gala');
    } else if (/\b(?:dinner|dinner\s*party)\b/i.test(text)) {
      setEventType('dinner_party');
    } else if (/\b(?:baby\s*shower)\b/i.test(text)) {
      setEventType('baby_shower');
    }
  };

  // Suggested prompt actions - realistic and diverse celebration scenarios
  const suggestedPrompts = [
    {
      title: 'Garden Birthday',
      text: 'Plan a garden birthday celebration for 60 guests within ₹80,000 with organic floral design.',
      currency: 'INR' as const,
      budget: 80000,
      guests: 60,
      type: 'birthday',
      theme: 'Organic Botanical Garden & Warm Brass Accents',
      location: 'Delhi Botanical Grounds',
      special: 'Vegetarian farm-to-table options and live acoustic accompaniment',
    },
    {
      title: 'Corporate Tech Summit',
      text: 'Plan a corporate technology conference for 250 attendees within ₹500,000 with keynote stage and live streaming.',
      currency: 'INR' as const,
      budget: 500000,
      guests: 250,
      type: 'corporate',
      theme: 'Contemporary Innovation & Slate Tech Hall',
      location: 'Bangalore Innovation Convention Center',
      special: 'High-density Wi-Fi, dual 4K LED stage backdrop, and allergen-safe lunch boxes',
    },
    {
      title: 'Intimate Vineyard Wedding',
      text: 'Plan an intimate vineyard wedding for 40 guests within ₹200,000 with scenic sunset ceremony and local wine pairings.',
      currency: 'INR' as const,
      budget: 200000,
      guests: 40,
      type: 'wedding',
      theme: 'Rustic Vineyard & Golden Amber Sunset',
      location: 'Nashik Valley Vineyards',
      special: 'Sunset ceremony lawn, gluten-free dessert table, and sommelier wine pairings',
    },
  ];

  const handleSelectSuggestedPrompt = (p: typeof suggestedPrompts[0]) => {
    setPromptInput(p.text);
    setCurrency(p.currency);
    setBudgetEnvelope(p.budget);
    setGuestCount(p.guests);
    setEventType(p.type);
    setThemePreferences(p.theme);
    setSpecialRequirements(p.special);
    setLocation(p.location);
    setEventName(p.title);
    setFieldErrors({});
    setGenerationError(null);
  };

  const handleSendPrompt = async (e?: FormEvent, mode: 'live' | 'curated' = 'live') => {
    if (e) e.preventDefault();
    const prompt = promptInput.trim();
    if (!prompt || isGenerating) return;

    // Client-side field limit validation
    const validationErrors: Record<string, string> = {};
    if (themePreferences.length > 500) {
      validationErrors.theme_preferences = `Theme preferences must not exceed 500 characters (currently ${themePreferences.length}).`;
    }
    if (specialRequirements.length > 1000) {
      validationErrors.special_requirements = `Special requirements must not exceed 1000 characters (currently ${specialRequirements.length}).`;
    }
    if (prompt.length > 2000) {
      validationErrors.prompt = `Planning prompt must not exceed 2000 characters (currently ${prompt.length}).`;
    }
    if (guestCount < 1) {
      validationErrors.guest_count = 'Guest count must be at least 1.';
    }
    if (budgetEnvelope < 0) {
      validationErrors.budget = 'Budget must be zero or positive.';
    }

    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      if (validationErrors.theme_preferences || validationErrors.special_requirements) {
        setShowCustomSpecs(true);
      }
      setGenerationError('Please correct the validation errors highlighted next to the relevant fields.');
      return;
    }

    setFieldErrors({});
    const requestId = ++activeRequestIdRef.current;

    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      sender: 'user',
      text: mode === 'curated' ? `${prompt} [Mode: Curated Rules Blueprint]` : prompt,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      meta: {
        guests: guestCount,
        budget: budgetEnvelope,
        currency,
      },
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsGenerating(true);
    setGenerationError(null);
    setIsSaved(false);
    setApplyMessage(null);
    // Reset previous preview to prevent stale data lingering
    setPlanResult(null);

    // Compute a safe, non-blank event name (min 3, max 150 characters)
    const finalEventName = eventName.trim()
      || (themePreferences.trim() ? themePreferences.trim().slice(0, 50) : `${eventType.charAt(0).toUpperCase() + eventType.slice(1)} Celebration`);

    try {
      // Execute request with backend AI endpoint - map each field to its distinct property
      const planRequest: EventPlanRequest = {
        event_name: finalEventName,
        event_type: eventType as any,
        event_date: new Date(Date.now() + 60 * 24 * 3600 * 1000).toISOString().split('T')[0],
        location: location.trim() || undefined,
        guest_count: Number(guestCount),
        budget: Number(budgetEnvelope),
        currency,
        theme_preferences: themePreferences.trim() || undefined,
        special_requirements: specialRequirements.trim() || undefined,
        prompt: prompt,
      };

      let response: EventPlanResponse;
      let usedFallbackDueToError: string | null = null;

      if (mode === 'curated') {
        response = await apiClient.generateSamplePlan(planRequest);
      } else {
        try {
          response = await apiClient.generatePlan(planRequest);
        } catch (err: unknown) {
          const extracted = extractFieldErrors(err);
          // If 422 user validation error, do not fallback - rethrow to show field error!
          if (Object.keys(extracted).length > 0) {
            throw err;
          }
          // Upstream provider error (e.g. HF status 400 / 402 / 502 / 503 / 504 / timeout)
          const errorMsg = err instanceof Error ? err.message : 'Live AI model unavailable';
          usedFallbackDueToError = errorMsg;

          // Generate tailored offline blueprint as an explicitly labelled fallback
          response = await apiClient.generateSamplePlan(planRequest);
          response.notice = `Curated blueprint generated using Planova's offline planning intelligence (Live AI provider returned: ${errorMsg.slice(0, 160)}).`;
        }
      }

      // Discard stale out-of-order response
      if (activeRequestIdRef.current !== requestId) return;

      setPlanResult(response);

      let aiMsgText: string;
      if (usedFallbackDueToError) {
        aiMsgText = `⚠️ Live AI service notice (${usedFallbackDueToError.slice(0, 120)}...). Generated an input-specific Curated Blueprint (Offline Mode) for "${response.recommended_theme}". Calibrated ${response.budget_breakdown.length} budget allocations and ${response.task_checklist.length} milestones for ${planRequest.guest_count} guests in ${planRequest.currency}.`;
        setGenerationError(`Live AI service notice: ${usedFallbackDueToError.slice(0, 140)}. Loaded Curated Blueprint (Offline Mode).`);
      } else if (response.is_sample) {
        aiMsgText = `📋 Generated Curated Blueprint (Offline Mode) for "${response.recommended_theme}". Calibrated ${response.budget_breakdown.length} budget allocations and ${response.task_checklist.length} countdown tasks for ${planRequest.guest_count} guests in ${planRequest.currency}.`;
      } else {
        aiMsgText = `✨ Live AI blueprint synthesized for "${response.recommended_theme}". Structured ${response.budget_breakdown.length} budget envelopes and ${response.task_checklist.length} countdown tasks for ${planRequest.guest_count} guests.`;
      }

      const aiMsg: ChatMessage = {
        id: `msg-${Date.now() + 1}`,
        sender: 'ai',
        text: aiMsgText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, aiMsg]);
      setPromptInput('');
    } catch (err: unknown) {
      if (activeRequestIdRef.current !== requestId) return;

      const extracted = extractFieldErrors(err);
      if (Object.keys(extracted).length > 0) {
        setFieldErrors(extracted);
        if (extracted.theme_preferences || extracted.special_requirements) {
          setShowCustomSpecs(true);
        }
        setGenerationError('Please correct the validation errors highlighted next to the relevant fields.');
      } else {
        const msg = err instanceof Error ? err.message : 'AI synthesis could not complete.';
        setGenerationError(msg);

        const errorAiMsg: ChatMessage = {
          id: `msg-${Date.now() + 1}`,
          sender: 'ai',
          text: `⚠️ Live AI planning service unavailable: ${msg}\n\nYou can retry or generate a tailored Curated Blueprint using Planova's offline planning intelligence.`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        setMessages((prev) => [...prev, errorAiMsg]);
      }
    } finally {
      if (activeRequestIdRef.current === requestId) {
        setIsGenerating(false);
      }
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendPrompt(undefined, planningMode);
    }
  };

  // Editable item handlers in right panel
  const handleToggleTask = (taskIndex: number) => {
    if (!planResult) return;
    setIsSaved(false);
    setPlanResult((prev) => {
      if (!prev) return null;
      const updated = [...prev.task_checklist];
      // Toggle custom client status simulation
      const current = updated[taskIndex];
      updated[taskIndex] = {
        ...current,
        deadline_hint: current.deadline_hint?.includes('Completed')
          ? current.deadline_hint.replace(' (Completed)', '')
          : `${current.deadline_hint} (Completed)`,
      };
      return { ...prev, task_checklist: updated };
    });
  };

  const handleDeleteTask = (taskIndex: number) => {
    if (!planResult) return;
    setIsSaved(false);
    setPlanResult((prev) => {
      if (!prev) return null;
      const updated = prev.task_checklist.filter((_, idx) => idx !== taskIndex);
      return { ...prev, task_checklist: updated };
    });
  };

  const handleSaveBudgetEdit = (index: number) => {
    if (!planResult) return;
    setIsSaved(false);
    setPlanResult((prev) => {
      if (!prev) return null;
      const updated = [...prev.budget_breakdown];
      updated[index] = {
        ...updated[index],
        estimated_amount: editableBudgetAmount,
      };
      const newTotal = updated.reduce((sum, item) => sum + Number(item.estimated_amount), 0);
      return {
        ...prev,
        budget_breakdown: updated,
        total_estimated_budget: newTotal,
      };
    });
    setEditingBudgetIndex(null);
  };

  // Explicit Save / Apply Plan action
  const handleApplyToEvent = async () => {
    if (!planResult) return;
    setIsApplying(true);
    setApplyMessage(null);

    try {
      if (selectedEventId) {
        // Import tasks to existing event
        const taskPayloads = planResult.task_checklist.map((item) => ({
          title: item.title,
          category: item.category || 'General',
          priority: (['low', 'medium', 'high', 'urgent'].includes(item.priority.toLowerCase())
            ? item.priority.toLowerCase()
            : 'medium') as 'low' | 'medium' | 'high' | 'urgent',
          status: 'todo' as const,
          description: item.deadline_hint ? `Phase: ${item.deadline_hint}` : null,
        }));
        await apiClient.importTasks(selectedEventId, taskPayloads);
        setIsSaved(true);
        setApplyMessage(`Plan successfully applied! Imported ${taskPayloads.length} tasks to selected event.`);
      } else {
        // Create new celebration from plan
        const newEvent = await apiClient.createEvent({
          title: planResult.recommended_theme,
          event_type: eventType as any,
          date: new Date(Date.now() + 60 * 24 * 3600 * 1000).toISOString().split('T')[0],
          guest_count: Number(guestCount),
          budget_total: Number(planResult.total_estimated_budget),
          currency: planResult.currency,
          location: 'Outdoor Botanical Grounds',
        });
        setSelectedEventId(newEvent.id);
        setIsSaved(true);
        setApplyMessage(`Created new celebration "${newEvent.title}" with synthesized blueprint!`);
      }
    } catch (err: unknown) {
      setApplyMessage(err instanceof Error ? err.message : 'Failed to apply plan.');
    } finally {
      setIsApplying(false);
    }
  };

  return (
    <div className="h-[calc(100vh-5.5rem)] flex flex-col space-y-3 animate-fade-in">
      {/* 1. Studio Workspace Top Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-surface-card border border-surface-border shrink-0 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-brand-600 dark:bg-[#202820] dark:border dark:border-[#88B394]/40 text-white dark:text-[#88B394] flex items-center justify-center">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-navy-950 dark:text-[#F3F4EF] font-serif tracking-tight leading-none">
              AI Planning Studio
            </h1>
            <p className="text-[11px] text-navy-600 dark:text-[#A5B0A6] mt-0.5">
              Lovable-style split workspace • Prompt on the left, live blueprint preview on the right.
            </p>
          </div>
        </div>

        {/* Selected Event Context Switcher */}
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-navy-600 dark:text-[#A5B0A6] font-medium hidden sm:inline">
            Active Workspace Target:
          </span>
          <select
            value={selectedEventId}
            onChange={(e) => setSelectedEventId(e.target.value)}
            className="text-xs bg-surface-subtle border border-surface-border text-navy-950 dark:text-[#F3F4EF] rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-[#88B394]"
          >
            <option value="">+ Create New Celebration from Plan</option>
            {events.map((evt) => (
              <option key={evt.id} value={evt.id}>
                {evt.title} ({evt.guest_count} guests)
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 2. Split Workspace Layout (Left: Conversation & Composer | Right: Live Blueprint) */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-3.5 min-h-0 overflow-hidden">
        {/* =========================================================================
            LEFT PANEL: Prompt Composer & Generation Stream (Span 5)
            ========================================================================= */}
        <div className="lg:col-span-5 flex flex-col rounded-xl border border-surface-border bg-surface-card overflow-hidden shadow-xs">
          {/* Left Panel Header */}
          <div className="px-4 py-2.5 bg-surface-subtle border-b border-surface-border flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#88B394]" />
              <span className="text-xs font-bold text-navy-950 dark:text-[#F3F4EF]">
                Planning Session
              </span>
            </div>
            <span className="text-[10px] font-mono text-navy-500 dark:text-[#A5B0A6]">
              AI Planning
            </span>
          </div>

          {/* Quick Suggested Prompts Bar */}
          <div className="px-3 py-2 bg-surface-subtle/50 border-b border-surface-border flex items-center gap-1.5 overflow-x-auto text-[11px] shrink-0">
            <span className="text-navy-500 dark:text-[#A5B0A6] text-[10px] shrink-0 font-medium">
              Try:
            </span>
            {suggestedPrompts.map((s, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleSelectSuggestedPrompt(s)}
                className="px-2 py-0.5 rounded-md bg-surface-card hover:bg-surface-border border border-surface-border text-navy-800 dark:text-[#A5B0A6] hover:text-navy-950 dark:hover:text-[#F3F4EF] transition-colors shrink-0 whitespace-nowrap"
              >
                {s.title}
              </button>
            ))}
          </div>

          {/* Chat Messages Stream */}
          <div className="flex-1 p-4 overflow-y-auto space-y-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col space-y-1 ${
                  msg.sender === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[88%] rounded-xl p-3 text-xs leading-relaxed ${
                    msg.sender === 'user'
                      ? 'bg-brand-600 dark:bg-[#202820] text-white dark:text-[#F3F4EF] border border-transparent dark:border-[#88B394]/30 shadow-xs'
                      : 'bg-surface-subtle border border-surface-border text-navy-900 dark:text-[#A5B0A6]'
                  }`}
                >
                  <p>{msg.text}</p>
                  {msg.meta && (
                    <div className="mt-2 pt-2 border-t border-white/20 dark:border-surface-border/80 flex flex-wrap gap-2 text-[10px] font-mono">
                      <span>Guests: {msg.meta.guests}</span>
                      <span>•</span>
                      <span>
                        Budget: {msg.meta.currency} {msg.meta.budget?.toLocaleString()}
                      </span>
                    </div>
                  )}
                </div>
                <span className="text-[10px] text-navy-400 dark:text-[#828E83] px-1">
                  {msg.sender === 'user' ? 'You' : 'Planova AI'} • {msg.timestamp}
                </span>
              </div>
            ))}

            {/* Generating live status indicator */}
            {isGenerating && (
              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-surface-subtle border border-surface-border text-xs text-navy-700 dark:text-[#A5B0A6] animate-pulse">
                <Loader2 className="w-4 h-4 text-[#88B394] animate-spin shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-navy-950 dark:text-[#F3F4EF]">
                    Synthesizing celebration blueprint...
                  </p>
                  <p className="text-[11px] text-navy-500 dark:text-[#828E83]">
                    Calculating balanced categories and scheduling countdown milestones.
                  </p>
                </div>
              </div>
            )}

            {/* Error banner */}
            {generationError && (
              <div className="p-3 bg-rose-50 dark:bg-[#271415] border border-rose-200 dark:border-rose-900 rounded-xl text-xs text-[#E47F79] flex flex-col gap-2">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="font-semibold">AI Synthesis Notice</p>
                    <p className="text-[11px] mt-0.5">{generationError}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-rose-900/40">
                  <Button
                    onClick={() => handleSendPrompt(undefined, 'live')}
                    variant="outline"
                    size="sm"
                    className="text-[10px] h-6 px-2 text-[#E47F79] border-rose-800 hover:bg-rose-950/40"
                  >
                    Retry Live AI
                  </Button>
                  <Button
                    onClick={() => {
                      setPlanningMode('curated');
                      handleSendPrompt(undefined, 'curated');
                    }}
                    variant="outline"
                    size="sm"
                    className="text-[10px] h-6 px-2 text-[#88B394] border-[#88B394]/40 hover:bg-[#202820]"
                  >
                    Generate Curated Blueprint (Offline Mode)
                  </Button>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Bottom Composer Area */}
          <form
            onSubmit={(e) => handleSendPrompt(e, planningMode)}
            className="p-3 bg-surface-subtle border-t border-surface-border space-y-2 shrink-0"
          >
            {/* Context Parameter Pills Row */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <div className="flex items-center gap-1 bg-surface-card px-2 py-1 rounded-md border border-surface-border">
                <Sparkles className="w-3.5 h-3.5 text-[#88B394]" />
                <select
                  value={planningMode}
                  onChange={(e) => setPlanningMode(e.target.value as 'live' | 'curated')}
                  className="bg-transparent text-[11px] font-bold text-navy-950 dark:text-[#F3F4EF] focus:outline-none cursor-pointer"
                  title="Choose synthesis engine: Live AI Model or Curated Rules Engine (Offline)"
                >
                  <option value="live">Mode: Live AI</option>
                  <option value="curated">Mode: Curated Rules</option>
                </select>
              </div>

              <div className="flex items-center gap-1 bg-surface-card px-2 py-1 rounded-md border border-surface-border">
                <Users className="w-3.5 h-3.5 text-[#88B394]" />
                <span className="text-[10px] text-navy-500 dark:text-[#A5B0A6]">Guests:</span>
                <input
                  type="number"
                  min="1"
                  value={guestCount}
                  onChange={(e) => {
                    setGuestCount(Number(e.target.value));
                    clearFieldError('guest_count');
                  }}
                  className="w-12 bg-transparent text-xs font-mono font-bold text-navy-950 dark:text-[#F3F4EF] focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-1 bg-surface-card px-2 py-1 rounded-md border border-surface-border">
                <Wallet className="w-3.5 h-3.5 text-[#88B394]" />
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as any)}
                  className="bg-transparent text-[11px] font-bold text-navy-950 dark:text-[#F3F4EF] focus:outline-none"
                >
                  <option value="USD">USD $</option>
                  <option value="INR">INR ₹</option>
                  <option value="EUR">EUR €</option>
                  <option value="GBP">GBP £</option>
                </select>
                <input
                  type="number"
                  min="0"
                  step="500"
                  value={budgetEnvelope}
                  onChange={(e) => {
                    setBudgetEnvelope(Number(e.target.value));
                    clearFieldError('budget');
                  }}
                  className="w-20 bg-transparent text-xs font-mono font-bold text-navy-950 dark:text-[#F3F4EF] focus:outline-none"
                />
              </div>

              <select
                value={eventType}
                onChange={(e) => setEventType(e.target.value)}
                className="text-[11px] bg-surface-card px-2 py-1 rounded-md border border-surface-border text-navy-950 dark:text-[#F3F4EF] focus:outline-none"
              >
                <option value="birthday">Birthday Party</option>
                <option value="wedding">Wedding Gala</option>
                <option value="corporate">Corporate Summit</option>
                <option value="anniversary">Anniversary</option>
                <option value="dinner_party">Dinner Party</option>
                <option value="baby_shower">Baby Shower</option>
                <option value="gala">Charity Gala</option>
                <option value="other">Other Celebration</option>
              </select>

              <button
                type="button"
                onClick={() => setShowCustomSpecs(!showCustomSpecs)}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors ${
                  showCustomSpecs || themePreferences || specialRequirements || location || fieldErrors.theme_preferences || fieldErrors.special_requirements
                    ? 'bg-[#202820] text-[#88B394] border-[#88B394]/40'
                    : 'bg-surface-card text-navy-600 dark:text-[#A5B0A6] border-surface-border hover:bg-surface-border'
                }`}
                title="Toggle Theme and Special Requirements Specifications"
              >
                <SlidersHorizontal className="w-3 h-3 text-[#88B394]" />
                <span>Theme & Requirements</span>
                {(themePreferences || specialRequirements || location) && (
                  <span className="w-1.5 h-1.5 rounded-full bg-[#88B394]" />
                )}
                {showCustomSpecs ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              </button>
            </div>

            {/* Expandable Specifications Drawer (Theme Preferences & Special Requirements) */}
            {(showCustomSpecs || fieldErrors.theme_preferences || fieldErrors.special_requirements) && (
              <div className="p-2.5 rounded-xl bg-surface-card border border-surface-border space-y-2.5 animate-fadeIn">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {/* Celebration Title */}
                  <div>
                    <div className="flex items-center justify-between text-[11px] mb-1">
                      <label htmlFor="planner-event-name" className="font-semibold text-navy-800 dark:text-[#F3F4EF]">
                        Celebration Title
                      </label>
                      <span className="text-[10px] text-navy-400 dark:text-[#828E83]">
                        {eventName.length} / 150
                      </span>
                    </div>
                    <input
                      id="planner-event-name"
                      type="text"
                      maxLength={150}
                      value={eventName}
                      onChange={(e) => {
                        setEventName(e.target.value);
                        clearFieldError('event_name');
                      }}
                      placeholder="e.g. Maya's 30th Garden Celebration"
                      className={`w-full text-xs text-navy-950 dark:text-[#F3F4EF] bg-surface-subtle border rounded-lg px-2.5 py-1.5 placeholder:text-navy-400 dark:placeholder:text-[#828E83] focus:outline-none focus:ring-1 focus:ring-[#88B394] ${
                        fieldErrors.event_name ? 'border-rose-500' : 'border-surface-border'
                      }`}
                    />
                    {fieldErrors.event_name && (
                      <p className="text-[10px] text-[#E47F79] flex items-center gap-1 mt-0.5">
                        <AlertCircle className="w-3 h-3 shrink-0" />
                        {fieldErrors.event_name}
                      </p>
                    )}
                  </div>

                  {/* Location / Setting */}
                  <div>
                    <div className="flex items-center justify-between text-[11px] mb-1">
                      <label htmlFor="planner-location" className="font-semibold text-navy-800 dark:text-[#F3F4EF]">
                        Location / Setting
                      </label>
                      <span className="text-[10px] text-navy-400 dark:text-[#828E83]">
                        {location.length} / 200
                      </span>
                    </div>
                    <input
                      id="planner-location"
                      type="text"
                      maxLength={200}
                      value={location}
                      onChange={(e) => {
                        setLocation(e.target.value);
                        clearFieldError('location');
                      }}
                      placeholder="e.g. Delhi Botanical Grounds, Bangalore"
                      className="w-full text-xs text-navy-950 dark:text-[#F3F4EF] bg-surface-subtle border border-surface-border rounded-lg px-2.5 py-1.5 placeholder:text-navy-400 dark:placeholder:text-[#828E83] focus:outline-none focus:ring-1 focus:ring-[#88B394]"
                    />
                  </div>

                  {/* Theme Preferences */}
                  <div>
                    <div className="flex items-center justify-between text-[11px] mb-1">
                      <label htmlFor="planner-theme-preferences" className="font-semibold text-navy-800 dark:text-[#F3F4EF]">
                        Theme & Aesthetics
                      </label>
                      <span
                        className={`text-[10px] font-mono ${
                          themePreferences.length > 500
                            ? 'text-[#E47F79] font-bold'
                            : 'text-navy-400 dark:text-[#828E83]'
                        }`}
                      >
                        {themePreferences.length} / 500
                      </span>
                    </div>
                    <input
                      id="planner-theme-preferences"
                      type="text"
                      value={themePreferences}
                      onChange={(e) => {
                        setThemePreferences(e.target.value);
                        clearFieldError('theme_preferences');
                      }}
                      placeholder="e.g. Organic Botanical Garden & Warm Brass"
                      className={`w-full text-xs text-navy-950 dark:text-[#F3F4EF] bg-surface-subtle border rounded-lg px-2.5 py-1.5 placeholder:text-navy-400 dark:placeholder:text-[#828E83] focus:outline-none focus:ring-1 focus:ring-[#88B394] ${
                        fieldErrors.theme_preferences || themePreferences.length > 500
                          ? 'border-rose-500 ring-1 ring-rose-500/50'
                          : 'border-surface-border'
                      }`}
                    />
                    {(fieldErrors.theme_preferences || themePreferences.length > 500) && (
                      <p className="text-[10px] text-[#E47F79] flex items-center gap-1 mt-0.5">
                        <AlertCircle className="w-3 h-3 shrink-0" />
                        {fieldErrors.theme_preferences || `Theme preferences cannot exceed 500 characters (${themePreferences.length}/500)`}
                      </p>
                    )}
                  </div>
                </div>

                {/* Special Requirements */}
                <div>
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <label htmlFor="planner-special-requirements" className="font-semibold text-navy-800 dark:text-[#F3F4EF]">
                      Special Requirements & Dietary
                    </label>
                    <span
                      className={`text-[10px] font-mono ${
                        specialRequirements.length > 1000
                          ? 'text-[#E47F79] font-bold'
                          : 'text-navy-400 dark:text-[#828E83]'
                      }`}
                    >
                      {specialRequirements.length} / 1000
                    </span>
                  </div>
                  <textarea
                    id="planner-special-requirements"
                    rows={2}
                    value={specialRequirements}
                    onChange={(e) => {
                      setSpecialRequirements(e.target.value);
                      clearFieldError('special_requirements');
                    }}
                    placeholder="e.g. Gluten-free dessert table, ramp wheelchair access, acoustic sound limiter..."
                    className={`w-full text-xs text-navy-950 dark:text-[#F3F4EF] bg-surface-subtle border rounded-lg p-2 placeholder:text-navy-400 dark:placeholder:text-[#828E83] focus:outline-none focus:ring-1 focus:ring-[#88B394] resize-none ${
                      fieldErrors.special_requirements || specialRequirements.length > 1000
                        ? 'border-rose-500 ring-1 ring-rose-500/50'
                        : 'border-surface-border'
                    }`}
                  />
                  {(fieldErrors.special_requirements || specialRequirements.length > 1000) && (
                    <p className="text-[10px] text-[#E47F79] flex items-center gap-1 mt-0.5">
                      <AlertCircle className="w-3 h-3 shrink-0" />
                      {fieldErrors.special_requirements || `Special requirements cannot exceed 1000 characters (${specialRequirements.length}/1000)`}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Main Prompt Textarea and Send Button */}
            <div>
              <div className="relative">
                <textarea
                  id="planner-prompt-input"
                  rows={2}
                  value={promptInput}
                  onChange={(e) => {
                    setPromptInput(e.target.value);
                    clearFieldError('prompt');
                    extractParametersFromPrompt(e.target.value);
                  }}
                  onKeyDown={handleKeyDown}
                  placeholder="e.g. Plan a garden birthday celebration for 60 guests within ₹80,000 with organic floral design..."
                  className={`w-full text-xs text-navy-950 dark:text-[#F3F4EF] bg-surface-card border rounded-xl p-2.5 pr-10 placeholder:text-navy-400 dark:placeholder:text-[#828E83] focus:outline-none focus:ring-1 focus:ring-[#88B394] resize-none ${
                    fieldErrors.prompt || promptInput.length > 2000
                      ? 'border-rose-500 ring-1 ring-rose-500/50'
                      : 'border-surface-border'
                  }`}
                />
                <button
                  type="submit"
                  disabled={
                    !promptInput.trim()
                    || isGenerating
                    || promptInput.length > 2000
                    || themePreferences.length > 500
                    || specialRequirements.length > 1000
                  }
                  className="absolute right-2.5 bottom-3.5 p-1.5 rounded-lg bg-brand-600 text-white dark:bg-[#88B394] dark:text-[#101411] disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-90 transition-opacity"
                  title="Send request (Enter)"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
              {(fieldErrors.prompt || promptInput.length > 2000) && (
                <p className="text-[10px] text-[#E47F79] flex items-center gap-1 px-1 mt-1">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  {fieldErrors.prompt || `Planning prompt cannot exceed 2000 characters (${promptInput.length}/2000)`}
                </p>
              )}
            </div>

            <div className="flex items-center justify-between text-[10px] text-navy-400 dark:text-[#828E83] px-1">
              <span>Press <strong>Enter</strong> to synthesize, <strong>Shift+Enter</strong> for newline</span>
              <span className={`font-mono ${promptInput.length > 2000 ? 'text-[#E47F79] font-bold' : ''}`}>
                {promptInput.length} / 2000
              </span>
            </div>
          </form>
        </div>

        {/* =========================================================================
            RIGHT PANEL: Live Event Blueprint & Interactive Editor (Span 7)
            ========================================================================= */}
        <div className="lg:col-span-7 flex flex-col rounded-xl border border-surface-border bg-surface-card overflow-hidden shadow-xs">
          {/* Right Panel Header & Action Controls */}
          <div className="px-4 py-2.5 bg-surface-subtle border-b border-surface-border flex flex-wrap items-center justify-between gap-3">
            {/* View Mode Tabs */}
            <div className="flex items-center gap-1 bg-surface-card p-0.5 rounded-lg border border-surface-border">
              <button
                type="button"
                onClick={() => setActivePreviewTab('overview')}
                className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors ${
                  activePreviewTab === 'overview'
                    ? 'bg-[#202820] text-[#88B394] border border-[#88B394]/30'
                    : 'text-navy-600 dark:text-[#A5B0A6] hover:text-navy-950 dark:hover:text-[#F3F4EF]'
                }`}
              >
                Overview
              </button>
              <button
                type="button"
                onClick={() => setActivePreviewTab('budget')}
                className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors ${
                  activePreviewTab === 'budget'
                    ? 'bg-[#202820] text-[#88B394] border border-[#88B394]/30'
                    : 'text-navy-600 dark:text-[#A5B0A6] hover:text-navy-950 dark:hover:text-[#F3F4EF]'
                }`}
              >
                Budget ({planResult?.budget_breakdown.length || 0})
              </button>
              <button
                type="button"
                onClick={() => setActivePreviewTab('tasks')}
                className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors ${
                  activePreviewTab === 'tasks'
                    ? 'bg-[#202820] text-[#88B394] border border-[#88B394]/30'
                    : 'text-navy-600 dark:text-[#A5B0A6] hover:text-navy-950 dark:hover:text-[#F3F4EF]'
                }`}
              >
                Milestones ({planResult?.task_checklist.length || 0})
              </button>
              <button
                type="button"
                onClick={() => setActivePreviewTab('vendors')}
                className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors ${
                  activePreviewTab === 'vendors'
                    ? 'bg-[#202820] text-[#88B394] border border-[#88B394]/30'
                    : 'text-navy-600 dark:text-[#A5B0A6] hover:text-navy-950 dark:hover:text-[#F3F4EF]'
                }`}
              >
                Vendors ({planResult?.vendor_recommendations?.length || 0})
              </button>
            </div>

            {/* Save / Apply Plan Actions */}
            <div className="flex items-center gap-2">
              {planResult && (
                planResult.is_sample ? (
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-950/70 text-[#88B394] border border-[#88B394]/40">
                    Curated Blueprint (Offline Mode)
                  </span>
                ) : (
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-brand-900/60 text-[#88B394] border border-[#88B394]/40">
                    Live AI Generated
                  </span>
                )
              )}
              {!isSaved ? (
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-amber-500/10 text-[#D7B77C] border border-[#D7B77C]/30">
                  Unsaved Draft Preview
                </span>
              ) : (
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-500/10 text-[#88B394] border border-[#88B394]/30 flex items-center gap-1">
                  <Check className="w-3 h-3" />
                  Saved to Workspace
                </span>
              )}

              <Button
                onClick={handleApplyToEvent}
                variant="primary"
                size="sm"
                disabled={isApplying || !planResult}
                leftIcon={isApplying ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
              >
                {isApplying ? 'Applying...' : isSaved ? 'Update Saved Plan' : 'Apply to Workspace'}
              </Button>
            </div>
          </div>

          {/* Feedback message banner if saved */}
          {applyMessage && (
            <div className="px-4 py-2 bg-[#202820] border-b border-[#88B394]/30 text-xs text-[#88B394] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Check className="w-4 h-4 shrink-0" />
                <span>{applyMessage}</span>
              </div>
              <button
                type="button"
                onClick={() => setApplyMessage(null)}
                className="text-xs hover:text-white"
              >
                ✕
              </button>
            </div>
          )}

          {/* Offline notice callout if present */}
          {planResult?.notice && (
            <div className="px-4 py-2 bg-[#1A221C] border-b border-[#88B394]/30 text-[11px] text-[#A5B0A6] flex items-center gap-2">
              <Info className="w-3.5 h-3.5 text-[#88B394] shrink-0" />
              <span>{planResult.notice}</span>
            </div>
          )}

          {/* Live Blueprint Body */}
          <div className="flex-1 p-5 overflow-y-auto space-y-5">
            {isGenerating ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-8 text-navy-400 space-y-4 animate-pulse">
                <div className="w-12 h-12 rounded-xl bg-[#202820] border border-[#88B394]/30 flex items-center justify-center text-[#88B394]">
                  <Loader2 className="w-6 h-6 animate-spin" />
                </div>
                <div>
                  <p className="text-base font-bold text-navy-950 dark:text-[#F3F4EF]">
                    Synthesizing Celebration Blueprint...
                  </p>
                  <p className="text-xs max-w-sm text-navy-500 dark:text-[#A5B0A6] mt-1">
                    Allocating budget categories, sequencing milestones, and curating vendor recommendations.
                  </p>
                </div>
              </div>
            ) : planResult ? (
              <>
                {/* 1. OVERVIEW VIEW */}
                {activePreviewTab === 'overview' && (
                  <div className="space-y-5 animate-fade-in">
                    {/* Theme Header Card */}
                    <div className="p-4 rounded-xl bg-surface-subtle border border-surface-border space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-[#88B394] uppercase tracking-wider">
                          Recommended Architecture
                        </span>
                        <span className="text-[11px] font-mono text-[#D7B77C]">
                          Total: {planResult.currency} {Number(planResult.total_estimated_budget).toLocaleString()}
                        </span>
                      </div>
                      <h2 className="text-lg font-bold text-navy-950 dark:text-[#F3F4EF] font-serif">
                        {planResult.recommended_theme}
                      </h2>
                      <p className="text-xs text-navy-700 dark:text-[#A5B0A6] leading-relaxed">
                        {planResult.event_summary}
                      </p>
                    </div>

                    {/* Metric Cards Summary */}
                    <div className="grid grid-cols-3 gap-3 text-center">
                      <div className="p-3 rounded-lg bg-surface-subtle border border-surface-border">
                        <span className="text-[10px] text-navy-500 dark:text-[#828E83] uppercase block font-semibold">
                          Budget Envelopes
                        </span>
                        <p className="text-base font-bold text-navy-950 dark:text-[#F3F4EF] font-mono mt-0.5">
                          {planResult.budget_breakdown.length}
                        </p>
                      </div>
                      <div className="p-3 rounded-lg bg-surface-subtle border border-surface-border">
                        <span className="text-[10px] text-navy-500 dark:text-[#828E83] uppercase block font-semibold">
                          Countdown Tasks
                        </span>
                        <p className="text-base font-bold text-[#88B394] font-mono mt-0.5">
                          {planResult.task_checklist.length}
                        </p>
                      </div>
                      <div className="p-3 rounded-lg bg-surface-subtle border border-surface-border">
                        <span className="text-[10px] text-navy-500 dark:text-[#828E83] uppercase block font-semibold">
                          Vendor Categories
                        </span>
                        <p className="text-base font-bold text-[#D7B77C] font-mono mt-0.5">
                          {planResult.vendor_recommendations?.length || 3}
                        </p>
                      </div>
                    </div>

                    {/* Stacked Category Percentage Bar */}
                    <div className="p-4 rounded-xl bg-surface-subtle border border-surface-border space-y-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-navy-950 dark:text-[#F3F4EF]">
                          Category Allocations
                        </span>
                        <span className="text-[11px] text-[#88B394] font-mono">100% Normalized</span>
                      </div>
                      <div className="w-full bg-[#101411] h-3 rounded-full overflow-hidden flex border border-surface-border">
                        {planResult.budget_breakdown.map((cat, idx) => (
                          <div
                            key={idx}
                            style={{ width: `${cat.percentage_of_budget || 16}%` }}
                            className={`${
                              idx % 3 === 0 ? 'bg-[#88B394]' : idx % 3 === 1 ? 'bg-[#A0C4A7]' : 'bg-[#D7B77C]'
                            } h-full transition-all`}
                            title={`${cat.item_name}: ${cat.percentage_of_budget}%`}
                          />
                        ))}
                      </div>
                    </div>

                    {/* Disclaimer Note */}
                    <div className="p-3 bg-surface-subtle/60 border border-surface-border rounded-lg flex items-start gap-2 text-[11px] text-navy-600 dark:text-[#A5B0A6]">
                      <Info className="w-4 h-4 text-[#88B394] shrink-0 mt-0.5" />
                      <span>{planResult.disclaimer}</span>
                    </div>
                  </div>
                )}

                {/* 2. BUDGET BREAKDOWN VIEW (With In-Place Editing) */}
                {activePreviewTab === 'budget' && (
                  <div className="space-y-4 animate-fade-in">
                    <div className="flex items-center justify-between text-xs border-b border-surface-border pb-2">
                      <span className="text-navy-600 dark:text-[#A5B0A6]">
                        Click on any amount to edit directly in preview:
                      </span>
                      <span className="font-mono font-bold text-[#88B394]">
                        Total: {planResult.currency} {Number(planResult.total_estimated_budget).toLocaleString()}
                      </span>
                    </div>

                    <div className="space-y-2">
                      {planResult.budget_breakdown.map((cat, idx) => (
                        <div
                          key={idx}
                          className="p-3 rounded-xl bg-surface-subtle border border-surface-border flex items-center justify-between gap-3 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-navy-950 dark:text-[#F3F4EF] truncate">
                                {cat.item_name}
                              </span>
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-surface-card text-navy-500 dark:text-[#A5B0A6] border border-surface-border">
                                {cat.category}
                              </span>
                            </div>
                            {cat.notes && (
                              <p className="text-[11px] text-navy-500 dark:text-[#828E83] mt-0.5 truncate">
                                {cat.notes}
                              </p>
                            )}
                          </div>

                          <div className="text-right shrink-0">
                            {editingBudgetIndex === idx ? (
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="number"
                                  value={editableBudgetAmount}
                                  onChange={(e) => setEditableBudgetAmount(Number(e.target.value))}
                                  className="w-20 bg-surface-card border border-[#88B394] rounded px-1.5 py-0.5 text-xs font-mono text-navy-950 dark:text-[#F3F4EF]"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleSaveBudgetEdit(idx)}
                                  className="p-1 rounded bg-[#88B394] text-[#101411]"
                                  title="Save amount"
                                >
                                  <Check className="w-3 h-3" />
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingBudgetIndex(idx);
                                  setEditableBudgetAmount(Number(cat.estimated_amount));
                                }}
                                className="group flex items-center gap-1.5 font-mono font-bold text-navy-950 dark:text-[#F3F4EF] hover:text-[#88B394] transition-colors"
                                title="Click to edit"
                              >
                                <span>{planResult.currency} {Number(cat.estimated_amount).toLocaleString()}</span>
                                <Edit2 className="w-3 h-3 opacity-0 group-hover:opacity-100 text-[#88B394]" />
                              </button>
                            )}
                            <span className="text-[10px] text-navy-400 dark:text-[#828E83]">
                              {cat.percentage_of_budget?.toFixed(1)}%
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 3. MILESTONE TASKS VIEW (With Checkbox Toggling & Deletion) */}
                {activePreviewTab === 'tasks' && (
                  <div className="space-y-4 animate-fade-in">
                    <div className="flex items-center justify-between text-xs border-b border-surface-border pb-2">
                      <span className="text-navy-600 dark:text-[#A5B0A6]">
                        Actionable countdown roadmap. Toggle or adjust items:
                      </span>
                      <span className="font-mono text-[#88B394] font-semibold">
                        {planResult.task_checklist.length} Tasks
                      </span>
                    </div>

                    <div className="space-y-2">
                      {planResult.task_checklist.map((task, idx) => {
                        const isDone = task.deadline_hint?.includes('(Completed)');
                        return (
                          <div
                            key={idx}
                            className={`p-3 rounded-xl border flex items-center justify-between gap-3 text-xs transition-colors ${
                              isDone
                                ? 'bg-surface-subtle/50 border-surface-border opacity-70'
                                : 'bg-surface-subtle border-surface-border hover:border-[#88B394]/40'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <button
                                type="button"
                                onClick={() => handleToggleTask(idx)}
                                className="shrink-0 text-navy-400 dark:text-[#A5B0A6] hover:text-[#88B394] transition-colors"
                              >
                                {isDone ? (
                                  <CheckCircle2 className="w-4 h-4 text-[#88B394]" />
                                ) : (
                                  <Circle className="w-4 h-4" />
                                )}
                              </button>
                              <div className="min-w-0">
                                <p className={`font-semibold text-navy-950 dark:text-[#F3F4EF] ${isDone ? 'line-through text-[#828E83]' : ''}`}>
                                  {task.title}
                                </p>
                                <div className="flex items-center gap-2 text-[10px] text-navy-500 dark:text-[#828E83] mt-0.5">
                                  <span>{task.category}</span>
                                  <span>•</span>
                                  <span className="text-[#D7B77C]">{task.deadline_hint}</span>
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <span className="text-[10px] px-2 py-0.5 rounded uppercase font-bold tracking-wider bg-surface-card border border-surface-border text-navy-600 dark:text-[#A5B0A6]">
                                {task.priority}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleDeleteTask(idx)}
                                className="p-1 rounded text-navy-400 hover:text-[#E47F79] hover:bg-rose-950/20 transition-colors"
                                title="Delete task"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 4. VENDORS VIEW */}
                {activePreviewTab === 'vendors' && (
                  <div className="space-y-4 animate-fade-in">
                    <div className="border-b border-surface-border pb-2">
                      <h3 className="text-xs font-bold text-navy-950 dark:text-[#F3F4EF]">
                        Curated Vendor Sourcing Requirements
                      </h3>
                      <p className="text-[11px] text-navy-500 dark:text-[#A5B0A6]">
                        Recommended questions and search keywords to vet partners:
                      </p>
                    </div>

                    <div className="space-y-3">
                      {planResult.vendor_recommendations?.map((v, idx) => (
                        <div
                          key={idx}
                          className="p-3.5 rounded-xl bg-surface-subtle border border-surface-border space-y-2 text-xs"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-navy-950 dark:text-[#F3F4EF]">
                              {v.category}
                            </span>
                            {v.estimated_cost && (
                              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-surface-card text-[#88B394] border border-surface-border">
                                Est. {planResult.currency} {Number(v.estimated_cost).toLocaleString()}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-navy-700 dark:text-[#A5B0A6]">
                            {v.service_description}
                          </p>
                          <div className="pt-1 border-t border-surface-border/60">
                            <span className="text-[10px] uppercase font-bold text-[#88B394] tracking-wider block mb-0.5">
                              Sourcing & Selection Tips:
                            </span>
                            <p className="text-[11px] text-navy-600 dark:text-[#828E83]">
                              {v.selection_tips}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center p-8 text-navy-400 space-y-4">
                <div className="w-12 h-12 rounded-xl bg-[#202820] border border-[#88B394]/30 flex items-center justify-center text-[#88B394]">
                  <Sparkles className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-base font-bold text-navy-950 dark:text-[#F3F4EF]">
                    No Active Celebration Blueprint
                  </p>
                  <p className="text-xs max-w-sm text-navy-500 dark:text-[#A5B0A6] mt-1">
                    Describe your celebration brief on the left to synthesize an AI blueprint, or generate a tailored blueprint using Planova's offline intelligence rules.
                  </p>
                </div>
                <div className="flex items-center gap-2 pt-2">
                  <Button
                    onClick={() => {
                      setPlanningMode('curated');
                      handleSendPrompt(undefined, 'curated');
                    }}
                    variant="outline"
                    size="sm"
                    className="text-xs border-[#88B394]/40 text-[#88B394] hover:bg-[#202820]"
                  >
                    Generate Curated Blueprint (Offline Mode)
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
