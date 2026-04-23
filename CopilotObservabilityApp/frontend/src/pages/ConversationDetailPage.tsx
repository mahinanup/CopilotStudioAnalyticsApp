import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft, Bot, User, Clock, Calendar, Hash, Zap, Timer, Gauge,
  GitBranch, Play, CheckCircle, Brain, MessageSquare, Coins, BarChart3,
} from "lucide-react";
import { api } from "../api";
import type { ConversationTranscript } from "../types";

interface Activity {
  id?: string;
  type: string;
  valueType?: string;
  timestamp?: number;
  from?: { id?: string; role?: number; aadObjectId?: string };
  name?: string;
  text?: string;
  textFormat?: string;
  channelId?: string;
  value?: Record<string, unknown>;
  channelData?: Record<string, unknown>;
  replyToId?: string;
  speak?: string;
  attachments?: unknown[];
}

interface ParsedContent {
  activities: Activity[];
}

export default function ConversationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [conversation, setConversation] = useState<ConversationTranscript | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    api
      .getConversationById(id)
      .then(setConversation)
      .catch(() => setConversation(null))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return (
    <div className="loading">
      <div className="loading-spinner" />
      <span className="loading-text">Loading conversation...</span>
    </div>
  );
  if (!conversation) return <div className="empty-state">Conversation not found.</div>;

  let parsed: ParsedContent | null = null;
  try {
    if (conversation.content) parsed = JSON.parse(conversation.content);
  } catch {
    // not valid JSON
  }

  const activities = parsed?.activities ?? [];
  const messages = activities.filter((a) => a.type === "message");
  const events = activities.filter(
    (a) => a.type === "event" && a.name && !["startConversation", "ProtocolInfo"].includes(a.name)
  );
  const sessionTrace = activities.find((a) => a.valueType === "SessionInfo");
  const sessionInfo = sessionTrace?.value as Record<string, unknown> | undefined;

  // Extract channel from activities' channelId field
  const channelId = activities.find((a) => a.channelId)?.channelId ?? conversation.channel;

  // Extract connected agents (distinct)
  const connectedAgents = [...new Set(
    events
      .filter((e) => e.name === "ConnectedAgentInitializeTraceData")
      .map((e) => {
        const v = e.value as Record<string, string> | undefined;
        return v?.botSchemaName ?? "Unknown Agent";
      })
  )];

  // Extract plan steps
  const planSteps = events
    .filter((e) => e.name === "DynamicPlanStepTriggered")
    .map((e) => {
      const v = e.value as Record<string, unknown> | undefined;
      return {
        taskDialogId: String(v?.taskDialogId ?? ""),
        thought: String(v?.thought ?? ""),
        type: String(v?.type ?? ""),
      };
    });

  // Extract completed steps with timing
  const completedSteps = events
    .filter((e) => e.name === "DynamicPlanStepFinished")
    .map((e) => {
      const v = e.value as Record<string, unknown> | undefined;
      return {
        taskDialogId: String(v?.taskDialogId ?? ""),
        state: String(v?.state ?? ""),
        executionTime: String(v?.executionTime ?? ""),
      };
    });

  // Compute total conversation time (first message → last message)
  const messageTimestamps = messages
    .map((m) => m.timestamp)
    .filter((t): t is number => t != null && t > 0)
    .sort((a, b) => a - b);
  const totalConversationTimeSec =
    messageTimestamps.length >= 2
      ? messageTimestamps[messageTimestamps.length - 1] - messageTimestamps[0]
      : null;

  // Compute average agent response time
  // For each user message followed by a bot message, measure the gap
  const sortedMessages = [...messages]
    .filter((m) => m.timestamp != null && m.timestamp > 0)
    .sort((a, b) => (a.timestamp ?? 0) - (b.timestamp ?? 0));
  const agentResponseTimes: number[] = [];
  for (let i = 0; i < sortedMessages.length - 1; i++) {
    const curr = sortedMessages[i];
    const next = sortedMessages[i + 1];
    // user message followed by bot response
    if (curr.from?.role !== 0 && next.from?.role === 0 && curr.timestamp && next.timestamp) {
      agentResponseTimes.push(next.timestamp - curr.timestamp);
    }
  }
  const avgAgentResponseSec =
    agentResponseTimes.length > 0
      ? agentResponseTimes.reduce((a, b) => a + b, 0) / agentResponseTimes.length
      : null;

  // --- Token Usage Estimation ---
  // Approximate tokens using ~4 characters per token (OpenAI-style tokenizer heuristic)
  const botMessages = messages.filter((m) => m.from?.role === 0 && m.text);
  const userMessages = messages.filter((m) => m.from?.role !== 0 && m.text);
  const estimateTokens = (text: string) => Math.ceil(text.length / 4);
  const inputTokens = userMessages.reduce((sum, m) => sum + estimateTokens(m.text ?? ""), 0);
  const outputTokens = botMessages.reduce((sum, m) => sum + estimateTokens(m.text ?? ""), 0);
  const totalTokens = inputTokens + outputTokens;

  // --- Copilot Studio Credit Estimation ---
  // Official rates: Classic answer = 1, Generative answer = 2, Agent action = 5
  // Heuristic: if conversation has orchestration events → bot messages are generative answers
  const agentActionEvents = events.filter(
    (e) => e.name === "DynamicPlanStepTriggered" || e.name === "ConnectedAgentInitializeTraceData"
  );
  const hasGenerativeOrchestration = agentActionEvents.length > 0 ||
    events.some((e) => (e.name ?? "").toLowerCase().includes("generative"));

  const classicAnswerCount = hasGenerativeOrchestration ? 0 : botMessages.length;
  const generativeAnswerCount = hasGenerativeOrchestration ? botMessages.length : 0;
  const agentActionCount = agentActionEvents.length;

  const classicCredits = classicAnswerCount * 1;
  const generativeCredits = generativeAnswerCount * 2;
  const agentActionCredits = agentActionCount * 5;
  const totalCredits = classicCredits + generativeCredits + agentActionCredits;

  return (
    <div className="page">
      <button className="back-button" onClick={() => navigate(-1)}>
        <ArrowLeft size={16} /> Back to Conversations
      </button>

      <h2 className="page-title">{conversation.schemaName || "Conversation Detail"}</h2>

      {/* Overview bar */}
      <div className="conv-overview">
        <OverviewPill icon={<Bot size={14} />} label="Bot" value={conversation.botName} />
        <OverviewPill icon={<Hash size={14} />} label="Channel" value={channelId} />
        <OverviewPill
          icon={<Clock size={14} />}
          label="Started"
          value={conversation.conversationStartTime ? new Date(conversation.conversationStartTime).toLocaleString() : undefined}
        />
        <OverviewPill
          icon={<Calendar size={14} />}
          label="Created"
          value={conversation.createdOn ? new Date(conversation.createdOn).toLocaleString() : undefined}
        />
        {sessionInfo && (
          <>
            <OverviewPill icon={<MessageSquare size={14} />} label="Turns" value={String(sessionInfo.turnCount ?? "—")} />
            <OverviewPill icon={<Zap size={14} />} label="Outcome" value={String(sessionInfo.outcome ?? "—")} />
          </>
        )}
        <OverviewPill
          icon={<Timer size={14} />}
          label="Total Time"
          value={totalConversationTimeSec != null ? formatDuration(totalConversationTimeSec) : undefined}
        />
        <OverviewPill
          icon={<Gauge size={14} />}
          label="Avg Agent Response"
          value={avgAgentResponseSec != null ? formatDuration(avgAgentResponseSec) : undefined}
        />
      </div>

      <div className="conv-detail-layout">
        {/* Chat transcript */}
        <div className="chat-panel">
          <div className="chat-panel-header">
            <MessageSquare size={16} /> Chat Transcript
          </div>
          <div className="chat-messages">
            {messages.length === 0 && <div className="empty-state">No messages in this transcript.</div>}
            {messages.map((msg, i) => {
              const isBot = msg.from?.role === 0;
              return (
                <div key={msg.id ?? i} className={`chat-bubble ${isBot ? "chat-bot" : "chat-user"}`}>
                  <div className="chat-bubble-avatar">
                    {isBot ? <Bot size={16} /> : <User size={16} />}
                  </div>
                  <div className="chat-bubble-body">
                    <div className="chat-bubble-sender">{isBot ? "Bot" : "User"}</div>
                    <div className="chat-bubble-text">{msg.text}</div>
                    {msg.timestamp && (
                      <div className="chat-bubble-time">
                        {new Date(msg.timestamp * 1000).toLocaleTimeString()}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Sidebar: agent orchestration */}
        <div className="conv-sidebar">
          {/* Connected Agents */}
          {connectedAgents.length > 0 && (
            <div className="conv-sidebar-card">
              <div className="conv-sidebar-header"><GitBranch size={15} /> Connected Agents</div>
              {connectedAgents.map((agent, i) => (
                <div key={i} className="conv-sidebar-item">
                  <Bot size={14} /> {agent}
                </div>
              ))}
            </div>
          )}

          {/* Plan Steps / Tool Calls */}
          {planSteps.length > 0 && (
            <div className="conv-sidebar-card">
              <div className="conv-sidebar-header"><Brain size={15} /> Orchestration Steps</div>
              {planSteps.map((step, i) => {
                const finished = completedSteps.find((c) => c.taskDialogId === step.taskDialogId);
                return (
                  <div key={i} className="plan-step">
                    <div className="plan-step-header">
                      {finished?.state === "completed"
                        ? <CheckCircle size={14} className="plan-icon-done" />
                        : <Play size={14} className="plan-icon-running" />}
                      <span className="plan-step-name">{friendlyName(step.taskDialogId)}</span>
                    </div>
                    {step.thought && <div className="plan-step-thought">{step.thought}</div>}
                    {step.type && <span className="plan-step-badge">{step.type}</span>}
                    {finished?.executionTime && (
                      <span className="plan-step-time"><Clock size={12} /> {finished.executionTime}</span>
                    )}
                  </div>
                );
              })}
            </div>
          )}

        </div>

        {/* Right column: Token Usage & Credits */}
        <div className="conv-metrics">
          {/* Token Usage */}
          {totalTokens > 0 && (
            <div className="conv-sidebar-card">
              <div className="conv-sidebar-header"><BarChart3 size={15} /> Token Usage (Estimated)</div>
              <div className="credit-breakdown">
                <div className="credit-row">
                  <span className="credit-label">Input Tokens</span>
                  <span className="credit-value">{inputTokens.toLocaleString()}</span>
                </div>
                <div className="credit-row">
                  <span className="credit-label">Output Tokens</span>
                  <span className="credit-value">{outputTokens.toLocaleString()}</span>
                </div>
                <div className="credit-row credit-total">
                  <span className="credit-label">Total Tokens</span>
                  <span className="credit-value">{totalTokens.toLocaleString()}</span>
                </div>
              </div>
            </div>
          )}

          {/* Copilot Studio Credits */}
          <div className="conv-sidebar-card">
            <div className="conv-sidebar-header"><Coins size={15} /> Copilot Credits (Estimated)</div>
            <div className="credit-breakdown">
              {classicAnswerCount > 0 && (
                <div className="credit-row">
                  <span className="credit-label">Classic Answers <span className="credit-rate">×{classicAnswerCount} @ 1 cr</span></span>
                  <span className="credit-value">{classicCredits}</span>
                </div>
              )}
              {generativeAnswerCount > 0 && (
                <div className="credit-row">
                  <span className="credit-label">Generative Answers <span className="credit-rate">×{generativeAnswerCount} @ 2 cr</span></span>
                  <span className="credit-value">{generativeCredits}</span>
                </div>
              )}
              {agentActionCount > 0 && (
                <div className="credit-row">
                  <span className="credit-label">Agent Actions <span className="credit-rate">×{agentActionCount} @ 5 cr</span></span>
                  <span className="credit-value">{agentActionCredits}</span>
                </div>
              )}
              <div className="credit-row credit-total">
                <span className="credit-label">Total Credits</span>
                <span className="credit-value credit-value-total">{totalCredits}</span>
              </div>
            </div>
            <div className="credit-note">
              Based on <a href="https://learn.microsoft.com/en-us/microsoft-copilot-studio/requirements-messages-management" target="_blank" rel="noopener noreferrer">official billing rates</a>. Estimates may vary.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function OverviewPill({ icon, label, value }: { icon: React.ReactNode; label: string; value?: string | null }) {
  if (!value) return null;
  return (
    <div className="overview-pill">
      {icon}
      <span className="overview-pill-label">{label}:</span>
      <span className="overview-pill-value">{value}</span>
    </div>
  );
}

function friendlyName(taskDialogId: string): string {
  // "abis_zavaHrGenie.InvokeConnectedAgentTaskAction.LeavesManagementAgent" → "Leaves Management Agent"
  const parts = taskDialogId.split(".");
  const last = parts[parts.length - 1] ?? taskDialogId;
  return last.replace(/([A-Z])/g, " $1").trim();
}

function formatDuration(seconds: number): string {
  if (seconds < 1) return `${Math.round(seconds * 1000)}ms`;
  if (seconds < 60) return `${seconds.toFixed(1)}s`;
  const mins = Math.floor(seconds / 60);
  const secs = Math.round(seconds % 60);
  if (mins < 60) return `${mins}m ${secs}s`;
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return `${hrs}h ${remMins}m`;
}
