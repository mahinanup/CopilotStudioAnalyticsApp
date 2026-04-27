import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  ArrowLeft, Bot, User, Clock, Calendar, Hash, Zap, Timer, Gauge,
  GitBranch, Play, CheckCircle, Brain, MessageSquare, Coins, BarChart3,
  ChevronDown, ChevronRight, Workflow, Variable, ArrowRightLeft, Search, Upload,
  ExternalLink,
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
  attachments?: Attachment[];
}

interface Attachment {
  contentType?: string;
  content?: AdaptiveCardContent;
}

interface AdaptiveCardContent {
  type?: string;
  body?: AdaptiveCardElement[];
  [key: string]: unknown;
}

interface AdaptiveCardElement {
  type?: string;
  text?: string;
  items?: AdaptiveCardElement[];
  columns?: { items?: AdaptiveCardElement[] }[];
  facts?: { title?: string; value?: string }[];
  color?: string | null;
  weight?: string | null;
  size?: string | null;
  isVisible?: boolean | null;
  [key: string]: unknown;
}

/** Recursively extract text from an adaptive card element tree */
function extractAdaptiveCardText(elements: AdaptiveCardElement[] | undefined): string[] {
  if (!elements) return [];
  const texts: string[] = [];
  for (const el of elements) {
    if (el.isVisible === false) continue;
    if (el.type === "TextBlock" && el.text) {
      texts.push(el.text);
    }
    if (el.items) texts.push(...extractAdaptiveCardText(el.items));
    if (el.columns) {
      for (const col of el.columns) {
        if (col.items) texts.push(...extractAdaptiveCardText(col.items));
      }
    }
    if (el.type === "FactSet" && el.facts) {
      for (const f of el.facts) {
        if (f.title || f.value) texts.push(`${f.title ?? ""}: ${f.value ?? ""}`);
      }
    }
  }
  return texts;
}

/** Render adaptive card body as structured text */
function renderAdaptiveCard(card: AdaptiveCardContent): React.ReactNode {
  const lines = extractAdaptiveCardText(card.body);
  if (lines.length === 0) return <em>Adaptive Card (no text content)</em>;
  return (
    <div className="adaptive-card-preview">
      {lines.map((line, i) => {
        // Strip markdown bold for display
        const cleaned = line.replace(/\*\*(.*?)\*\*/g, "$1");
        return <div key={i} className="adaptive-card-line">{cleaned}</div>;
      })}
    </div>
  );
}

interface ParsedContent {
  activities: Activity[];
}

