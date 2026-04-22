import { useEffect, useState } from "react";
import { api } from "../api";
import type { AiModel } from "../types";
import DataTable from "../components/DataTable";

export default function AiModelsPage() {
  const [data, setData] = useState<AiModel[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getAiModels().then(setData).finally(() => setLoading(false));
  }, []);

  const columns = [
    { key: "name" as const, header: "Name" },
    { key: "modelType" as const, header: "Type" },
    { key: "owner" as const, header: "Owner" },
    {
      key: "status" as const,
      header: "Status",
      render: (m: AiModel) => (m.status != null ? String(m.status) : "—"),
    },
    {
      key: "createdOn" as const,
      header: "Created",
      render: (m: AiModel) =>
        m.createdOn ? new Date(m.createdOn).toLocaleDateString() : "—",
    },
  ];

  return (
    <div className="page">
      <h2 className="page-title">AI Models</h2>
      <DataTable data={data} columns={columns} loading={loading} emptyMessage="No AI models found" />
    </div>
  );
}
