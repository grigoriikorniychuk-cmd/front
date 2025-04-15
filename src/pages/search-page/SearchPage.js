import React, { useState } from "react";
import { getLeadsByDate } from "../../api";
import { SearchForm } from "../../features/search-form/SearchForm";
import { LeadCard } from "../../entities/lead/LeadCard";

export const SearchPage = () => {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState(null);
  const [searchDate, setSearchDate] = useState(null);
  const [clientId, setClientId] = useState("");

  // Обработчик поиска сделок
  const handleSearch = async (clientId, date) => {
    setLoading(true);
    setApiError(null);
    setLeads([]);
    setClientId(clientId);

    try {
      // Используем функцию из API
      const data = await getLeadsByDate(clientId, date);

      if (!data.success) {
        throw new Error(
          data.message || "Произошла ошибка при получении данных"
        );
      }

      // Сохраняем результаты
      setLeads(data.data.leads || []);
      setSearchDate(date);
    } catch (err) {
      setApiError(err.message);
      setLeads([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="py-6">
      <div className="text-center mb-12">
        <h1 className="text-5xl font-bold mb-4">
          Это <span className="gradient-text">AI Платформа</span><br/>
          Для <span className="gradient-text">Мед Клиник</span>
        </h1>
        <p className="text-gray-400 text-xl mb-8">
          Современная медицинская информационная система
        </p>
      </div>

      {/* Форма поиска */}
      <div className="max-w-xl mx-auto bg-gray-800 p-8 rounded-lg shadow-lg mb-12">
        <h2 className="text-2xl font-semibold mb-6">Поиск по сделкам</h2>
        <SearchForm onSearch={handleSearch} loading={loading} />
      </div>

      {/* Сообщение об ошибке API */}
      {apiError && (
        <div className="mb-6 bg-red-900 text-white p-4 rounded-md">
          <p className="font-bold">Ошибка API:</p>
          <p>{apiError}</p>
        </div>
      )}

      {/* Результаты */}
      <div>
        {leads.length > 0 ? (
          <div>
            <h2 className="text-2xl font-semibold mb-4">
              Найдено сделок за {searchDate}: {leads.length}
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {leads.map((lead) => (
                <LeadCard key={lead.id} lead={lead} clientId={clientId} />
              ))}
            </div>
          </div>
        ) : (
          !loading &&
          !apiError && (
            <div className="text-center py-10 bg-gray-800 rounded-lg">
              <p className="text-gray-400">Нет данных для отображения</p>
              <p className="text-gray-500 text-sm mt-2">
                Введите Client ID и выберите дату для получения сделок
              </p>
            </div>
          )
        )}

        {loading && (
          <div className="flex flex-col items-center justify-center py-10">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500 mb-4"></div>
            <p className="text-gray-400">Загрузка данных...</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default SearchPage;
