import { useEffect, useState } from "react";
import { api } from "../api";
import type { BotComponent } from "../types";
import DataTable from "../components/DataTable";

export default function BotComponentsPage() {
  const [data, setData] = useState<BotComponent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getBotComponents().then(setData).finally(() => setLoading(false));
  }, []);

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
      <DataTable data={data} columns={columns} loading={loading} emptyMessage="No bot components found" />
    </div>
  );
}
