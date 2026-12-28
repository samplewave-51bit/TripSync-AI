import React, { useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Database,
  Cpu,
  Gauge,
  RefreshCw,
  AlertTriangle,
  HardDrive,
} from 'lucide-react';
import apiClient, { extractApiError } from '../api/client';
import Layout from '../components/Layout';

export default function StatusPage() {
  const [health, setHealth] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadTelemetry = async () => {
    setLoading(true);
    setError('');
    try {
      const [hRes, mRes] = await Promise.all([
        apiClient.get('/health'),
        apiClient.get('/metrics'),
      ]);
      setHealth(hRes.data);
      setMetrics(mRes.data);
    } catch (err) {
      setError(extractApiError(err, 'Could not fetch system telemetry.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTelemetry();
  }, []);

  const isHealthy = health?.status === 'healthy';
  const driftStatus = metrics?.ml_observability?.drift?.status || 'NOMINAL';

  return (
    <Layout>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-stone-900 flex items-center gap-2.5">
            <Activity className="h-7 w-7 text-teal-700" />
            System Health &amp; Observability
          </h1>
          <p className="text-sm text-stone-500 mt-1">
            Live backend readiness, ML drift telemetry, SQL query profiling, and catalog cache stats.
          </p>
        </div>

        <button
          type="button"
          onClick={loadTelemetry}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-stone-700 text-sm font-semibold disabled:opacity-60 transition cursor-pointer"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading && !health ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-36 rounded-2xl bg-white border border-stone-200 p-6 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Top Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-stone-500 uppercase">
                <span>API Status</span>
                {isHealthy ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-amber-600" />
                )}
              </div>
              <p className={`text-2xl font-bold ${isHealthy ? 'text-emerald-700' : 'text-amber-700'}`}>
                {health?.status?.toUpperCase() || 'UNKNOWN'}
              </p>
              <p className="text-xs text-stone-500">
                v{health?.version} • {health?.environment} • {Math.round(health?.uptime_seconds || 0)}s uptime
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-stone-500 uppercase">
                <span>Database</span>
                <Database className="h-4 w-4 text-teal-700" />
              </div>
              <p className="text-2xl font-bold text-stone-900">
                {health?.database?.latency_ms ?? 0} ms
              </p>
              <p className="text-xs text-stone-500">
                {health?.database?.dialect} • {health?.database?.status}
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-stone-500 uppercase">
                <span>ML Engine</span>
                <Cpu className="h-4 w-4 text-teal-700" />
              </div>
              <p className="text-2xl font-bold text-stone-900">
                {health?.ml_engine?.catalog_destinations ?? 0} places
              </p>
              <p className="text-xs text-stone-500">
                {health?.ml_engine?.model_name} • Drift: <strong className={driftStatus === 'NOMINAL' ? 'text-emerald-700' : 'text-amber-700'}>{driftStatus}</strong>
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-stone-500 uppercase">
                <span>Catalog Cache</span>
                <HardDrive className="h-4 w-4 text-teal-700" />
              </div>
              <p className="text-2xl font-bold text-stone-900">
                {metrics?.cache?.hit_rate_pct ?? 0}% hit rate
              </p>
              <p className="text-xs text-stone-500">
                {metrics?.cache?.hits ?? 0} hits / {metrics?.cache?.misses ?? 0} misses • {metrics?.cache?.entries ?? 0} entries
              </p>
            </div>
          </div>

          {/* Detailed Telemetry Panels */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4">
              <h2 className="text-base font-bold text-stone-900 flex items-center gap-2">
                <Gauge className="h-4 w-4 text-teal-700" />
                HTTP &amp; SQL Latency Percentiles
              </h2>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="p-4 rounded-xl bg-[#FAF8F5] border border-stone-200 space-y-1">
                  <p className="text-xs font-semibold text-stone-500 uppercase">HTTP Traffic</p>
                  <p className="text-lg font-bold text-stone-900">{metrics?.http?.total_requests ?? 0} requests</p>
                  <p className="text-xs text-stone-600">
                    p50: {metrics?.http?.latency?.p50_ms ?? 0}ms • p95: {metrics?.http?.latency?.p95_ms ?? 0}ms • p99: {metrics?.http?.latency?.p99_ms ?? 0}ms
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#FAF8F5] border border-stone-200 space-y-1">
                  <p className="text-xs font-semibold text-stone-500 uppercase">SQL Profiling</p>
                  <p className="text-lg font-bold text-stone-900">{metrics?.database_queries?.total_queries ?? 0} queries</p>
                  <p className="text-xs text-stone-600">
                    avg: {metrics?.database_queries?.avg_query_ms ?? 0}ms • slow (&ge;50ms): {metrics?.database_queries?.slow_queries ?? 0}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4">
              <h2 className="text-base font-bold text-stone-900 flex items-center gap-2">
                <Cpu className="h-4 w-4 text-teal-700" />
                ML Drift &amp; Inference Monitor
              </h2>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="p-4 rounded-xl bg-[#FAF8F5] border border-stone-200 space-y-1">
                  <p className="text-xs font-semibold text-stone-500 uppercase">Inference Latency</p>
                  <p className="text-lg font-bold text-stone-900">{metrics?.ml_observability?.total_inferences ?? 0} runs</p>
                  <p className="text-xs text-stone-600">
                    p50: {metrics?.ml_observability?.latency?.p50_ms ?? 0}ms • p95: {metrics?.ml_observability?.latency?.p95_ms ?? 0}ms
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#FAF8F5] border border-stone-200 space-y-1">
                  <p className="text-xs font-semibold text-stone-500 uppercase">Score Distribution</p>
                  <p className="text-lg font-bold text-stone-900">
                    mean {metrics?.ml_observability?.drift?.live_mean_score ?? 0}
                  </p>
                  <p className="text-xs text-stone-600">
                    z-shift: {metrics?.ml_observability?.drift?.z_score_shift ?? 0} • agreement: {metrics?.ml_observability?.drift?.mean_agreement_index ?? 1}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
