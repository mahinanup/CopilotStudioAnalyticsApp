import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { isConnected } from "./connectionStore";
import Sidebar from "./components/Sidebar";
import DashboardPage from "./pages/DashboardPage";
import BotsPage from "./pages/BotsPage";
import ConversationsPage from "./pages/ConversationsPage";
import ConversationDetailPage from "./pages/ConversationDetailPage";
import BotComponentsPage from "./pages/BotComponentsPage";
import AiPluginsPage from "./pages/AiPluginsPage";
import AiEventsPage from "./pages/AiEventsPage";
import AiModelsPage from "./pages/AiModelsPage";
import ConnectionPage from "./pages/ConnectionPage";
import "./App.css";

function RequireConnection({ children }: { children: React.ReactNode }) {
  if (!isConnected()) {
    return <Navigate to="/connection" replace />;
  }
  return <>{children}</>;
}

function App() {
  return (
    <BrowserRouter>
      <div className="app-layout">
        <Sidebar />
        <main className="main-content">
          <Routes>
            <Route path="/connection" element={<ConnectionPage />} />
            <Route path="/" element={<RequireConnection><DashboardPage /></RequireConnection>} />
            <Route path="/bots" element={<RequireConnection><BotsPage /></RequireConnection>} />
            <Route path="/conversations" element={<RequireConnection><ConversationsPage /></RequireConnection>} />
            <Route path="/conversations/:id" element={<RequireConnection><ConversationDetailPage /></RequireConnection>} />
            <Route path="/components" element={<RequireConnection><BotComponentsPage /></RequireConnection>} />
            <Route path="/ai-plugins" element={<RequireConnection><AiPluginsPage /></RequireConnection>} />
            <Route path="/ai-events" element={<RequireConnection><AiEventsPage /></RequireConnection>} />
            <Route path="/ai-models" element={<RequireConnection><AiModelsPage /></RequireConnection>} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;
