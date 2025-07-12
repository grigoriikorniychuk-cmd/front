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
import DashboardPage from "./pages/dashboard-page/DashboardPage";
import DatalensPage from "./pages/datalens-page/DatalensPage";
import LoginPage from "./pages/login-page/LoginPage";
import PrivateRoute from "./shared/auth/PrivateRoute";
// Логотип находится в папке public и доступен напрямую

// Основной компонент приложения
const App = () => {
  return (
    <Router>
      <div className="min-h-screen bg-gray-900 text-gray-100">
        <div className="max-w-6xl mx-auto p-6">
          <div className="flex justify-between items-center mb-8">
            <div>
              <div className="mb-1">
                <img src="/logo.svg" alt="MedAI ClientAPP Logo" className="h-20" />
              </div>
              <p className="text-gray-400">Современная платформа для медицинских учреждений</p>
            </div>
          </div>

          <Navigation />

          <Routes>
            <Route path="/" element={<SearchPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/refresh-token" element={<TokenRefresher />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/datalens" element={<DatalensPage />} />
            <Route path="/admin" element={<LoginPage />} />
            <Route element={<PrivateRoute />}>
              <Route path="/admin/register-clinic" element={<ClinicRegistration />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </div>
    </Router>
  );
};

export default App;
