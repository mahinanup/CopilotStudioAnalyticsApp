import { useEffect, useState, useMemo } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
} from "recharts";
import { Bot, MessageSquare, Brain, Zap, Blocks, TrendingUp, TrendingDown, Clock, Activity, Moon, Coins, BarChart3 } from "lucide-react";
import { api } from "../api";
import type { DashboardSummary, HourlyUsage, UsageMetrics } from "../types";
import StatCard from "../components/StatCard";

const tooltipStyle = () => ({
  background: getComputedStyle(document.documentElement).getPropertyValue("--bg-card").trim(),
  border: `1px solid ${getComputedStyle(document.documentElement).getPropertyValue("--border").trim()}`,
  borderRadius: 10,
  boxShadow: getComputedStyle(document.documentElement).getPropertyValue("--shadow-lg").trim(),
});
const labelStyle = () => ({ color: getComputedStyle(document.documentElement).getPropertyValue("--text-secondary").trim(), fontSize: 12, marginBottom: 4 });
const itemStyle = () => ({ color: getComputedStyle(document.documentElement).getPropertyValue("--text-primary").trim(), fontSize: 13 });
const axisColor = () => getComputedStyle(document.documentElement).getPropertyValue("--text-muted").trim();
const gridColor = () => getComputedStyle(document.documentElement).getPropertyValue("--border").trim();

const ALL_AGENTS = "__all__";

const dropdownStyle: React.CSSProperties = {
  padding: "4px 8px",
  fontSize: 12,
  borderRadius: 6,
  border: "1px solid var(--border)",
  background: "var(--bg-card)",
  color: "var(--text-primary)",
  cursor: "pointer",
  minWidth: 160,
};

function PeakUsageChart({ peakUsageHours }: { peakUsageHours: HourlyUsage[] }) {
  const [selectedAgent, setSelectedAgent] = useState(ALL_AGENTS);

  const botNames = useMemo(() => {
    const names = new Set<string>();
    for (const h of peakUsageHours) {
      if (h.byBot) Object.keys(h.byBot).forEach(b => names.add(b));
    }
    return [...names].sort();
  }, [peakUsageHours]);

  const chartData = useMemo(() => {
    return peakUsageHours.map(h => ({
      label: `${h.hour.toString().padStart(2, "0")}:00`,
      count: selectedAgent === ALL_AGENTS ? h.count : (h.byBot?.[selectedAgent] ?? 0),
    }));
  }, [peakUsageHours, selectedAgent]);

  const barColor = selectedAgent === ALL_AGENTS ? "#6366f1" : "#06b6d4";

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 8 }}>
        <select
          value={selectedAgent}
          onChange={e => setSelectedAgent(e.target.value)}
          style={dropdownStyle}
        >
          <option value={ALL_AGENTS}>All Agents (Average)</option>
          {botNames.map(name => (
            <option key={name} value={name}>{name}</option>
          ))}
        </select>
      </div>
      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke={gridColor()} />
          <XAxis dataKey="label" stroke={axisColor()} fontSize={10} tickLine={false} axisLine={false} interval={1} />
          <YAxis stroke={axisColor()} fontSize={11} tickLine={false} axisLine={false} />
          <Tooltip contentStyle={tooltipStyle()} labelStyle={labelStyle()} itemStyle={itemStyle()} />
          <Bar dataKey="count" name={selectedAgent === ALL_AGENTS ? "All Agents" : selectedAgent} fill={barColor} radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

const TREND_PERIODS = [
  { value: 7, label: "Last 1 Week" },
  { value: 30, label: "Last 30 Days" },
  { value: 60, label: "Last 60 Days" },
  { value: 90, label: "Last 90 Days" },
];

