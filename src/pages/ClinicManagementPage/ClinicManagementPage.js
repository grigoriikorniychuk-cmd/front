import React, { useState, useEffect } from "react";
import {
  getClinics,
  updateDatalensUrl,
  getCallStatsForClinic,
  startCallsExport, // Новый импорт
  getCallsExportResults, // Новый импорт
  getElevenLabsBalance, // Новый импорт
  refreshClinicToken, // Новый импорт
  startTranscriptionProcess,
  startAnalysisProcess,
  startRecommendationsProcess,
  checkTranscriptionStatus,
  checkAnalysisStatus,
  checkRecommendationsStatus,
} from "../../api";

const ClinicManagementPage = () => {
  const [clinics, setClinics] = useState([]);
  const [selectedClinic, setSelectedClinic] = useState(null);
  const [dateRange, setDateRange] = useState({ from: "", to: "" });
  const [datalensUrl, setDatalensUrl] = useState("");
  const [callStats, setCallStats] = useState(null);
  const [isStatsLoading, setIsStatsLoading] = useState(false);
  const [isUrlLoading, setIsUrlLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");

  // Новые состояния для статистики и баланса
  const [elevenLabsBalance, setElevenLabsBalance] = useState(null);
  const [exportStats, setExportStats] = useState(null);

  const [processes, setProcesses] = useState({
    sync: { status: 'idle', progress: 0 },
    transcribe: { status: 'idle', progress: 0 },
    analyze: { status: 'idle', progress: 0 },
    recommendations: { status: 'idle', progress: 0 }
  });
  const [activeProcess, setActiveProcess] = useState(null);
  const [pollingIntervals, setPollingIntervals] = useState({});

  useEffect(() => {
    const fetchClinicsAndBalance = async () => {
      try {
        const clinicsData = await getClinics();
        setClinics(clinicsData);
        const balanceData = await getElevenLabsBalance();
        setElevenLabsBalance(balanceData);
      } catch (error) {
        setStatusMessage(`Ошибка при загрузке данных: ${error.message}`);
      }
    };
    fetchClinicsAndBalance();
  }, []);

  const formatDateForApi = (dateString) => {
    if (!dateString) return "";
    const [year, month, day] = dateString.split("-");
    return `${day}.${month}.${year}`;
  };

  // Вспомогательные функции для управления процессами
  const setProcessStatus = (processType, status) => {
    setProcesses(prev => ({
      ...prev,
      [processType]: { ...prev[processType], status }
    }));
  };

  const updateProgress = (processType, progress) => {
    setProcesses(prev => ({
      ...prev,
      [processType]: { ...prev[processType], progress }
    }));
  };

  // Функция сброса всех состояний процессов
  const resetProcessStates = () => {
    // Очищаем все активные интервалы опроса
    Object.values(pollingIntervals).forEach(interval => {
      clearInterval(interval);
    });
    setPollingIntervals({});
    
    // Сбрасываем активный процесс
    setActiveProcess(null);
    
    // Сбрасываем все состояния процессов к idle
    setProcesses({
      sync: { status: 'idle', progress: 0 },
      transcribe: { status: 'idle', progress: 0 },
      analyze: { status: 'idle', progress: 0 },
      recommendations: { status: 'idle', progress: 0 }
    });
  };

  // Функция для отслеживания статуса процесса
  const startStatusPolling = (processType, clientId, startDate, endDate) => {
    const statusFunctions = {
      transcribe: checkTranscriptionStatus,
      analyze: checkAnalysisStatus,
      recommendations: checkRecommendationsStatus
    };

    const statusFunction = statusFunctions[processType];
    if (!statusFunction) return;

    // Очищаем предыдущий интервал если есть
    if (pollingIntervals[processType]) {
      clearInterval(pollingIntervals[processType]);
    }

    // Запускаем опрос статуса каждые 5 секунд
    const intervalId = setInterval(async () => {
      try {
        const statusData = await statusFunction(clientId, startDate, endDate);
        
        
        // Обновляем прогресс
        updateProgress(processType, statusData.progress_percentage || 0);
        
        // Обновляем статусное сообщение во время выполнения
        if (processType === 'recommendations') {
          // Для рекомендаций показываем статус на основе analysis_available
          if (!statusData.analysis_available) {
            setStatusMessage('Анализ рекомендаций запущен. Отслеживание прогресса...');
          }
        } else {
          // Для транскрибации и анализа используем обычную логику с прогрессом
          const progressMessages = {
            transcribe: `Транскрибация в процессе... ${statusData.progress_percentage || 0}%`,
            analyze: `Анализ звонков в процессе... ${statusData.progress_percentage || 0}%`
          };
          
          if (statusData.overall_status === 'running' || statusData.overall_status === 'partial') {
            setStatusMessage(progressMessages[processType] || `Процесс в работе... ${statusData.progress_percentage || 0}%`);
          }
        }
        
        // Проверяем завершение
        const isCompleted = processType === 'recommendations' 
          ? statusData.analysis_available === true
          : statusData.overall_status === 'completed';
          
        if (isCompleted) {
          setProcessStatus(processType, 'completed');
          setActiveProcess(null);
          
          // Обновляем статусное сообщение в зависимости от процесса
          const completionMessages = {
            transcribe: 'Транскрибация звонков успешно завершена!',
            analyze: 'Анализ звонков успешно завершен!',
            recommendations: 'Анализ рекомендаций успешно завершен!'
          };
          setStatusMessage(completionMessages[processType] || 'Процесс завершен!');

          // Обновляем баланс после транскрибации
          if (processType === 'transcribe') {
            getElevenLabsBalance().then(setElevenLabsBalance).catch(console.error);
          }
          
          clearInterval(intervalId);
          setPollingIntervals(prev => {
            const newIntervals = { ...prev };
            delete newIntervals[processType];
            return newIntervals;
          });
        } else if (statusData.overall_status === 'partial' && statusData.progress_percentage === 100) {
          setProcessStatus(processType, 'completed');
          setActiveProcess(null);
          
          // Обновляем статусное сообщение в зависимости от процесса
          const completionMessages = {
            transcribe: 'Транскрибация звонков завершена!',
            analyze: 'Анализ звонков завершен!',
            recommendations: 'Анализ рекомендаций завершен!'
          };
          setStatusMessage(completionMessages[processType] || 'Процесс завершен!');

          // Обновляем баланс после транскрибации
          if (processType === 'transcribe') {
            getElevenLabsBalance().then(setElevenLabsBalance).catch(console.error);
          }
          
          clearInterval(intervalId);
          setPollingIntervals(prev => {
            const newIntervals = { ...prev };
            delete newIntervals[processType];
            return newIntervals;
          });
        }
      } catch (error) {
        console.error(`Ошибка опроса статуса для ${processType}:`, error);
      }
    }, 5000);

    setPollingIntervals(prev => ({ ...prev, [processType]: intervalId }));
  };

  const handleStartSync = async () => {
    if (!selectedClinic || !dateRange.from || !dateRange.to || activeProcess) return;

    setActiveProcess('sync');
    setProcessStatus('sync', 'running');
    setStatusMessage("Запуск экспорта звонков из AmoCRM...");
    setExportStats(null);

    const formattedFrom = formatDateForApi(dateRange.from);
    const formattedTo = formatDateForApi(dateRange.to);

    try {
      const exportParams = {
        client_id: selectedClinic.client_id,
        start_date: formattedFrom,
        end_date: formattedTo,
        max_pages: 10,
        detailed: true,
        max_calls: 500,
        concurrency: 5,
        filter_zero_duration: true,
      };

      const exportResult = await startCallsExport(exportParams);

      // Если экспорт не нашел задач, не запускаем опрос
      if (exportResult.total_found === 0 || exportResult.tasks_queued === 0) {
        setStatusMessage(exportResult.message || "Не найдено звонков для обработки за указанный период.");
        setProcessStatus('sync', 'completed');
        setActiveProcess(null);
        return;
      }

      setStatusMessage(exportResult.message || "Экспорт запущен, идет обработка данных. Это может занять несколько минут.");

      // Логика опроса с таймаутом (увеличен для больших объемов - неделя звонков может быть тысячи записей)
      const pollingTimeout = 60 * 60 * 1000; // 60 минут (1 час)
      const startTime = Date.now();

      const poll = async () => {
        const elapsed = Math.floor((Date.now() - startTime) / 1000); // секунды
        const minutes = Math.floor(elapsed / 60);
        const seconds = elapsed % 60;
        
        if (Date.now() - startTime > pollingTimeout) {
          setStatusMessage("Процесс занимает больше времени, чем ожидалось. Пожалуйста, проверьте результат позже.");
          setProcessStatus('sync', 'error');
          setActiveProcess(null);
          if (pollingIntervals.sync) clearTimeout(pollingIntervals.sync);
          return;
        }

        try {
          console.log('[Sync Polling] Запрос результатов экспорта:', { client_id: selectedClinic.client_id, start_date: formattedFrom, end_date: formattedTo });
          const results = await getCallsExportResults(selectedClinic.client_id, formattedFrom, formattedTo);
          console.log('[Sync Polling] Получен ответ:', results);

          if (results.processing) {
            console.log('[Sync Polling] Процесс еще выполняется (404)');
            setStatusMessage(`Обработка звонков продолжается... Прошло времени: ${minutes}м ${seconds}с. Следующая проверка через 20 секунд.`);
            const intervalId = setTimeout(poll, 20000);
            setPollingIntervals(prev => ({ ...prev, sync: intervalId }));
          } else if (results.success) {
            console.log('[Sync Polling] Экспорт успешно завершен!');
            setProcessStatus('sync', 'completed');
            setActiveProcess(null);
            setStatusMessage(results.message);
            setExportStats(results.statistics);
            getCallStatsForClinic(selectedClinic.client_id).then(setCallStats).catch(console.error);
            if (pollingIntervals.sync) clearTimeout(pollingIntervals.sync);
          }
        } catch (pollError) {
          console.error('[Sync Polling] Ошибка при опросе:', pollError);
          setProcessStatus('sync', 'error');
          setActiveProcess(null);
          setStatusMessage(`Ошибка при получении результатов экспорта: ${pollError.message}`);
          if (pollingIntervals.sync) clearTimeout(pollingIntervals.sync);
        }
      };

      const initialTimeoutId = setTimeout(poll, 30000);
      setPollingIntervals(prev => ({ ...prev, sync: initialTimeoutId }));

    } catch (error) {
      setProcessStatus('sync', 'error');
      setActiveProcess(null);
      setStatusMessage(`Ошибка синхронизации: ${error.message}`);
    }
  };

  const handleStartTranscription = async () => {
    if (!selectedClinic || !dateRange.from || !dateRange.to || activeProcess) return;

    setActiveProcess('transcribe');
    setProcessStatus('transcribe', 'running');
    setStatusMessage("Запуск транскрибации звонков...");

    try {
      const formattedFrom = formatDateForApi(dateRange.from);
      const formattedTo = formatDateForApi(dateRange.to);

      await startTranscriptionProcess(selectedClinic.client_id, formattedFrom, formattedTo);
      setStatusMessage("Транскрибация запущена. Отслеживание прогресса...");
      
      // Запускаем отслеживание статуса
      startStatusPolling('transcribe', selectedClinic.client_id, formattedFrom, formattedTo);

    } catch (error) {
      setProcessStatus('transcribe', 'error');
      setActiveProcess(null);
      const errorMessage = typeof error === 'string' ? error : error.message || 'Неизвестная ошибка';
      setStatusMessage(`Ошибка транскрибации: ${errorMessage}`);
    }
  };

  const handleStartAnalysis = async () => {
    if (!selectedClinic || !dateRange.from || !dateRange.to || activeProcess) return;

    setActiveProcess('analyze');
    setProcessStatus('analyze', 'running');
    setStatusMessage("Запуск анализа звонков...");

    try {
      const formattedFrom = formatDateForApi(dateRange.from);
      const formattedTo = formatDateForApi(dateRange.to);

      await startAnalysisProcess(selectedClinic.client_id, formattedFrom, formattedTo);
      setStatusMessage("Анализ запущен. Отслеживание прогресса...");
      
      // Начинаем отслеживание статуса
      startStatusPolling('analyze', selectedClinic.client_id, formattedFrom, formattedTo);
    } catch (error) {
      setProcessStatus('analyze', 'error');
      setActiveProcess(null);
      const errorMessage = typeof error === 'string' ? error : error.message || 'Неизвестная ошибка';
      setStatusMessage(`Ошибка анализа: ${errorMessage}`);
    }
  };

  const handleStartRecommendations = async () => {
    if (!selectedClinic || !dateRange.from || !dateRange.to || activeProcess) return;

    setActiveProcess('recommendations');
    setProcessStatus('recommendations', 'running');
    setStatusMessage("Запуск анализа рекомендаций...");

    try {
      const formattedFrom = formatDateForApi(dateRange.from);
      const formattedTo = formatDateForApi(dateRange.to);

      const result = await startRecommendationsProcess(selectedClinic.client_id, formattedFrom, formattedTo);
      
      // Анализ рекомендаций работает синхронно - сразу показываем завершение
      if (result && result.message && result.message.includes('завершен')) {
        setProcessStatus('recommendations', 'completed');
        setActiveProcess(null);
        setStatusMessage('Анализ рекомендаций успешно завершен!');
      } else {
        // Если результат не содержит признаков завершения, запускаем поллинг
        setStatusMessage("Анализ рекомендаций запущен. Отслеживание прогресса...");
        startStatusPolling('recommendations', selectedClinic.client_id, formattedFrom, formattedTo);
      }
    } catch (error) {
      setProcessStatus('recommendations', 'error');
      setActiveProcess(null);
      const errorMessage = typeof error === 'string' ? error : error.message || 'Неизвестная ошибка';
      setStatusMessage(`Ошибка анализа рекомендаций: ${errorMessage}`);
    }
  };

  // Очистка интервалов при размонтировании компонента
  useEffect(() => {
    return () => {
      Object.values(pollingIntervals).forEach(interval => {
        clearInterval(interval);
      });
    };
  }, [pollingIntervals]);


  // Функция для получения текста кнопки в зависимости от состояния
  const getButtonText = (processType) => {
    const process = processes[processType];
    const texts = {
      sync: {
        idle: 'Синхронизация с AmoCRM',
        running: 'Синхронизация...',
        completed: 'Синхронизация завершена ✓',
        error: 'Ошибка синхронизации ✗',
        disabled: 'Синхронизация (заблокирована)'
      },
      transcribe: {
        idle: 'Транскрибация',
        running: 'Транскрибация...',
        completed: 'Транскрибация завершена ✓',
        error: 'Ошибка транскрибации ✗',
        disabled: 'Транскрибация (заблокирована)'
      },
      analyze: {
        idle: 'Анализ звонков',
        running: 'Анализ...',
        completed: 'Анализ завершен ✓',
        error: 'Ошибка анализа ✗',
        disabled: 'Анализ (заблокирован)'
      },
      recommendations: {
        idle: 'Анализ рекомендаций',
        running: 'Анализ рекомендаций...',
        completed: 'Анализ рекомендаций завершен ✓',
        error: 'Ошибка анализа рекомендаций ✗',
        disabled: 'Анализ рекомендаций (заблокирован)'
      }
    };

    let status = process.status;
    if (activeProcess && activeProcess !== processType) {
      status = 'disabled';
    }

    return texts[processType]?.[status] || 'Неизвестное состояние';
  };

  // Функция для получения CSS классов кнопки
  const getButtonClasses = (processType) => {
    const process = processes[processType];
    let status = process.status;
    if (activeProcess && activeProcess !== processType) {
      status = 'disabled';
    }

    const baseClasses = "py-2 px-4 rounded-md font-medium transition-colors";
    
    const statusClasses = {
      idle: "bg-blue-600 text-white hover:bg-blue-700",
      running: "bg-yellow-500 text-white cursor-not-allowed",
      completed: "bg-green-600 text-white hover:bg-green-700",
      error: "bg-red-600 text-white hover:bg-red-700",
      disabled: "bg-gray-400 text-white cursor-not-allowed"
    };

    return `${baseClasses} ${statusClasses[status] || statusClasses.idle}`;
  };

  // Функция для проверки, должна ли кнопка быть отключена
  const isButtonDisabled = (processType) => {
    if (!selectedClinic || !dateRange.from || !dateRange.to) return true;
    if (activeProcess && activeProcess !== processType) return true;
    const status = processes[processType].status;
    return status === 'running';
  };

  const handleSelectClinic = async (clinic) => {
    // Сбрасываем состояния процессов при выборе новой клиники
    resetProcessStates();
    
    setSelectedClinic(clinic);
    setDatalensUrl(clinic.datalens_dashboard_url || "");
    setStatusMessage("");
    setCallStats(null);
    setExportStats(null); // Сбрасываем статистику предыдущей клиники
    setIsStatsLoading(true);
    try {
      // Проактивно обновляем токен при выборе клиники
      console.log(`[Clinic Selection] Выбрана клиника: ${clinic.name} (ID: ${clinic.client_id})`);
      console.log('[Clinic Selection] Обновление токена...');
      const tokenResult = await refreshClinicToken(clinic.client_id);
      console.log('[Clinic Selection] Токен успешно обновлен:', tokenResult);
      
      console.log('[Clinic Selection] Загрузка статистики звонков...');
      const stats = await getCallStatsForClinic(clinic.client_id);
      setCallStats(stats);
      console.log('[Clinic Selection] Статистика загружена:', stats);
    } catch (error) {
      const errorMessage = error.message || 'Неизвестная ошибка';
      console.error('[Clinic Selection] Ошибка:', error);
      setStatusMessage(
        `Ошибка при загрузке статистики звонков: ${errorMessage}`
      );
    } finally {
      setIsStatsLoading(false);
    }
  };



  const handleUpdateUrl = async () => {
    if (!selectedClinic) {
      setStatusMessage("Сначала выберите клинику.");
      return;
    }
    if (!datalensUrl) {
      setStatusMessage("Введите URL дашборда.");
      return;
    }
    setIsUrlLoading(true);
    setStatusMessage("Обновление ссылки на дашборд Datalens...");
    try {
      await updateDatalensUrl(selectedClinic.client_id, datalensUrl);
      setStatusMessage("Ссылка на дашборд успешно обновлена!");
    } catch (error) {
      setStatusMessage(`Ошибка при обновлении URL: ${error.message}`);
    } finally {
      setIsUrlLoading(false);
    }
  };

  return (
    <div className="py-6">
      <h1 className="text-3xl font-bold text-center mb-8">
        Управление клиниками
      </h1>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-7xl mx-auto">
        {/* Левая колонка: Баланс и Список клиник */}
        <div className="md:col-span-1 space-y-6">
          {/* Карточка баланса ElevenLabs */}
          {elevenLabsBalance && (
            <div className="bg-gray-800 text-white p-6 rounded-lg shadow-md">
              <h3 className="text-xl font-semibold mb-4">Баланс ElevenLabs</h3>
              <div className="space-y-3">
                <div className="flex justify-between items-baseline">
                  <span className="text-gray-400">Всего токенов:</span>
                  <span className="text-lg font-bold">{elevenLabsBalance?.total_tokens?.toLocaleString() || '...'}</span>
                </div>
                <div className="flex justify-between items-baseline">
                  <span className="text-gray-400">Осталось токенов:</span>
                  <span className="text-lg font-bold">{elevenLabsBalance?.remaining_tokens?.toLocaleString() || '...'}</span>
                </div>
                <div className="flex justify-between items-baseline">
                  <span className="text-gray-400">Осталось минут:</span>
                  <span className="text-lg font-bold">{elevenLabsBalance?.minutes_remaining?.toFixed(2) || '...'}</span>
                </div>
              </div>
            </div>
          )}

          {/* Список клиник */}
          <div className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-xl font-semibold mb-4">Список клиник</h2>
            <ul>
            {clinics.map((clinic) => (
              <li
                key={clinic.id}
                onClick={() => handleSelectClinic(clinic)}
                className={`p-3 rounded-md cursor-pointer transition-colors mb-2 ${
                  selectedClinic?.id === clinic.id
                    ? "bg-blue-500 text-white"
                    : "hover:bg-gray-100"
                }`}
              >
                {clinic.name}
              </li>
            ))}
          </ul>
          </div>
        </div>

        {/* Панель управления */}
        <div className="md:col-span-2 bg-white p-6 rounded-lg shadow-md">
          {selectedClinic ? (
            <div>
              <h2 className="text-2xl font-bold mb-4">{selectedClinic.name}</h2>

              <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <h3 className="font-semibold text-lg text-blue-800">
                  Статистика по звонкам
                </h3>
                {isStatsLoading ? (
                  <p className="text-gray-600">Загрузка статистики...</p>
                ) : callStats && callStats.count > 0 ? (
                  <p className="text-gray-700 mt-2">
                    В базе данных найдено <strong>{callStats.count}</strong>{" "}
                    записей о звонках за период с{" "}
                    <strong>{callStats.from}</strong> по{" "}
                    <strong>{callStats.to}</strong>.
                  </p>
                ) : (
                  <p className="text-gray-700 mt-2">
                    В базе данных нет записей о звонках. Вы можете запустить
                    обработку данных вручную, чтобы синхронизировать их.
                  </p>
                )}
              </div>

              {/* Статистика последнего экспорта */}
              {exportStats && (
                <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
                  <h3 className="font-semibold text-lg text-green-800">Результаты последней синхронизации</h3>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-2 mt-2 text-sm">
                    <p><strong>Всего найдено:</strong> {exportStats.total_found}</p>
                    <p><strong>Сохранено в БД:</strong> {exportStats.saved_to_db}</p>
                    <p><strong>Отфильтровано (короткие):</strong> {exportStats.filtered_short_calls}</p>
                    <p><strong>Отфильтровано (дубликаты):</strong> {exportStats.filtered_duplicates}</p>
                    <p><strong>Отфильтровано (нулевая длительность):</strong> {exportStats.filtered_zero_duration}</p>
                    <p><strong>Ошибки обработки:</strong> {exportStats.processing_errors}</p>
                  </div>
                </div>
              )}

              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Диапазон дат для обработки
                  </label>
                  <div className="flex items-center space-x-2 mt-1">
                    <input
                      type="date"
                      value={dateRange.from}
                      onChange={(e) =>
                        setDateRange({ ...dateRange, from: e.target.value })
                      }
                      className="w-full p-2 border border-gray-300 rounded-md"
                    />
                    <span>-</span>
                    <input
                      type="date"
                      value={dateRange.to}
                      onChange={(e) =>
                        setDateRange({ ...dateRange, to: e.target.value })
                      }
                      className="w-full p-2 border border-gray-300 rounded-md"
                    />
                  </div>

                  {/* Новая система процессов с отдельными кнопками */}
                  <div className="mt-4">
                    <h4 className="font-semibold text-gray-700 mb-4">Обработка данных по этапам:</h4>
                    
                    {/* Сетка кнопок 2x2 */}
                    <div className="grid grid-cols-2 gap-3 mb-4">
                      {/* Кнопка 1: Синхронизация с AmoCRM */}
                      <button
                        onClick={handleStartSync}
                        disabled={isButtonDisabled('sync')}
                        className={getButtonClasses('sync')}
                      >
                        {getButtonText('sync')}
                      </button>

                      {/* Кнопка 2: Транскрибация */}
                      <button
                        onClick={handleStartTranscription}
                        disabled={isButtonDisabled('transcribe')}
                        className={getButtonClasses('transcribe')}
                      >
                        {getButtonText('transcribe')}
                      </button>

                      {/* Кнопка 3: Анализ звонков */}
                      <button
                        onClick={handleStartAnalysis}
                        disabled={isButtonDisabled('analyze')}
                        className={getButtonClasses('analyze')}
                      >
                        {getButtonText('analyze')}
                      </button>

                      {/* Кнопка 4: Анализ рекомендаций */}
                      <button
                        onClick={handleStartRecommendations}
                        disabled={isButtonDisabled('recommendations')}
                        className={getButtonClasses('recommendations')}
                      >
                        {getButtonText('recommendations')}
                      </button>
                    </div>

                    {/* Информация о последовательности процессов */}
                    <div className="p-3 bg-blue-50 border border-blue-200 rounded-md">
                      <p className="text-sm text-blue-800">
                        <strong>Рекомендуемая последовательность:</strong> Синхронизация → Транскрибация → Анализ звонков → Анализ рекомендаций
                      </p>
                    </div>

                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    URL дашборда Datalens
                  </label>
                  <input
                    type="text"
                    value={datalensUrl}
                    onChange={(e) => setDatalensUrl(e.target.value)}
                    placeholder="https://datalens.yandex/xxxxxxxxxxxx"
                    className="w-full mt-1 p-2 border border-gray-300 rounded-md"
                  />
                  <button
                    onClick={handleUpdateUrl}
                    disabled={isUrlLoading}
                    className="w-full mt-2 bg-green-600 text-white py-2 px-4 rounded-md hover:bg-green-700 disabled:bg-gray-400 transition-colors"
                  >
                    {isUrlLoading ? "Обновление..." : "Обновить URL дашборда"}
                  </button>
                </div>
              </div>

              {statusMessage && (
                <div className="mt-4 p-4 bg-gray-100 rounded-md">
                  <h3 className="font-semibold">Статус выполнения:</h3>
                  <pre className="whitespace-pre-wrap text-sm">
                    {statusMessage}
                  </pre>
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
