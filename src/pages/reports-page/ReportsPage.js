import React, { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { generateReport } from "../../api";
import "./ReportsPage.css";

export const ReportsPage = () => {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [clinicId, setClinicId] = useState("");
  const [adminIds, setAdminIds] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [reportResult, setReportResult] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  const clientId = queryParams.get("client_id") || localStorage.getItem("clientId") || "";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setReportResult(null);

    const adminIdsArray = adminIds
      ? adminIds.split(",").map((id) => id.trim())
      : [];

    try {
      const reportData = {
        start_date: startDate,
        end_date: endDate,
        clinic_id: clinicId || undefined,
        administrator_ids: adminIdsArray.length > 0 ? adminIdsArray : undefined,
        report_type: "full",
      };

      const response = await generateReport(clientId, reportData);
      
      if (!response.success) {
        throw new Error(response.message || "Не удалось сгенерировать отчёт");
      }

      setReportResult(response.data);
    } catch (err) {
      console.error("Error generating report:", err);
      setError(err.message || "Произошла ошибка при генерации отчёта");
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadReport = (fileType) => {
    if (!reportResult || !reportResult.files) return;
    
    const fileUrl = fileType === 'pdf' 
      ? reportResult.files.pdf_url 
      : reportResult.files.excel_url;
      
    if (fileUrl) {
      window.open(fileUrl, "_blank");
    } else {
      setError(`Файл ${fileType.toUpperCase()} недоступен`);
    }
  };

  return (
    <div className="reports-page">
      <div className="page-header">
        <h1 className="text-3xl font-bold text-white mb-4">Генерация отчётов</h1>
        <p className="text-gray-300 mb-6">
          Выберите период и параметры для генерации отчёта по звонкам
        </p>
      </div>

      <div className="bg-gray-800 rounded-lg shadow-lg p-6 mb-8">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-gray-300 text-sm font-medium mb-2">
                Начальная дата (DD.MM.YYYY)
              </label>
              <input
                type="text"
                placeholder="01.04.2025"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full bg-gray-700 text-white border border-gray-600 rounded py-2 px-3 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                required
              />
            </div>
            <div>
              <label className="block text-gray-300 text-sm font-medium mb-2">
                Конечная дата (DD.MM.YYYY)
              </label>
              <input
                type="text"
                placeholder="15.04.2025"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full bg-gray-700 text-white border border-gray-600 rounded py-2 px-3 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-gray-300 text-sm font-medium mb-2">
              ID клиники (опционально)
            </label>
            <input
              type="text"
              placeholder="ID клиники"
              value={clinicId}
              onChange={(e) => setClinicId(e.target.value)}
              className="w-full bg-gray-700 text-white border border-gray-600 rounded py-2 px-3 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-gray-300 text-sm font-medium mb-2">
              ID администраторов (через запятую, опционально)
            </label>
            <input
              type="text"
              placeholder="admin1, admin2, admin3"
              value={adminIds}
              onChange={(e) => setAdminIds(e.target.value)}
              className="w-full bg-gray-700 text-white border border-gray-600 rounded py-2 px-3 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={loading}
              className="gradient-button flex items-center px-4 py-2 text-white rounded-md transition-all"
            >
              {loading ? (
                <>
                  <svg
                    className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    ></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    ></path>
                  </svg>
                  Генерация...
                </>
              ) : (
                "Сгенерировать отчёт"
              )}
            </button>
          </div>
        </form>
      </div>

      {error && (
        <div className="bg-red-900/50 border border-red-800 text-white rounded-md p-4 mb-8">
          <p className="font-medium">Ошибка:</p>
          <p>{error}</p>
        </div>
      )}

      {reportResult && (
        <div className="bg-gray-800 rounded-lg shadow-lg p-6">
          <h2 className="text-xl font-semibold text-white mb-4">Отчёт успешно сгенерирован</h2>
          <div className="bg-gray-700/50 rounded-md p-4 mb-5 border border-gray-600">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-gray-400 text-sm">ID отчёта:</p>
                <p className="text-white">{reportResult.report_id}</p>
              </div>
              <div>
                <p className="text-gray-400 text-sm">Период:</p>
                <p className="text-white">
                  {reportResult.start_date} — {reportResult.end_date}
                </p>
              </div>
              <div>
                <p className="text-gray-400 text-sm">Дата создания:</p>
                <p className="text-white">{reportResult.created_at}</p>
              </div>
              <div>
                <p className="text-gray-400 text-sm">Тип отчёта:</p>
                <p className="text-white">
                  {reportResult.report_type === "full"
                    ? "Полный"
                    : reportResult.report_type === "summary"
                    ? "Краткий"
                    : "Индивидуальный"}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-4">
            <button
              onClick={() => handleDownloadReport("pdf")}
              className="bg-gradient-to-r from-red-500 to-red-700 hover:from-red-600 hover:to-red-800 text-white px-4 py-2 rounded-md flex items-center"
              disabled={!reportResult.files || !reportResult.files.pdf_url}
            >
              <svg
                className="h-5 w-5 mr-2"
                fill="currentColor"
                viewBox="0 0 20 20"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  fillRule="evenodd"
                  d="M6 2a2 2 0 00-2 2v12a2 2 0 002 2h8a2 2 0 002-2V7.414A2 2 0 0015.414 6L12 2.586A2 2 0 0010.586 2H6zm5 6a1 1 0 10-2 0v3.586l-1.293-1.293a1 1 0 10-1.414 1.414l3 3a1 1 0 001.414 0l3-3a1 1 0 00-1.414-1.414L11 11.586V8z"
                  clipRule="evenodd"
                ></path>
              </svg>
              Скачать PDF отчёт
            </button>
            <button
              onClick={() => handleDownloadReport("excel")}
              className="bg-gradient-to-r from-green-500 to-green-700 hover:from-green-600 hover:to-green-800 text-white px-4 py-2 rounded-md flex items-center"
              disabled={!reportResult.files || !reportResult.files.excel_url}
            >
              <svg
                className="h-5 w-5 mr-2"
                fill="currentColor"
                viewBox="0 0 20 20"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  fillRule="evenodd"
                  d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z"
                  clipRule="evenodd"
                ></path>
              </svg>
              Скачать Excel отчёт
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
