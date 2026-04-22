import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";
import { api } from "../api";
import type { AiEvent } from "../types";
import DataTable from "../components/DataTable";

const PAGE_SIZE = 20;

export default function AiEventsPage() {
  const [data, setData] = useState<AiEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get("q") ?? "";
  const page = Number(searchParams.get("page") ?? "1");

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
    api.getAiEvents(1000).then(setData).catch(() => setData([])).finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    if (!search.trim()) return data;
    const q = search.toLowerCase();
    return data.filter((e) => (e.aiModelName ?? "").toLowerCase().includes(q));
  }, [data, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const columns = [
    { key: "aiModelName" as const, header: "AI Model" },
    { key: "consumptionSource" as const, header: "Consumption Source" },
    { key: "dataType" as const, header: "Data Type" },
    { key: "dataInfo" as const, header: "Data Info" },
    { key: "eventData" as const, header: "Event Data" },
    { key: "output" as const, header: "Output" },
    { key: "dataInfoFile" as const, header: "Data Info File" },
    { key: "outputFile" as const, header: "Output File" },
    {
      key: "processingStatus" as const,
      header: "Processing Status",
      render: (e: AiEvent) => (e.processingStatus != null ? String(e.processingStatus) : "—"),
    },
    {
      key: "createdOn" as const,
      header: "Created",
      render: (e: AiEvent) =>
        e.createdOn ? new Date(e.createdOn).toLocaleString() : "—",
    },
  ];

  return (
    <div className="page">
      <h2 className="page-title">AI Events</h2>

      <div className="table-toolbar">
        <div className="search-box">
          <Search size={16} />
          <input
            type="text"
            placeholder="Search by AI Model..."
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

      <DataTable data={paged} columns={columns} loading={loading} emptyMessage="No AI events found" />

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