export default function ConversationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [conversation, setConversation] = useState<ConversationTranscript | null>(null);
  const [loading, setLoading] = useState(true);
  // Map: conversationId → transcript GUID | null (null = resolved but not found)
  const [connectedAgentLinks, setConnectedAgentLinks] = useState<Record<string, string | null>>({});

  useEffect(() => {
    if (!id) return;
    api
      .getConversationById(id)
      .then(setConversation)
      .catch(() => setConversation(null))
      .finally(() => setLoading(false));
  }, [id]);

  // Resolve connected agent conversation links once content is available
  useEffect(() => {
    if (!conversation?.content) return;
    let cancelled = false;
    try {
      const parsed = JSON.parse(conversation.content) as ParsedContent;
      const agentEvents = (parsed.activities ?? [])
        .filter((a) => a.name === "ConnectedAgentInitializeTraceData");
      const conversationIds = [...new Set(
        agentEvents
          .map((e) => (e.value as Record<string, string>)?.conversationId)
          .filter(Boolean) as string[]
      )];
      if (conversationIds.length === 0) return;
      Promise.all(
        conversationIds.map((cid) =>
          api.searchConversationByNamePrefix(cid)
            .then((t) => [cid, t.id ?? null] as const)
            .catch(() => [cid, null] as const)
        )
      ).then((results) => {
        if (cancelled) return;
        const map: Record<string, string | null> = {};
        for (const [cid, tid] of results) {
          map[cid] = tid;
        }
        setConnectedAgentLinks(map);
      });
    } catch { /* content not valid JSON */ }
    return () => { cancelled = true; };
  }, [conversation]);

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

  // Build a map from replyToId → answer text from VariableAssignment traces
  // so we can recover redacted bot messages
  const answerByReplyToId: Record<string, string> = {};
  for (const act of activities) {
    if (act.valueType === "VariableAssignment") {
      const v = act.value as Record<string, unknown> | undefined;
      if (v?.name === "Answer" && typeof v?.newValue === "string" && v.newValue && act.replyToId) {
        answerByReplyToId[act.replyToId] = v.newValue;
      }
    }
  }

  const events = activities.filter(
    (a) => a.type === "event" && a.name && !["startConversation", "ProtocolInfo"].includes(a.name)
  );
  const sessionTrace = activities.find((a) => a.valueType === "SessionInfo");
  const sessionInfo = sessionTrace?.value as Record<string, unknown> | undefined;

  // Extract channel from activities' channelId field
  const channelId = activities.find((a) => a.channelId)?.channelId ?? conversation.channel;

  // Extract connected agents with conversationId for linking
  const connectedAgentInfos = events
    .filter((e) => e.name === "ConnectedAgentInitializeTraceData")
    .map((e) => {
      const v = e.value as Record<string, string> | undefined;
      return {
        botSchemaName: v?.botSchemaName ?? "Unknown Agent",
        conversationId: v?.conversationId ?? "",
        dialogSchemaName: v?.dialogSchemaName ?? "",
      };
    })
    // Deduplicate by conversationId
    .filter((a, i, arr) => arr.findIndex((b) => b.conversationId === a.conversationId) === i);

  // Build orchestration steps grouped by topic with sub-steps
  // Process ALL activities in order — traces, events, and messages between DynamicPlanStepTriggered markers
  const orchestrationSteps: {
    taskDialogId: string;
    thought: string;
    type: string;
    state: string;
    executionTime: string;
    subSteps: { icon: string; name: string; detail: string }[];
  }[] = [];
  let currentStep: (typeof orchestrationSteps)[number] | null = null;
  const skipVarNames = new Set(["LoopIndex1", "LoopIndex2", "LoopValue1", "LoopValue2"]);

  for (const act of activities) {
    // DynamicPlanStepTriggered starts a new orchestration step
    if (act.type === "event" && act.name === "DynamicPlanStepTriggered") {
      const v = act.value as Record<string, unknown> | undefined;
      currentStep = {
        taskDialogId: String(v?.taskDialogId ?? ""),
        thought: String(v?.thought ?? ""),
        type: String(v?.type ?? ""),
        state: "",
        executionTime: "",
        subSteps: [],
      };
      orchestrationSteps.push(currentStep);
      continue;
    }

    // DynamicPlanStepFinished — set state/timing on the matching step
    if (act.type === "event" && act.name === "DynamicPlanStepFinished") {
      const v = act.value as Record<string, unknown> | undefined;
      const id = String(v?.taskDialogId ?? "");
      const target = orchestrationSteps.find((s) => s.taskDialogId === id) ?? currentStep;
      if (target) {
        target.state = String(v?.state ?? "completed");
        target.executionTime = String(v?.executionTime ?? "");
      }
      continue;
    }

    // DynamicPlanFinished — marks end of a plan; implicitly complete the step and stop attributing
    if (act.type === "event" && act.name === "DynamicPlanFinished") {
      if (currentStep && !currentStep.state) {
        currentStep.state = "completed";
      }
      currentStep = null;
      continue;
    }

    // DynamicPlanReceived — a new plan is starting; ensure we don't leak into the previous step
    if (act.type === "event" && act.name === "DynamicPlanReceived") {
      currentStep = null;
      continue;
    }

    if (!currentStep) continue;

    // Skip remaining noise events
    if (act.type === "event" && act.name === "DynamicPlanReceivedDebug") continue;
    if (act.valueType === "SessionInfo" || act.valueType === "ConversationInfo") continue;

    // Connected Agent call
    if (act.name === "ConnectedAgentInitializeTraceData") {
      const v = act.value as Record<string, string> | undefined;
      currentStep.subSteps.push({ icon: "agent", name: "Connected Agent", detail: friendlyName(v?.botSchemaName ?? "") });
      continue;
    }

    // DynamicPlanStepBindUpdate — show arguments passed to the topic
    if (act.name === "DynamicPlanStepBindUpdate") {
      const v = act.value as Record<string, unknown> | undefined;
      const args = v?.arguments as Record<string, string> | undefined;
      if (args && Object.keys(args).length > 0) {
        for (const [key, val] of Object.entries(args)) {
          const short = String(val).length > 80 ? String(val).slice(0, 80) + "\u2026" : String(val);
          currentStep.subSteps.push({ icon: "input", name: `Input: ${key}`, detail: short });
        }
      }
      continue;
    }

    // Dialog Redirect trace
    if (act.valueType === "DialogRedirect") {
      const v = act.value as Record<string, unknown> | undefined;
      currentStep.subSteps.push({ icon: "redirect", name: "Dialog Redirect", detail: friendlyName(String(v?.targetDialogId ?? "")) });
      continue;
    }

    // Intent Recognition trace
    if (act.valueType === "IntentRecognition") {
      const v = act.value as Record<string, unknown> | undefined;
      currentStep.subSteps.push({ icon: "intent", name: "Intent Recognized", detail: String(v?.intentTitle ?? v?.triggerUtterance ?? "") });
      continue;
    }

    // Variable Assignment trace — filter out loop noise
    if (act.valueType === "VariableAssignment") {
      const v = act.value as Record<string, unknown> | undefined;
      const varName = String(v?.name ?? "");
      if (skipVarNames.has(varName)) continue;
      let detail = "";
      const raw = String(v?.newValue ?? "");
      try {
        const parsed = JSON.parse(raw);
        if (parsed?.modelName) {
          detail = `AI: ${parsed.modelName} (${parsed.totalTokens ?? 0} tokens)`;
        } else if (parsed?.$kind === "FileDataValue") {
          detail = "File uploaded";
        } else {
          detail = raw.length > 100 ? raw.slice(0, 100) + "\u2026" : raw;
        }
      } catch {
        detail = raw.length > 100 ? raw.slice(0, 100) + "\u2026" : raw;
      }
      currentStep.subSteps.push({ icon: "variable", name: `Set ${varName}`, detail });
      continue;
    }

    // Bot message within the topic
    if (act.type === "message" && act.from?.role === 0) {
      const hasCard = act.attachments?.some((a) => a.contentType?.includes("card"));
      const text = act.text?.slice(0, 80) || (hasCard ? "Sent card" : act.attachments?.length ? "Sent attachment" : "");
      if (text) {
        currentStep.subSteps.push({ icon: "message", name: "Bot Message", detail: text.length === 80 ? text + "\u2026" : text });
      }
      continue;
    }

    // User message within the topic
    if (act.type === "message" && act.from?.role !== 0) {
      const hasFile = act.attachments?.some((a) => a.contentType === "application/pdf" || a.contentType?.startsWith("image/"));
      const text = act.text?.slice(0, 80) || (hasFile ? "Uploaded file" : act.attachments?.length ? "Sent attachment" : "");
      if (text) {
        currentStep.subSteps.push({ icon: "user", name: "User Input", detail: text.length === 80 ? text + "\u2026" : text });
      }
      continue;
    }
  }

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
  const outputTokens = botMessages.reduce((sum, m) => {
    const text = (m.text === "[REDACTED]" && m.replyToId ? answerByReplyToId[m.replyToId] : undefined) ?? m.text ?? "";
    return sum + estimateTokens(text);
  }, 0);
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
              const adaptiveCard = msg.attachments?.find(
                (a) => a.contentType === "application/vnd.microsoft.card.adaptive"
              );
              // Recover redacted bot messages from VariableAssignment Answer traces
              const isRedacted = msg.text === "[REDACTED]";
              const recoveredText = isRedacted && msg.replyToId ? answerByReplyToId[msg.replyToId] : undefined;
              const displayText = recoveredText ?? msg.text;
              const hasContent = displayText || adaptiveCard;
              if (!hasContent) return null;
              return (
                <div key={msg.id ?? i} className={`chat-bubble ${isBot ? "chat-bot" : "chat-user"}`}>
                  <div className="chat-bubble-avatar">
                    {isBot ? <Bot size={16} /> : <User size={16} />}
                  </div>
                  <div className="chat-bubble-body">
                    <div className="chat-bubble-sender">{isBot ? "Bot" : "User"}</div>
                    <div className="chat-bubble-text">
                      {displayText || (adaptiveCard?.content && renderAdaptiveCard(adaptiveCard.content))}
                    </div>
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
          {connectedAgentInfos.length > 0 && (
            <div className="conv-sidebar-card">
              <div className="conv-sidebar-header"><GitBranch size={15} /> Connected Agents</div>
              {connectedAgentInfos.map((agent, i) => {
                const resolved = agent.conversationId in connectedAgentLinks;
                const transcriptId = connectedAgentLinks[agent.conversationId];
                return (
                  <div key={i} className="conv-sidebar-item connected-agent-item">
                    <Bot size={14} />
                    <span className="connected-agent-name">{friendlyName(agent.botSchemaName)}</span>
                    {transcriptId ? (
                      <Link to={`/conversations/${transcriptId}`} className="connected-agent-link" title="View connected agent conversation">
                        <ExternalLink size={13} /> View
                      </Link>
                    ) : agent.conversationId && !resolved ? (
                      <span className="connected-agent-resolving">resolving…</span>
                    ) : agent.conversationId && resolved ? (
                      <span className="connected-agent-resolving">not found</span>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}

          {/* Plan Steps / Tool Calls */}
          {orchestrationSteps.length > 0 && (
            <div className="conv-sidebar-card">
              <div className="conv-sidebar-header"><Brain size={15} /> Orchestration Steps</div>
              {orchestrationSteps.map((step, i) => (
                <OrchestrationStep key={i} step={step} />
              ))}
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

function OrchestrationStep({ step }: {
  step: {
    taskDialogId: string;
    thought: string;
    type: string;
    state: string;
    executionTime: string;
    subSteps: { icon: string; name: string; detail: string }[];
  };
}) {
  const [expanded, setExpanded] = useState(false);
  const iconMap: Record<string, React.ReactNode> = {
    agent: <Bot size={12} />,
    input: <Upload size={12} />,
    redirect: <ArrowRightLeft size={12} />,
    intent: <Search size={12} />,
    variable: <Variable size={12} />,
    message: <MessageSquare size={12} />,
    user: <User size={12} />,
  };
  return (
    <div className="plan-step">
      <div className="plan-step-header" onClick={() => step.subSteps.length > 0 && setExpanded(!expanded)} style={step.subSteps.length > 0 ? { cursor: "pointer" } : undefined}>
        {step.state === "completed"
          ? <CheckCircle size={14} className="plan-icon-done" />
          : <Play size={14} className="plan-icon-running" />}
        <span className="plan-step-name">{friendlyName(step.taskDialogId)}</span>
        {step.subSteps.length > 0 && (
          <span className="plan-step-expand">
            {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            <span className="plan-step-count">{step.subSteps.length}</span>
          </span>
        )}
      </div>
      {step.thought && <div className="plan-step-thought">{step.thought}</div>}
      <div className="plan-step-meta">
        {step.type && <span className="plan-step-badge">{step.type}</span>}
        {step.executionTime && (
          <span className="plan-step-time"><Clock size={12} /> {step.executionTime}</span>
        )}
      </div>
      {expanded && step.subSteps.length > 0 && (
        <div className="plan-substeps">
          {step.subSteps.map((sub, j) => (
            <div key={j} className={`plan-substep plan-substep-${sub.icon}`}>
              <span className="plan-substep-icon">{iconMap[sub.icon] ?? <Workflow size={12} />}</span>
              <div className="plan-substep-content">
                <span className="plan-substep-name">{sub.name}</span>
                {sub.detail && <span className="plan-substep-detail">{sub.detail}</span>}
              </div>
            </div>
          ))}
        </div>
      )}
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
