import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";
import { api } from "../api";
import type { ConversationTranscript } from "../types";
import DataTable from "../components/DataTable";

const PAGE_SIZE = 20;

export default function ConversationsPage() {
  const [data, setData] = useState<ConversationTranscript[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get("q") ?? "";
  const page = Number(searchParams.get("page") ?? "1");
  const navigate = useNavigate();

  const setSearch = (q: string) => {
    const p = new URLSearchParams(searchParams);
    if (q) p.set("q", q); else p.delete("q");
    p.delete("page");
    setSearchParams(p, { replace: true });
  };

  const setPage = (pg: number) => {
    const p = new URLSearchParams(searchParams);
    if (pg > 1) p.set("page", String(pg)); else p.delete("page");
    setSearchParams(p, { replace: true });
  };

  useEffect(() => {
    api.getConversations().then((res) => {
      // Handle both new { items, totalCount } and stale cached array format
      if (Array.isArray(res)) {
        setData(res as unknown as ConversationTranscript[]);
        setTotalCount((res as unknown as ConversationTranscript[]).length);
      } else {
        setData(res.items);
        setTotalCount(res.totalCount);
      }
    }).catch(() => setData([])).finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    if (!search.trim()) return data;
    const q = search.toLowerCase();
    return data.filter(
      (c) =>
        (c.schemaName ?? "").toLowerCase().includes(q) ||
        (c.botName ?? "").toLowerCase().includes(q) ||
        (c.channel ?? "").toLowerCase().includes(q)
    );
  }, [data, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const columns = [
    { key: "schemaName" as const, header: "Name" },
    { key: "botName" as const, header: "Agent / Bot" },
    { key: "channel" as const, header: "Channel" },
    {
      key: "conversationStartTime" as const,
      header: "Started",
      render: (t: ConversationTranscript) =>
        t.conversationStartTime
          ? new Date(t.conversationStartTime).toLocaleString()
          : "—",
    },
    {
      key: "createdOn" as const,
      header: "Created",
      render: (t: ConversationTranscript) =>
        t.createdOn ? new Date(t.createdOn).toLocaleString() : "—",
    },
  ];

  return (
    <div className="page">
      <h2 className="page-title">Conversation Transcripts</h2>

      <div className="table-toolbar">
        <div className="search-box">
          <Search size={16} />
          <input
            type="text"
            placeholder="Search by name, bot, or channel..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <span className="result-count">
          {search.trim()
            ? `${filtered.length} result${filtered.length !== 1 ? "s" : ""}`
            : `${totalCount} total`
          }
        </span>
      </div>

      <DataTable
        data={paged}
        columns={columns}
        loading={loading}
        emptyMessage="No conversations found"
        onRowClick={(row) => navigate(`/conversations/${row.id}`)}
      />

      {!loading && filtered.length > PAGE_SIZE && (
        <div className="pagination">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span className="pagination-info">Page {page} of {totalPages}</span>
          <button disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      )}
    </div>
  );
}
