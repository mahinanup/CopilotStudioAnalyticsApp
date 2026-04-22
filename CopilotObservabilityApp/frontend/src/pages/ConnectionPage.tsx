import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Settings, LogOut } from "lucide-react";
import { getConnection, saveConnection, clearConnection, type ConnectionSettings } from "../connectionStore";

export default function ConnectionPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState<ConnectionSettings>({
    environmentUrl: "",
    tenantId: "",
    clientId: "",
    clientSecret: "",
  });
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const existing = getConnection();
    if (existing) {
      setForm(existing);
      setConnected(true);
    }
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveConnection(form);
    setConnected(true);
    navigate("/");
  };

  const handleDisconnect = () => {
    clearConnection();
    setForm({ environmentUrl: "", tenantId: "", clientId: "", clientSecret: "" });
    setConnected(false);
  };

  const handleChange = (field: keyof ConnectionSettings, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const isValid =
    form.environmentUrl.trim() !== "" &&
    form.tenantId.trim() !== "" &&
    form.clientId.trim() !== "" &&
    form.clientSecret.trim() !== "";

  return (
    <div className="page">
      <h2 className="page-title">
        <Settings size={24} style={{ marginRight: 8, verticalAlign: "middle" }} />
        Dataverse Connection
      </h2>

      {connected && (
        <div className="connection-status connected">
          Connected to <strong>{form.environmentUrl}</strong>
          <button className="btn btn-danger" onClick={handleDisconnect}>
            <LogOut size={14} /> Disconnect
          </button>
        </div>
      )}

      <div className="form-card">
        <p className="form-description">
          Enter your Dataverse / Power Platform environment credentials below.
          These are stored only in your browser's session storage and will be cleared when you close the tab.
        </p>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="envUrl">Environment URL</label>
            <input
              id="envUrl"
              type="url"
              placeholder="https://yourorg.crm.dynamics.com"
              value={form.environmentUrl}
              onChange={(e) => handleChange("environmentUrl", e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="tenantId">Tenant ID</label>
            <input
              id="tenantId"
              type="text"
              placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
              value={form.tenantId}
              onChange={(e) => handleChange("tenantId", e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="clientId">Client ID (App Registration)</label>
            <input
              id="clientId"
              type="text"
              placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
              value={form.clientId}
              onChange={(e) => handleChange("clientId", e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="clientSecret">Client Secret</label>
            <input
              id="clientSecret"
              type="password"
              placeholder="Enter client secret"
              value={form.clientSecret}
              onChange={(e) => handleChange("clientSecret", e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={!isValid}>
            {connected ? "Update & Reconnect" : "Connect"}
          </button>
        </form>

        <div className="security-disclaimer">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
          <span>
            Your credentials are never sent to or stored on any server. They are kept only in your browser's session storage and are automatically purged when you close this tab or browser. All API calls are made directly from your session.
          </span>
        </div>
      </div>
    </div>
  );
}
