import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Bot,
  MessageSquare,
  Blocks,
  Plug,
  Zap,
  Brain,
  Settings,
} from "lucide-react";

const navItems = [
  { to: "/connection", icon: Settings, label: "Connection" },
  { to: "/", icon: LayoutDashboard, label: "Dashboard" },
  { to: "/bots", icon: Bot, label: "Bots" },
  { to: "/conversations", icon: MessageSquare, label: "Conversations" },
  { to: "/components", icon: Blocks, label: "Bot Components" },
  { to: "/ai-plugins", icon: Plug, label: "AI Plugins" },
  { to: "/ai-events", icon: Zap, label: "AI Events" },
  { to: "/ai-models", icon: Brain, label: "AI Models" },
];

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <Bot size={28} />
        <h1>Copilot Observatory</h1>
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
    </aside>
  );
}
