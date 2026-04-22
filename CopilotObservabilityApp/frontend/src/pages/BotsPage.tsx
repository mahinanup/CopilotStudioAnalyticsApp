import { useEffect, useState } from "react";
import { api } from "../api";
import type { Bot } from "../types";
import DataTable from "../components/DataTable";

export default function BotsPage() {
  const [bots, setBots] = useState<Bot[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getBots().then(setBots).finally(() => setLoading(false));
  }, []);

  const columns = [
    { key: "name" as const, header: "Name" },
    { key: "owner" as const, header: "Owner" },
    {
      key: "isManaged" as const,
      header: "Managed",
      render: (bot: Bot) => (bot.isManaged ? "Yes" : "No"),
    },
    {
      key: "createdOn" as const,
      header: "Created",
      render: (bot: Bot) =>
        bot.createdOn ? new Date(bot.createdOn).toLocaleDateString() : "—",
    },
    {
      key: "modifiedOn" as const,
      header: "Modified",
      render: (bot: Bot) =>
        bot.modifiedOn ? new Date(bot.modifiedOn).toLocaleDateString() : "—",
    },
    { key: "status" as const, header: "Status" },
  ];

  return (
    <div className="page">
      <h2 className="page-title">Bots</h2>
      <DataTable data={bots} columns={columns} loading={loading} emptyMessage="No bots found" />
    </div>
  );
}
