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
      <DataTable data={data} columns={columns} loading={loading} emptyMessage="No AI models found" />
    </div>
  );
}
