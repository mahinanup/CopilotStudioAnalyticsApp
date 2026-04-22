import { useEffect, useState } from "react";
import { api } from "../api";
import type { AiEvent } from "../types";
import DataTable from "../components/DataTable";

export default function AiEventsPage() {
  const [data, setData] = useState<AiEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getAiEvents().then(setData).finally(() => setLoading(false));
  }, []);

  const columns = [
    { key: "name" as const, header: "Name" },
    { key: "eventType" as const, header: "Event Type" },
    { key: "conversationId" as const, header: "Conversation" },
    {
      key: "statusCode" as const,
      header: "Status",
      render: (e: AiEvent) => (e.statusCode != null ? String(e.statusCode) : "—"),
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
      <DataTable data={data} columns={columns} loading={loading} emptyMessage="No AI events found" />
    </div>
  );
}
