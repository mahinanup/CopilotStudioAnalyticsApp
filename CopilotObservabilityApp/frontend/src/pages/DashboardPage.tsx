import { useEffect, useState } from "react";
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
import { Bot, MessageSquare, Brain, Zap, Blocks } from "lucide-react";
import { api } from "../api";
import type { DashboardSummary } from "../types";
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

export default function DashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getDashboardSummary()
      .then(setSummary)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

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
      </div>

      <div className="charts-grid">
        <div className="chart-card">
          <h3>Conversation Trends (Last 30 Days)</h3>
          {summary.conversationTrends.length > 0 ? (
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
      </div>
    </div>
  );
}
