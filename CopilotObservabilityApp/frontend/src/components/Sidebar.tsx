import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Bot,
  MessageSquare,
  Blocks,
  Zap,
  Brain,
  Settings,
  Sun,
  Moon,
} from "lucide-react";
import { useTheme } from "../useTheme";

const navItems = [
  { to: "/connection", icon: Settings, label: "Connection" },
  { to: "/", icon: LayoutDashboard, label: "Dashboard" },
  { to: "/bots", icon: Bot, label: "Bots" },
  { to: "/conversations", icon: MessageSquare, label: "Conversations" },
  { to: "/components", icon: Blocks, label: "Bot Components" },
  { to: "/ai-events", icon: Zap, label: "AI Events" },
  { to: "/ai-models", icon: Brain, label: "AI Models" },
];

export default function Sidebar() {
  const { theme, toggle } = useTheme();

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <Bot size={28} />
        <h1>Copilot Studio Agent Insights</h1>
      </div>
      <nav className="sidebar-nav">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `nav-link ${isActive ? "active" : ""}`
            }
            end={item.to === "/"}
          >
            <item.icon size={18} />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-footer">
        <button className="theme-toggle" onClick={toggle} title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}>
          {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
          <span>{theme === "dark" ? "Light Mode" : "Dark Mode"}</span>
        </button>
      </div>
    </aside>
  );
}
