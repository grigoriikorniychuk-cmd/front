import React from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import ClinicRegistration from "./ClinicRegistration";
import TokenRefresher from "./TokenRefresher";
import SearchPage from "./pages/search-page/SearchPage";
import { ReportsPage } from "./pages/reports-page/ReportsPage";
import Navigation from "./widgets/navigation/Navigation";
import DashboardPage from "./pages/dashboard-page/DashboardPage"; // Импорт новой страницы
import DatalensPage from "./pages/datalens-page/DatalensPage";

// Основной компонент приложения
const App = () => {
  return (
    <Router>
      <div className="min-h-screen bg-gray-900 text-gray-100">
        <div className="max-w-6xl mx-auto p-6">
          <div className="flex justify-between items-center mb-8">
            <div>
              <h1 className="text-4xl font-bold text-white mb-1">
                MedAI <span className="gradient-text">ClientAPP</span>
              </h1>
              <p className="text-gray-400">Современная платформа для медицинских учреждений</p>
            </div>
          </div>

          <Navigation />

          <Routes>
            <Route path="/" element={<SearchPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/register-clinic" element={<ClinicRegistration />} />
            <Route path="/refresh-token" element={<TokenRefresher />} />
            <Route path="/dashboard" element={<DashboardPage />} /> {/* Новый маршрут */}
            <Route path="/datalens" element={<DatalensPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </div>
    </Router>
  );
};

export default App;
