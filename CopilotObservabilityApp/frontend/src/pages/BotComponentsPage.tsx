import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, Bot as BotIcon, ChevronDown, Blocks, BookOpen, Variable, MessageSquare, Puzzle, Workflow } from "lucide-react";
import { api } from "../api";
import type { Bot, BotComponent } from "../types";
import DataTable from "../components/DataTable";

const PAGE_SIZE = 20;

const TYPE_ICONS: Record<string, { icon: typeof Blocks; color: string }> = {
  Topic: { icon: MessageSquare, color: "#6366f1" },
  "Knowledge Source": { icon: BookOpen, color: "#06b6d4" },
  "Bot Variable": { icon: Variable, color: "#f59e0b" },
  "Skill": { icon: Puzzle, color: "#10b981" },
  "Dialog": { icon: Workflow, color: "#ec4899" },
};

function BotSelector({
  bots,
  selectedBotId,
  onSelect,
  loading,
}: {
  bots: Bot[];
  selectedBotId: string | null;
  onSelect: (botId: string, botName: string) => void;
  loading: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const filtered = bots.filter((b) =>
    (b.name ?? "").toLowerCase().includes(filter.toLowerCase())
  );

  const selectedBot = bots.find((b) => b.id === selectedBotId);

  return (
    <div className="bot-selector" ref={ref}>
      <button
        className="bot-selector-trigger"
        onClick={() => setOpen(!open)}
        disabled={loading}
      >
        <BotIcon size={18} />
        <span>{selectedBot ? selectedBot.name : "Select an Agent / Bot..."}</span>
        <ChevronDown size={16} className={`chevron ${open ? "open" : ""}`} />
      </button>
      {open && (
        <div className="bot-selector-dropdown">
          <div className="bot-selector-search">
            <Search size={14} />
            <input
              type="text"
              placeholder="Search agents..."
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              autoFocus
            />
          </div>
          <div className="bot-selector-list">
            {filtered.length === 0 && (
              <div className="bot-selector-empty">No agents found</div>
            )}
            {filtered.map((b) => (
              <button
                key={b.id}
                className={`bot-selector-item ${b.id === selectedBotId ? "active" : ""}`}
                onClick={() => {
                  onSelect(b.id, b.name ?? b.id);
                  setOpen(false);
                  setFilter("");
                }}
              >
                <BotIcon size={14} />
                <span>{b.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function BotComponentsPage() {
  const [bots, setBots] = useState<Bot[]>([]);
  const [botsLoading, setBotsLoading] = useState(true);
  const [data, setData] = useState<BotComponent[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedBotId = searchParams.get("botId");
  const selectedBotName = searchParams.get("botName") ?? "";
  const page = Number(searchParams.get("page") ?? "1");
  const search = searchParams.get("q") ?? "";

  const setPage = (pg: number) => {
    const p = new URLSearchParams(searchParams);
    if (pg > 1) p.set("page", String(pg)); else p.delete("page");
    setSearchParams(p, { replace: true });
  };

  const setSearch = (q: string) => {
    const p = new URLSearchParams(searchParams);
    if (q) p.set("q", q); else p.delete("q");
    p.delete("page");
    setSearchParams(p, { replace: true });
  };

  useEffect(() => {
    api.getBots(1000).then(setBots).catch(() => setBots([])).finally(() => setBotsLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedBotId) {
      setData([]);
      return;
    }
    setLoading(true);
    api.getBotComponents(1000, selectedBotId)
      .then(setData)
      .catch(() => setData([]))
      .finally(() => setLoading(false));
  }, [selectedBotId]);

  const handleSelectBot = (botId: string, botName: string) => {
    const p = new URLSearchParams();
    p.set("botId", botId);
    p.set("botName", botName);
    setSearchParams(p, { replace: true });
  };

  // Count by component type
  const typeCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    data.forEach((c) => {
      const t = c.componentType ?? "Other";
      counts[t] = (counts[t] || 0) + 1;
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [data]);

  const filtered = useMemo(() => {
    if (!search.trim()) return data;
    const q = search.toLowerCase();
    return data.filter((c) =>
      (c.name ?? "").toLowerCase().includes(q) ||
      (c.componentType ?? "").toLowerCase().includes(q) ||
      (c.schemaName ?? "").toLowerCase().includes(q)
    );
  }, [data, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const columns = [
    { key: "name" as const, header: "Name" },
    { key: "componentType" as const, header: "Type" },
    { key: "schemaName" as const, header: "Schema" },
    { key: "description" as const, header: "Description" },
    {
      key: "createdOn" as const,
      header: "Created",
      render: (c: BotComponent) =>
        c.createdOn ? new Date(c.createdOn).toLocaleDateString() : "—",
    },
  ];

  return (
    <div className="page">
      <h2 className="page-title">Bot Components</h2>

      <BotSelector
        bots={bots}
        selectedBotId={selectedBotId}
        onSelect={handleSelectBot}
        loading={botsLoading}
      />

      {!selectedBotId && !botsLoading && (
        <div className="empty-state">
          <Blocks size={48} strokeWidth={1} />
          <p>Select an agent above to view its components</p>
        </div>
      )}

      {loading && (
        <div className="skeleton-grid">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="skeleton-card" />
          ))}
        </div>
      )}

      {selectedBotId && !loading && data.length > 0 && (
        <>
          <div className="stats-grid" style={{ marginTop: 20 }}>
            {typeCounts.map(([type, count]) => {
              const cfg = TYPE_ICONS[type] ?? { icon: Blocks, color: "#8b5cf6" };
              const Icon = cfg.icon;
              return (
                <div key={type} className="stat-card">
                  <div className="stat-card-icon" style={{ background: `${cfg.color}12`, color: cfg.color }}>
                    <Icon size={24} />
                  </div>
                  <div className="stat-card-content">
                    <span className="stat-card-value">{count}</span>
                    <span className="stat-card-title">{type}</span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="table-toolbar">
            <div className="search-box">
              <Search size={16} />
              <input
                type="text"
                placeholder="Search by name, type, or schema..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <span className="result-count">
              {search.trim()
                ? `${filtered.length} result${filtered.length !== 1 ? "s" : ""}`
                : `${data.length} total`}
            </span>
          </div>

          <DataTable data={paged} columns={columns} loading={false} emptyMessage="No components match your search" />

          {filtered.length > PAGE_SIZE && (
            <div className="pagination">
              <button disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
              <span className="pagination-info">Page {page} of {totalPages}</span>
              <button disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
            </div>
          )}
        </>
      )}

      {selectedBotId && !loading && data.length === 0 && (
        <div className="empty-state">
          <Blocks size={48} strokeWidth={1} />
          <p>No components found for {selectedBotName || "this agent"}</p>
        </div>
      )}
    </div>
  );
}
