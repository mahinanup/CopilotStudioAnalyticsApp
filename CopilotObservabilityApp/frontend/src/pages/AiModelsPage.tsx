import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";
import { api } from "../api";
import type { AiModel } from "../types";
import DataTable from "../components/DataTable";

const PAGE_SIZE = 20;

export default function AiModelsPage() {
  const [data, setData] = useState<AiModel[]>([]);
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
    api.getAiModels(1000).then(setData).catch(() => setData([])).finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    if (!search.trim()) return data;
    const q = search.toLowerCase();
    return data.filter((m) =>
      (m.name ?? "").toLowerCase().includes(q) ||
      (m.owner ?? "").toLowerCase().includes(q)
    );
  }, [data, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const columns = [
    { key: "name" as const, header: "Name" },
    { key: "templateId" as const, header: "Template" },
    { key: "owner" as const, header: "Owner" },
    {
      key: "isManaged" as const,
      header: "Managed",
      render: (m: AiModel) => (m.isManaged ? "Yes" : "No"),
    },
    {
      key: "createdOn" as const,
      header: "Created",
      render: (m: AiModel) =>
        m.createdOn ? new Date(m.createdOn).toLocaleDateString() : "—",
    },
    {
      key: "modifiedOn" as const,
      header: "Modified",
      render: (m: AiModel) =>
        m.modifiedOn ? new Date(m.modifiedOn).toLocaleDateString() : "—",
    },
  ];

  return (
    <div className="page">
      <h2 className="page-title">AI Models</h2>

      <div className="table-toolbar">
        <div className="search-box">
          <Search size={16} />
          <input
            type="text"
            placeholder="Search by name or owner..."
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

      <DataTable data={paged} columns={columns} loading={loading} emptyMessage="No AI models found" />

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
