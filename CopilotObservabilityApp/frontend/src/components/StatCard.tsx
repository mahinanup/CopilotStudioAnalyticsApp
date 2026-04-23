import { type ReactNode } from "react";
import { useNavigate } from "react-router-dom";

interface StatCardProps {
  title: string;
  value: number | string;
  icon: ReactNode;
  color: string;
  link?: string;
  subtitle?: string;
}

export default function StatCard({ title, value, icon, color, link, subtitle }: StatCardProps) {
  const navigate = useNavigate();

  return (
    <div
      className={`stat-card${link ? " stat-card-clickable" : ""}`}
      onClick={link ? () => navigate(link) : undefined}
      role={link ? "link" : undefined}
      tabIndex={link ? 0 : undefined}
      onKeyDown={link ? (e) => { if (e.key === "Enter" || e.key === " ") navigate(link); } : undefined}
    >
      <div className="stat-card-icon" style={{ background: `${color}12`, color }}>{icon}</div>
      <div className="stat-card-content">
        <span className="stat-card-value">{value}</span>
        <span className="stat-card-title">{title}</span>
        {subtitle && <span className="stat-card-subtitle">{subtitle}</span>}
      </div>
    </div>
  );
}
