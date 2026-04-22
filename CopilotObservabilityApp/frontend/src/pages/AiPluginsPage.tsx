import { useEffect, useState } from "react";
import { api } from "../api";
import type { AiPluginOperation } from "../types";
import DataTable from "../components/DataTable";

export default function AiPluginsPage() {
  const [data, setData] = useState<AiPluginOperation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getAiPluginOperations().then(setData).finally(() => setLoading(false));
  }, []);

  const columns = [
    { key: "name" as const, header: "Name" },
    { key: "operationType" as const, header: "Operation Type" },
    { key: "description" as const, header: "Description" },
    { key: "entity" as const, header: "Entity" },
    {
      key: "createdOn" as const,
      header: "Created",
      render: (op: AiPluginOperation) =>
        op.createdOn ? new Date(op.createdOn).toLocaleDateString() : "—",
    },
  ];

  return (
    <div className="page">
      <h2 className="page-title">AI Plugin Operations</h2>
      <DataTable data={data} columns={columns} loading={loading} emptyMessage="No AI plugin operations found" />
    </div>
  );
}
