import { useState, useEffect } from 'react';
import { Settings, Sliders, Database, Cpu, CheckCircle, RefreshCw, AlertCircle } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { apiClient, HealthCheckResponse } from '../services/apiClient';

export function SettingsPage() {
  const [health, setHealth] = useState<HealthCheckResponse | null>(null);
  const [healthLoading, setHealthLoading] = useState(true);
  const [healthError, setHealthError] = useState<string | null>(null);

  const fetchHealth = () => {
    setHealthLoading(true);
    setHealthError(null);
    apiClient.getHealth()
      .then((data) => {
        setHealth(data);
      })
      .catch((err) => {
        setHealthError(err instanceof Error ? err.message : 'Backend unreachable');
      })
      .finally(() => {
        setHealthLoading(false);
      });
  };

  useEffect(() => {
    fetchHealth();
  }, []);

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fadeIn">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-xl sm:text-2xl font-bold text-navy-950 tracking-tight">
              Settings & Architecture Status
            </h1>
            <Badge variant="brand">Phase 6 Integrated</Badge>
          </div>
          <p className="text-xs sm:text-sm text-navy-500">
            System configuration, live backend connectivity, and model inference state.
          </p>
        </div>

        <Button
          onClick={fetchHealth}
          variant="outline"
          size="sm"
          leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${healthLoading ? 'animate-spin' : ''}`} />}
        >
          Check Connectivity
        </Button>
      </div>

      {healthError && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>Backend status: {healthError}</span>
        </div>
      )}

      {/* Architecture overview card */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Sliders className="w-5 h-5 text-brand-600" />
            <CardTitle>Architecture Stack</CardTitle>
          </div>
          <CardDescription>
            Live status of services according to the canonical Planova architecture.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="divide-y divide-surface-border">
            <div className="py-3 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2.5">
                <Settings className="w-4 h-4 text-navy-400" />
                <div>
                  <p className="font-semibold text-navy-900">Frontend Client</p>
                  <p className="text-navy-500">React 18 + Vite + TypeScript + Tailwind CSS</p>
                </div>
              </div>
              <Badge variant="success">Active (Port 5173)</Badge>
            </div>

            <div className="py-3 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2.5">
                <Sliders className="w-4 h-4 text-navy-400" />
                <div>
                  <p className="font-semibold text-navy-900">FastAPI Backend API</p>
                  <p className="text-navy-500">
                    Endpoint: <code className="font-mono">{apiClient.baseUrl}</code>
                  </p>
                </div>
              </div>
              <Badge variant={health ? 'success' : 'neutral'}>
                {healthLoading ? 'Checking...' : health ? `Connected (${health.status})` : 'Offline'}
              </Badge>
            </div>

            <div className="py-3 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2.5">
                <Cpu className="w-4 h-4 text-navy-400" />
                <div>
                  <p className="font-semibold text-navy-900">Configured AI Model</p>
                  <p className="text-navy-500">Qwen/Qwen2.5-7B-Instruct (Hugging Face Hosted Inference)</p>
                </div>
              </div>
              <Badge variant="brand">Qwen 2.5 7B</Badge>
            </div>

            <div className="py-3 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2.5">
                <Database className="w-4 h-4 text-navy-400" />
                <div>
                  <p className="font-semibold text-navy-900">PostgreSQL Persistence Engine</p>
                  <p className="text-navy-500">SQLAlchemy 2.0 ORM + Alembic (database/migrations/)</p>
                </div>
              </div>
              <Badge
                variant={
                  health?.database === 'connected'
                    ? 'success'
                    : health?.database === 'not_configured'
                    ? 'neutral'
                    : 'warning'
                }
              >
                {health?.database || 'PostgreSQL'}
              </Badge>
            </div>
          </div>

          <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800 flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              All endpoints (Events, AI Planner, Budget, Tasks, Vendors, Guests) are unified in centralized client.
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
