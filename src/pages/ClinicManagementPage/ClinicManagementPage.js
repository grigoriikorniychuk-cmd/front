import React, { useState, useEffect } from 'react';
import { getClinics, syncAndTranscribeClinicData, analyzeClinicData, updateDatalensUrl, getCallStatsForClinic, syncWithPostgres } from '../../api';

const ClinicManagementPage = () => {
  const [clinics, setClinics] = useState([]);
  const [selectedClinic, setSelectedClinic] = useState(null);
  const [dateRange, setDateRange] = useState({ from: '', to: '' });
  const [datalensUrl, setDatalensUrl] = useState('');
  const [callStats, setCallStats] = useState(null);
  const [isStatsLoading, setIsStatsLoading] = useState(false);
  const [isSyncLoading, setIsSyncLoading] = useState(false);
  const [isAnalyzeLoading, setIsAnalyzeLoading] = useState(false);
  const [isUrlLoading, setIsUrlLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    const fetchClinics = async () => {
      try {
        const clinicsData = await getClinics();
        setClinics(clinicsData);
      } catch (error) {
        setStatusMessage(`Ошибка при загрузке клиник: ${error.message}`);
      }
    };
    fetchClinics();
  }, []);

  const formatDateForApi = (dateString) => {
    if (!dateString) return '';
    const [year, month, day] = dateString.split('-');
    return `${day}.${month}.${year}`;
  };

  const handleSelectClinic = async (clinic) => {
    setSelectedClinic(clinic);
    setDatalensUrl(clinic.datalens_dashboard_url || '');
    setStatusMessage('');
    setCallStats(null);
    setIsStatsLoading(true);
    try {
      const stats = await getCallStatsForClinic(clinic.client_id);
      setCallStats(stats);
    } catch (error) {
      setStatusMessage(`Ошибка при загрузке статистики звонков: ${error.message}`);
    } finally {
      setIsStatsLoading(false);
    }
  };

  const handleSyncAndTranscribe = async () => {
    if (!selectedClinic) {
      setStatusMessage('Сначала выберите клинику.');
      return;
    }
    if (!dateRange.from || !dateRange.to) {
      setStatusMessage('Пожалуйста, выберите начальную и конечную даты.');
      return;
    }
    setIsSyncLoading(true);
    try {
      const formattedFrom = formatDateForApi(dateRange.from);
      const formattedTo = formatDateForApi(dateRange.to);
      
      setStatusMessage('Этап 1/2: Синхронизация звонков с AmoCRM...');
      await new Promise(resolve => setTimeout(resolve, 1000)); // Небольшая задержка для показа статуса
      
      setStatusMessage('Этап 2/2: Транскрипция звонков...');
      await syncAndTranscribeClinicData(selectedClinic.client_id, formattedFrom, formattedTo);
      
      setStatusMessage('Синхронизация и транскрипция успешно завершены.');
      
      // Обновляем статистику звонков
      try {
        const stats = await getCallStatsForClinic(selectedClinic.client_id);
        setCallStats(stats);
      } catch (statsError) {
        console.error('Ошибка при обновлении статистики:', statsError);
      }
    } catch (error) {
      setStatusMessage(`Ошибка при синхронизации и транскрипции: ${error.message}`);
    } finally {
      setIsSyncLoading(false);
    }
  };

  const handleAnalyze = async () => {
    if (!selectedClinic) {
      setStatusMessage('Сначала выберите клинику.');
      return;
    }
    if (!dateRange.from || !dateRange.to) {
      setStatusMessage('Пожалуйста, выберите начальную и конечную даты.');
      return;
    }
    setIsAnalyzeLoading(true);
    try {
      const formattedFrom = formatDateForApi(dateRange.from);
      const formattedTo = formatDateForApi(dateRange.to);
      
      setStatusMessage('Этап 1/2: Анализ звонков...');
      await new Promise(resolve => setTimeout(resolve, 1000)); // Небольшая задержка для показа статуса
      
      setStatusMessage('Этап 2/3: Анализ рекомендаций...');
      await analyzeClinicData(selectedClinic.client_id, formattedFrom, formattedTo);

      setStatusMessage('Этап 3/3: Синхронизация с базой данных...');
      await syncWithPostgres();
      
      setStatusMessage('Анализ и синхронизация успешно завершены.');
    } catch (error) {
      setStatusMessage(`Ошибка при анализе: ${error.message}`);
    } finally {
      setIsAnalyzeLoading(false);
    }
  };

  const handleUpdateUrl = async () => {
    if (!selectedClinic) {
      setStatusMessage('Сначала выберите клинику.');
      return;
    }
    if (!datalensUrl) {
      setStatusMessage('Введите URL дашборда.');
      return;
    }
    setIsUrlLoading(true);
    setStatusMessage('Обновление ссылки на дашборд Datalens...');
    try {
      await updateDatalensUrl(selectedClinic.client_id, datalensUrl);
      setStatusMessage('Ссылка на дашборд успешно обновлена!');
    } catch (error) {
      setStatusMessage(`Ошибка при обновлении URL: ${error.message}`);
    } finally {
      setIsUrlLoading(false);
    }
  };

  return (
    <div className="py-6">
      <h1 className="text-3xl font-bold text-center mb-8">Управление клиниками</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-7xl mx-auto">
        
        {/* Список клиник */}
        <div className="md:col-span-1 bg-white p-6 rounded-lg shadow-md">
          <h2 className="text-xl font-semibold mb-4">Список клиник</h2>
          <ul>
            {clinics.map(clinic => (
              <li 
                key={clinic.id}
                onClick={() => handleSelectClinic(clinic)}
                className={`p-3 rounded-md cursor-pointer transition-colors mb-2 ${
                  selectedClinic?.id === clinic.id ? 'bg-blue-500 text-white' : 'hover:bg-gray-100'
                }`}>
                {clinic.name}
              </li>
            ))}
          </ul>
        </div>

        {/* Панель управления */}
        <div className="md:col-span-2 bg-white p-6 rounded-lg shadow-md">
          {selectedClinic ? (
            <div>
              <h2 className="text-2xl font-bold mb-4">{selectedClinic.name}</h2>

              <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <h3 className="font-semibold text-lg text-blue-800">Статистика по звонкам</h3>
                {isStatsLoading ? (
                  <p className="text-gray-600">Загрузка статистики...</p>
                ) : callStats && callStats.count > 0 ? (
                  <p className="text-gray-700 mt-2">
                    В базе данных найдено <strong>{callStats.count}</strong> записей о звонках за период с <strong>{callStats.from}</strong> по <strong>{callStats.to}</strong>.
                  </p>
                ) : (
                  <p className="text-gray-700 mt-2">
                    В базе данных нет записей о звонках. Вы можете запустить обработку данных вручную, чтобы синхронизировать их.
                  </p>
                )}
              </div>
              
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Диапазон дат для обработки</label>
                  <div className="flex items-center space-x-2 mt-1">
                    <input 
                      type="date" 
                      value={dateRange.from}
                      onChange={e => setDateRange({...dateRange, from: e.target.value})}
                      className="w-full p-2 border border-gray-300 rounded-md"
                    />
                    <span>-</span>
                    <input 
                      type="date" 
                      value={dateRange.to}
                      onChange={e => setDateRange({...dateRange, to: e.target.value})}
                      className="w-full p-2 border border-gray-300 rounded-md"
                    />
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mt-2">
                    <button 
                      onClick={handleSyncAndTranscribe}
                      disabled={isSyncLoading || isAnalyzeLoading}
                      className="bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 disabled:bg-gray-400 transition-colors">
                      {isSyncLoading ? 'Синхронизация...' : 'Синхронизация + Транскрипция'}
                    </button>
                    <button 
                      onClick={handleAnalyze}
                      disabled={isSyncLoading || isAnalyzeLoading}
                      className="bg-green-600 text-white py-2 px-4 rounded-md hover:bg-green-700 disabled:bg-gray-400 transition-colors">
                      {isAnalyzeLoading ? 'Анализ...' : 'Анализ звонков'}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">URL дашборда Datalens</label>
                  <input 
                    type="text" 
                    value={datalensUrl}
                    onChange={e => setDatalensUrl(e.target.value)}
                    placeholder="https://datalens.yandex/xxxxxxxxxxxx"
                    className="w-full mt-1 p-2 border border-gray-300 rounded-md"
                  />
                  <button 
                    onClick={handleUpdateUrl}
                    disabled={isUrlLoading}
                    className="w-full mt-2 bg-green-600 text-white py-2 px-4 rounded-md hover:bg-green-700 disabled:bg-gray-400 transition-colors">
                    {isUrlLoading ? 'Обновление...' : 'Обновить URL дашборда'}
                  </button>
                </div>
              </div>

              {statusMessage && (
                <div className="mt-4 p-4 bg-gray-100 rounded-md">
                  <h3 className="font-semibold">Статус выполнения:</h3>
                  <pre className="whitespace-pre-wrap text-sm">{statusMessage}</pre>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center text-gray-500">
              <p>Выберите клинику из списка, чтобы начать управление.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ClinicManagementPage;
