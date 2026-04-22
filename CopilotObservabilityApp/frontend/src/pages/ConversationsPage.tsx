import { useEffect, useState } from "react";
import { api } from "../api";
import type { ConversationTranscript } from "../types";
import DataTable from "../components/DataTable";

export default function ConversationsPage() {
  const [data, setData] = useState<ConversationTranscript[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getConversations().then(setData).finally(() => setLoading(false));
  }, []);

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
      <DataTable data={data} columns={columns} loading={loading} emptyMessage="No conversations found" />
    </div>
  );
}
