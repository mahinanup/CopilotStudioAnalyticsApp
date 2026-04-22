import { type ReactNode } from "react";
import { useNavigate } from "react-router-dom";

interface StatCardProps {
  title: string;
  value: number | string;
  icon: ReactNode;
  color: string;
  link?: string;
}

export default function StatCard({ title, value, icon, color, link }: StatCardProps) {
  const navigate = useNavigate();

  return (
    <div
      className={`stat-card${link ? " stat-card-clickable" : ""}`}
      style={{ borderLeft: `4px solid ${color}` }}
      onClick={link ? () => navigate(link) : undefined}
      role={link ? "link" : undefined}
      tabIndex={link ? 0 : undefined}
      onKeyDown={link ? (e) => { if (e.key === "Enter" || e.key === " ") navigate(link); } : undefined}
    >
      <div className="stat-card-icon" style={{ color }}>{icon}</div>
      <div className="stat-card-content">
        <span className="stat-card-value">{value}</span>
        <span className="stat-card-title">{title}</span>
      </div>
    </div>
  );
}