export default function DashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [trendLoading, setTrendLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [trendDays, setTrendDays] = useState(30);
  const [usageMetrics, setUsageMetrics] = useState<UsageMetrics | null>(null);
  const [usageLoading, setUsageLoading] = useState(true);
  const [usageDays, setUsageDays] = useState(7);
  const [usageBotId, setUsageBotId] = useState<string>("");

  // Initial load
  useEffect(() => {
    api
      .getDashboardSummary(30)
      .then(setSummary)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  // Parallel: usage metrics (independent load, reloads on period/agent change)
  useEffect(() => {
    setUsageLoading(true);
    api
      .getUsageMetrics(usageDays, usageBotId || undefined)
      .then(setUsageMetrics)
      .catch(() => {})
      .finally(() => setUsageLoading(false));
  }, [usageDays, usageBotId]);

  // Period change — only update trends
  useEffect(() => {
    if (loading) return; // skip during initial load
    setTrendLoading(true);
    api
      .getDashboardSummary(trendDays)
      .then((data) => setSummary((prev) => prev ? { ...prev, conversationTrends: data.conversationTrends } : data))
      .catch(() => {})
      .finally(() => setTrendLoading(false));
  }, [trendDays]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) return (
    <div className="page">
      <h2 className="page-title">Dashboard</h2>
      <div className="skeleton-dashboard">
        {Array.from({ length: 6 }).map((_, i) => (
          <div className="skeleton-card" key={i} />
        ))}
      </div>
      <div className="loading">
        <div className="loading-spinner" />
        <span className="loading-text">Loading dashboard...</span>
      </div>
    </div>
  );
  if (error) return <div className="error">Error: {error}</div>;
  if (!summary) return null;

  return (
    <div className="page">
      <h2 className="page-title">Dashboard</h2>

      <div className="stats-grid">
        <StatCard title="Total Bots" value={summary.totalBots} icon={<Bot size={24} />} color="#6366f1" link="/bots" />
        <StatCard title="Conversations" value={summary.totalConversations} icon={<MessageSquare size={24} />} color="#06b6d4" link="/conversations" />
        <StatCard title="AI Models" value={summary.totalAiModels} icon={<Brain size={24} />} color="#8b5cf6" link="/ai-models" />
        <StatCard title="AI Events" value={summary.totalAiEvents} icon={<Zap size={24} />} color="#f59e0b" link="/ai-events" />
        <StatCard title="Bot Components" value={summary.totalBotComponents} icon={<Blocks size={24} />} color="#10b981" link="/components" />
        <StatCard title="Avg/Day (30d)" value={summary.avgConversationsPerDay} icon={<Clock size={24} />} color="#ec4899" subtitle="Total conversations ÷ 30 days" />
        <StatCard
          title="WoW Growth"
          value={`${summary.conversationGrowthPercent > 0 ? "+" : ""}${summary.conversationGrowthPercent}%`}
          icon={summary.conversationGrowthPercent >= 0 ? <TrendingUp size={24} /> : <TrendingDown size={24} />}
          color={summary.conversationGrowthPercent >= 0 ? "#22c55e" : "#ef4444"}
        />
        <StatCard title="Active Bots" value={summary.activeBots} icon={<Activity size={24} />} color="#14b8a6" subtitle="Bots with conversations in last 7 days" />
        <StatCard title="Dormant Bots" value={summary.dormantBots} icon={<Moon size={24} />} color="#94a3b8" subtitle="Bots with no conversations in last 7 days" />
      </div>

      <div className="charts-grid">
        <div className="chart-card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h3>Conversation Trends</h3>
            <select value={trendDays} onChange={e => setTrendDays(Number(e.target.value))} style={dropdownStyle}>
              {TREND_PERIODS.map(p => (
                <option key={p.value} value={p.value}>{p.label}</option>
              ))}
            </select>
          </div>
          {trendLoading ? (
            <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: 300 }}>
              <div className="loading-spinner" />
            </div>
          ) : summary.conversationTrends.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={summary.conversationTrends}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor()} />
                <XAxis dataKey="date" stroke={axisColor()} fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke={axisColor()} fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipStyle()} labelStyle={labelStyle()} itemStyle={itemStyle()} />
                <Line type="monotone" dataKey="count" stroke="#6366f1" strokeWidth={2.5} dot={{ fill: "#6366f1", r: 3, strokeWidth: 0 }} activeDot={{ r: 5, fill: "#818cf8", strokeWidth: 0 }} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="empty-state">No conversation data yet</div>
          )}
        </div>

        <div className="chart-card">
          <h3>Conversations by Bot (Top 10)</h3>
          {summary.botConversationCounts.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={summary.botConversationCounts}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor()} />
                <XAxis dataKey="botName" stroke={axisColor()} fontSize={10} angle={-20} textAnchor="end" height={60} tickLine={false} axisLine={false} />
                <YAxis stroke={axisColor()} fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipStyle()} labelStyle={labelStyle()} itemStyle={itemStyle()} />
                <Bar dataKey="count" fill="#6366f1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="empty-state">No bot conversation data yet</div>
          )}
        </div>

        <div className="chart-card">
          <h3>Peak Usage Hours (Last 30 Days)</h3>
          {summary.peakUsageHours.some(h => h.count > 0) ? (
            <PeakUsageChart peakUsageHours={summary.peakUsageHours} />
          ) : (
            <div className="empty-state">No hourly data yet</div>
          )}
        </div>
      </div>

      {/* Usage Metrics - loads independently */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", margin: "28px 0 12px" }}>
        <h3>Token Usage & Copilot Credits</h3>
        <div style={{ display: "flex", gap: 8 }}>
          <select value={usageBotId} onChange={e => setUsageBotId(e.target.value)} style={dropdownStyle}>
            <option value="">All Agents</option>
            {summary.botConversationCounts.map(b => (
              <option key={b.botId} value={b.botId}>{b.botName}</option>
            ))}
          </select>
          <select value={usageDays} onChange={e => setUsageDays(Number(e.target.value))} style={dropdownStyle}>
            <option value={7}>Last 7 Days</option>
            <option value={30}>Last 30 Days</option>
            <option value={60}>Last 60 Days</option>
            <option value={90}>Last 90 Days</option>
          </select>
        </div>
      </div>
      {usageLoading ? (
        <div className="usage-metrics-loading">
          <div className="loading-spinner" />
          <span className="loading-text">Analyzing conversation transcripts...</span>
        </div>
      ) : usageMetrics && usageMetrics.totalConversations > 0 ? (
        <div className="usage-metrics-grid">
          <div className="usage-card">
            <div className="usage-card-header"><BarChart3 size={16} /> Token Usage</div>
            <div className="credit-breakdown">
              <div className="credit-row">
                <span className="credit-label">Conversations Analyzed</span>
                <span className="credit-value">{usageMetrics.totalConversations.toLocaleString()}</span>
              </div>
              <div className="credit-row">
                <span className="credit-label">Input Tokens</span>
                <span className="credit-value">{usageMetrics.inputTokens.toLocaleString()}</span>
              </div>
              <div className="credit-row">
                <span className="credit-label">Output Tokens</span>
                <span className="credit-value">{usageMetrics.outputTokens.toLocaleString()}</span>
              </div>
              <div className="credit-row credit-total">
                <span className="credit-label">Total Tokens</span>
                <span className="credit-value credit-value-total">{usageMetrics.totalTokens.toLocaleString()}</span>
              </div>
            </div>
          </div>
          <div className="usage-card">
            <div className="usage-card-header"><Coins size={16} /> Copilot Credits</div>
            <div className="credit-breakdown">
              {usageMetrics.classicAnswers > 0 && (
                <div className="credit-row">
                  <span className="credit-label">Classic Answers <span className="credit-rate">×{usageMetrics.classicAnswers} @ 1 cr</span></span>
                  <span className="credit-value">{usageMetrics.classicCredits}</span>
                </div>
              )}
              {usageMetrics.generativeAnswers > 0 && (
                <div className="credit-row">
                  <span className="credit-label">Generative Answers <span className="credit-rate">×{usageMetrics.generativeAnswers} @ 2 cr</span></span>
                  <span className="credit-value">{usageMetrics.generativeCredits}</span>
                </div>
              )}
              {usageMetrics.agentActions > 0 && (
                <div className="credit-row">
                  <span className="credit-label">Agent Actions <span className="credit-rate">×{usageMetrics.agentActions} @ 5 cr</span></span>
                  <span className="credit-value">{usageMetrics.agentActionCredits}</span>
                </div>
              )}
              <div className="credit-row credit-total">
                <span className="credit-label">Total Credits</span>
                <span className="credit-value credit-value-total">{usageMetrics.totalCredits.toLocaleString()}</span>
              </div>
            </div>
            <div className="credit-note">
              Based on <a href="https://learn.microsoft.com/en-us/microsoft-copilot-studio/requirements-messages-management" target="_blank" rel="noopener noreferrer">official billing rates</a>. Estimates may vary.
            </div>
          </div>
        </div>
      ) : !usageLoading ? (
        <div className="usage-metrics-empty">No conversation data available for the last {usageDays} days.</div>
      ) : null}

    </div>
  );
}
