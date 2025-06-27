import React, { useState, useEffect } from "react";
import {
  getLeadContact,
  getContactCalls,
  downloadCall,
  downloadAndTranscribeCall,
  downloadAndTranscribeCallById,
  getLeadsFromCalls,
  syncCallsByDate,
  analyzeCallById,
} from "../../api";

export const LeadCard = ({ lead, clientId }) => {
  const [contact, setContact] = useState(null);
  const [calls, setCalls] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showCalls, setShowCalls] = useState(false);
  const [leadDetails, setLeadDetails] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [transcribingCallId, setTranscribingCallId] = useState(null);
  const [transcribedCalls, setTranscribedCalls] = useState({});
  const [analyzingCallId, setAnalyzingCallId] = useState(null);
  const [analyzedCalls, setAnalyzedCalls] = useState({});

  // Функция для AI анализа звонка
  const handleAnalyzeCall = async (noteId) => {
    // Устанавливаем статус анализа
    setAnalyzingCallId(noteId);

    try {
      console.log("=== Начало AI анализа звонка ===");

      // Находим звонок в локальном состоянии по note_id
      const currentCall = calls.find((call) => call.id === noteId);

      if (!currentCall) {
        console.error(
          `Звонок с note_id ${noteId} не найден в локальном состоянии`
        );
        return;
      }

      console.log("AI анализ звонка:", currentCall);

      // Проверяем наличие MongoDB ID
      if (!currentCall._id) {
        console.error("MongoDB ID звонка не найден, невозможно анализировать");
        return;
      }

      // Выполняем запрос к API с MongoDB ID звонка
      const data = await analyzeCallById(currentCall._id);

      console.log("Ответ API анализа звонка:", data);

      if (data.success) {
        // Извлекаем overall_score из объекта metrics и добавляем в верхний уровень для совместимости
        const analysisResult = {
          ...data,
          overall_score: data.metrics?.overall_score || 0,
          tone: data.metrics?.tone || "neutral",
          customer_satisfaction:
            data.metrics?.customer_satisfaction || "medium",
          // Добавляем рекомендации в качестве key_phrases для совместимости
          key_phrases: data.recommendations || [],
          // Симулируем ранее используемые поля
          sentiment: data.metrics?.emotional_tone / 10 || 0,
          summary: `Оценка: ${
            data.metrics?.overall_score?.toFixed(2) || "Не указана"
          }. Тип звонка: ${
            data.metrics?.call_type_classification || "Не определен"
          }`,
        };

        // Сохраняем результаты анализа
        setAnalyzedCalls((prev) => ({
          ...prev,
          [noteId]: analysisResult,
        }));
        console.log("Сохранено в analyzedCalls:", analysisResult);
      } else {
        console.error("Ошибка при анализе звонка:", data.message);
      }
    } catch (err) {
      console.error("Ошибка при AI анализе звонка:", err);
    } finally {
      // Снимаем статус анализа
      setAnalyzingCallId(null);
    }
  };

  // Получение телефона без лишнего текста
  const cleanPhoneNumber = (phoneText) => {
    if (!phoneText) return "Не указан";

    // Удаляем часть "Разговор состоялся" и другие лишние тексты
    const phone = phoneText.split(",")[0];
    return phone;
  };

  // Получение детальной информации о сделке для отображения имени ответственного
  useEffect(() => {
    const fetchLeadDetails = async () => {
      setLoadingDetails(true);

      try {
        const response = await fetch(
          `https://api.mlab-electronics.ru/api/amocrm/leads/get`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              client_id: clientId,
              lead_id: lead.id,
            }),
          }
        );

        const data = await response.json();
        console.log("Lead details response:", data); // Отладочный вывод

        if (!data.success) {
          console.error("Не удалось получить детали сделки");
          return;
        }

        // Проверяем, есть ли ответственный в основном объекте
        if (data.data.responsible_user_id) {
          console.log("Responsible user ID:", data.data.responsible_user_id);
        }

        // Проверяем кастомные поля
        if (data.data.custom_fields_values) {
          console.log("Custom fields:", data.data.custom_fields_values);
        }

        setLeadDetails(data.data);
      } catch (err) {
        console.error("Error loading lead details:", err);
      } finally {
        setLoadingDetails(false);
      }
    };

    if (lead.id && clientId) {
      fetchLeadDetails();
    }
  }, [lead.id, clientId]);

  // Извлечение имени ответственного из данных сделки
  const getResponsibleName = () => {
    if (!leadDetails) {
      return "Загрузка...";
    }

    // 1. Проверяем ответственного в основном объекте
    if (leadDetails.responsible_user_name) {
      return leadDetails.responsible_user_name;
    }

    // 2. Проверяем ответственного по ID (может потребоваться дополнительный запрос)
    if (leadDetails.responsible_user_id) {
      // Здесь можно добавить загрузку данных пользователя по ID
      return `ID: ${leadDetails.responsible_user_id}`;
    }

    // 3. Проверяем кастомные поля, если они есть
    if (leadDetails.custom_fields_values) {
      // Ищем поле "Администратор" или похожее
      const possibleFieldNames = [
        "Администратор",
        "Ответственный",
        "Менеджер",
        "RESPONSIBLE_USER",
        "RESPONSIBLE",
        "MANAGER",
      ];

      const adminField = leadDetails.custom_fields_values.find(
        (field) =>
          possibleFieldNames.includes(field.field_name || "") ||
          possibleFieldNames.includes(field.code || "")
      );

      if (adminField?.values?.[0]?.value) {
        return adminField.values[0].value;
      }

      // Пробуем найти любое поле с именем пользователя
      const userField = leadDetails.custom_fields_values.find(
        (field) =>
          field.values?.[0]?.value &&
          typeof field.values[0].value === "string" &&
          (field.values[0].value.includes("@") ||
            field.values[0].value.includes(" "))
      );

      if (userField?.values?.[0]?.value) {
        return userField.values[0].value;
      }
    }

    // 4. Если ничего не нашли
    console.log(
      "Не удалось определить ответственного. Данные сделки:",
      leadDetails
    );
    return "Не указан";
  };

  // Загрузка звонков при нажатии на кнопку
  const loadCalls = async () => {
    if (showCalls) {
      setShowCalls(false);
      return;
    }

    setLoading(true);
    setError(null);
    setShowCalls(true);

    try {
      console.log("Получение звонков из базы данных для сделки ID:", lead.id);

      // Получаем звонки из базы данных
      const callsData = await getLeadsFromCalls(null, null, clientId, 200, 0);

      if (!callsData || !callsData.success) {
        throw new Error(
          callsData?.message || "Не удалось получить звонки из базы данных"
        );
      }

      // Фильтруем звонки, относящиеся к текущей сделке
      const leadCalls = callsData.data.calls.filter(
        (call) =>
          call.lead_id === Number(lead.id) ||
          String(call.lead_id) === String(lead.id)
      );

      console.log(
        `Найдено ${leadCalls.length} звонков для сделки ID: ${lead.id}`
      );

      if (leadCalls.length > 0) {
        // Находим контакт по первому звонку
        const contactInfo = {
          id: leadCalls[0].contact_id,
          name:
            leadCalls[0].contact_name ||
            leadCalls[0].client_name ||
            "Не указан",
        };
        setContact(contactInfo);

        // Преобразуем формат звонков для отображения
        const formattedCalls = leadCalls.map((call) => ({
          id: call.note_id,
          created_at: call.created_at,
          created_date: call.created_date,
          direction: call.call_direction,
          phone: call.phone || "Не указан",
          _id: call._id, // Добавляем MongoDB ID для использования в API
          duration: call.duration || 0, // Добавляем длительность звонка в секундах
          duration_formatted: call.duration_formatted || "00:00", // Форматированная длительность
        }));

        setCalls(formattedCalls);
      } else {
        setCalls([]);
        setContact({
          id: 0,
          name: "Не найдено звонков для этой сделки",
        });
      }
    } catch (err) {
      console.error("Error loading calls:", err);
      setError(err.message || "Не удалось загрузить звонки");
    } finally {
      setLoading(false);
    }
  };

  // Функция для скачивания звонка
  const handleDownloadCall = (noteId) => {
    // Находим звонок в локальном состоянии
    const currentCall = calls.find((call) => call.id === noteId);

    if (!currentCall) {
      console.error(
        `Звонок с note_id ${noteId} не найден в локальном состоянии`
      );
      return;
    }

    // Используем MongoDB ID для скачивания через новый API
    if (currentCall._id) {
      const downloadUrl = `https://api.mlab-electronics.ru/api/calls/download/${currentCall._id}`;
      console.log("Скачивание звонка:", downloadUrl);
      window.open(downloadUrl, "_blank");
    } else {
      console.error("MongoDB ID звонка не найден, невозможно скачать");
    }
  };

  // Функция для скачивания транскрипции
  const handleDownloadTranscription = (filename) => {
    // Получаем имя файла из разных возможных источников
    let actualFilename = filename;

    // Поддержка разных форматов ответа API
    if (!actualFilename) {
      console.error("Имя файла транскрипции не найдено");
      return;
    }

    // Логирование для дебага
    console.log("Скачивание транскрипции. Имя файла:", actualFilename);

    try {
      // Формируем URL для скачивания файла транскрипции
      const downloadUrl = `https://api.mlab-electronics.ru/api/transcriptions/${actualFilename}/download`;
      console.log("URL для скачивания транскрипции:", downloadUrl);

      // Открываем URL в новой вкладке для скачивания
      window.open(downloadUrl, "_blank");

      console.log("Запрос на скачивание отправлен");
    } catch (error) {
      console.error("Ошибка при скачивании транскрипции:", error);
    }
  };

  // Функция для транскрибации звонка
  const handleTranscribeCall = async (noteId) => {
    // Устанавливаем статус транскрибации
    setTranscribingCallId(noteId);

    try {
      console.log("=== Начало транскрибации звонка ===");

      // Находим звонок в нашем локальном состоянии по note_id
      const currentCall = calls.find((call) => call.id === noteId);

      if (!currentCall) {
        console.error(
          `Звонок с note_id ${noteId} не найден в локальном состоянии`
        );
        return;
      }

      console.log("Транскрибация звонка:", currentCall);

      // Проверяем наличие MongoDB ID
      if (!currentCall._id) {
        console.error(
          "MongoDB ID звонка не найден, невозможно транскрибировать"
        );
        return;
      }

      // Выполняем запрос к API с MongoDB ID звонка
      const response = await fetch(
        `https://api.mlab-electronics.ru/api/calls/download-and-transcribe/${currentCall._id}?num_speakers=2`,
        {
          method: "POST",
          headers: {
            accept: "application/json",
          },
        }
      );

      const data = await response.json();
      console.log("Ответ API транскрибации:", data);

      if (data.success) {
        // Нормализуем имя файла транскрипции
        const responseData = data.data || {};
        if (
          responseData.transcription_file &&
          !responseData.transcription_filename
        ) {
          responseData.transcription_filename = responseData.transcription_file;
        }

        // Сохраняем данные о транскрибации
        setTranscribedCalls((prev) => ({
          ...prev,
          [noteId]: responseData,
        }));
        console.log("Сохранено в transcribedCalls:", responseData);
      } else {
        console.error("Ошибка при транскрибации:", data.message);
      }
    } catch (err) {
      console.error("Ошибка при транскрибации звонка:", err);
    } finally {
      // Снимаем статус транскрибации
      setTranscribingCallId(null);
    }
  };

  // Функция для AI анализа звонка

  // Форматируем дату звонка
  const formatCallDate = (timestamp) => {
    if (!timestamp) return "Неизвестно";

    const date = new Date(timestamp * 1000);
    return new Intl.DateTimeFormat("ru-RU", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  };

  return (
    <div className="bg-gray-800 rounded-lg overflow-hidden shadow-lg hover:shadow-xl transition-shadow duration-300 border border-gray-700 card-hover">
      <div className="p-5">
        <h3
          className="text-xl font-semibold text-white mb-2 truncate"
          title={lead.name}
        >
          {lead.name}
          <span className="gradient-text text-sm ml-2">#{lead.id}</span>
        </h3>

        <div className="text-gray-300 space-y-3">
          <p className="flex items-center">
            <span className="text-gray-400 min-w-[120px]">Создана:</span>
            <span className="text-white">{lead.created_date}</span>
          </p>
          <p className="flex items-center">
            <span className="text-gray-400 min-w-[120px]">Ответственный:</span>
            <span className="text-white">
              {loadingDetails ? "Загрузка..." : getResponsibleName()}
            </span>
          </p>
        </div>

        <div className="mt-6 pt-4 border-t border-gray-700">
          <div className="flex justify-end mb-3">
            <button
              onClick={loadCalls}
              className="gradient-button text-xs py-1.5 px-4"
            >
              {showCalls ? "Скрыть звонки" : "Показать звонки"}
            </button>
          </div>

          {/* Секция со звонками */}
          {showCalls && (
            <div className="mt-4">
              <h4 className="text-sm font-medium text-purple-400 mb-3">
                История звонков:
              </h4>

              {loading && (
                <div className="text-center py-4">
                  <div className="inline-block animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-purple-500"></div>
                  <span className="ml-2 text-sm text-gray-300">
                    Загрузка звонков...
                  </span>
                </div>
              )}

              {error && <p className="text-red-500 text-sm">{error}</p>}

              {!loading && !error && contact && (
                <div className="mb-4 bg-gray-700/50 p-3 rounded-lg border border-gray-600">
                  <p className="flex items-center">
                    <span className="text-gray-400 mr-2">Контакт:</span>
                    <span className="text-white font-medium">
                      {contact.name}
                    </span>
                  </p>
                </div>
              )}

              {!loading && !error && calls && calls.length === 0 && (
                <div className="text-center p-4 bg-gray-700/30 rounded-lg border border-dashed border-gray-600">
                  <p className="text-gray-400">Нет доступных звонков</p>
                </div>
              )}

              {!loading && !error && calls && calls.length > 0 && (
                <ul className="space-y-3">
                  {calls.map((call) => {
                    // Проверяем, был ли звонок транскрибирован
                    const isTranscribed = transcribedCalls[call.id];
                    const isTranscribing = transcribingCallId === call.id;
                    const isAnalyzed = analyzedCalls[call.id];
                    const isAnalyzing = analyzingCallId === call.id;

                    return (
                      <li
                        key={call.id}
                        className="bg-gray-700/50 p-4 rounded-lg border border-gray-600 hover:border-gray-500 transition-colors overflow-hidden"
                      >
                        <div className="flex justify-between items-center flex-wrap gap-2">
                          <div className="min-w-[200px] max-w-[70%]">
                            <div className="mb-2">
                              <span className="text-white">
                                <span className="text-gray-400 mr-2">
                                  Телефон:
                                </span>
                                {cleanPhoneNumber(call.phone)}
                              </span>
                            </div>
                            <div className="text-gray-400 text-xs space-y-1.5">
                              <div>{formatCallDate(call.created_at)}</div>
                              <div className="flex flex-wrap gap-2 items-center">
                                <span className="px-2 py-0.5 rounded-full bg-gray-800 text-xs font-medium">
                                  {call.direction === "Входящий" ? (
                                    <span className="text-green-400">
                                      Входящий
                                    </span>
                                  ) : (
                                    <span className="text-pink-400">
                                      Исходящий
                                    </span>
                                  )}
                                </span>
                                {call.administrator &&
                                  call.administrator !== "Неизвестный" && (
                                    <span className="px-2 py-0.5 rounded-full bg-blue-900/50 text-blue-300 text-xs font-medium">
                                      {call.administrator}
                                    </span>
                                  )}
                              </div>
                            </div>
                          </div>

                          {/* Если не транскрибировано и не в процессе транскрибации, показываем кнопку "Транскрибировать" */}
                          {!isTranscribed && !isTranscribing && (
                            <button
                              onClick={() => handleTranscribeCall(call.id)}
                              className="gradient-button px-2 py-1 text-white text-xs whitespace-nowrap shrink-0"
                              title="Транскрибировать звонок"
                            >
                              Транскрибировать
                            </button>
                          )}

                          {/* Если в процессе транскрибации, показываем индикатор загрузки */}
                          {isTranscribing && (
                            <div className="flex items-center bg-gray-800 px-3 py-1.5 rounded-md">
                              <div className="inline-block animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-purple-500 mr-2"></div>
                              <span className="text-gray-300 text-xs">
                                Транскрибация...
                              </span>
                            </div>
                          )}

                          {/* Если транскрибировано, показываем кнопки для скачивания */}
                          {isTranscribed && (
                            <div className="flex space-x-2">
                              {/* Кнопка скачивания транскрипции */}
                              <button
                                onClick={() =>
                                  handleDownloadTranscription(
                                    isTranscribed.transcription_filename
                                  )
                                }
                                className="p-1.5 bg-gradient-to-r from-purple-500 to-pink-500 rounded-md text-white hover:opacity-90 transition-opacity"
                                title={`Скачать транскрипцию: ${
                                  isTranscribed.transcription_filename ||
                                  "файл не указан"
                                }`}
                              >
                                <svg
                                  xmlns="http://www.w3.org/2000/svg"
                                  className="h-4 w-4"
                                  fill="none"
                                  viewBox="0 0 24 24"
                                  stroke="currentColor"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                                  />
                                </svg>
                              </button>

                              {/* Кнопка скачивания аудио */}
                              <button
                                onClick={() => handleDownloadCall(call.id)}
                                className="p-1.5 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-md text-white hover:opacity-90 transition-opacity"
                                title="Скачать запись звонка"
                              >
                                <svg
                                  xmlns="http://www.w3.org/2000/svg"
                                  className="h-4 w-4"
                                  fill="none"
                                  viewBox="0 0 24 24"
                                  stroke="currentColor"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                                  />
                                </svg>
                              </button>

                              {/* Кнопка AI анализа звонка - появляется только после транскрибации и если анализ не выполнен */}
                              {!isAnalyzed && !isAnalyzing && (
                                <button
                                  onClick={() => handleAnalyzeCall(call.id)}
                                  className="p-1.5 bg-gradient-to-r from-green-500 to-teal-500 rounded-md text-white hover:opacity-90 transition-opacity"
                                  title="AI анализ звонка"
                                >
                                  <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    className="h-4 w-4"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                  >
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      strokeWidth={2}
                                      d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z"
                                    />
                                  </svg>
                                </button>
                              )}

                              {/* Индикатор процесса анализа */}
                              {isAnalyzing && (
                                <div className="p-1.5 bg-gradient-to-r from-green-500 to-teal-500 rounded-md text-white animate-pulse">
                                  <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    className="h-4 w-4 animate-spin"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                  >
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      strokeWidth={2}
                                      d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                                    />
                                  </svg>
                                </div>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Если транскрибация успешна и есть текст, показываем предпросмотр */}
                        {isTranscribed &&
                          (isTranscribed.transcription_preview ||
                            isTranscribed.transcription_text) && (
                            <div className="mt-2 p-2 bg-gray-800 rounded text-gray-300 border border-gray-600">
                              <p className="text-xs font-medium mb-1 text-gray-400">
                                Предпросмотр транскрипции:
                              </p>
                              <p className="text-xs">
                                {isTranscribed.transcription_preview ||
                                  isTranscribed.transcription_text ||
                                  "Предпросмотр недоступен"}
                              </p>
                            </div>
                          )}

                        {/* Отображение результатов AI анализа */}
                        {isAnalyzed && (
                          <div className="mt-2 p-2 bg-gray-800 rounded text-gray-300 border border-green-900">
                            <p className="text-xs font-medium mb-1 text-green-400">
                              Результаты AI анализа:
                            </p>
                            {isAnalyzed.overall_score !== undefined && (
                              <div className="mb-2">
                                <p className="text-xs font-medium text-gray-400">
                                  Общая оценка:
                                </p>
                                <div className="relative mt-1 mb-4">
                                  <div className="flex justify-between text-xs text-gray-500 mb-1">
                                    <span>0</span>
                                    <span>10</span>
                                  </div>
                                  <div className="w-full bg-gray-700 rounded-full h-4 relative">
                                    <div
                                      className="bg-gradient-to-r from-red-500 to-green-500 h-4 rounded-full flex items-center justify-center"
                                      style={{
                                        width: `${Math.min(
                                          100,
                                          Math.max(
                                            0,
                                            isAnalyzed.overall_score * 10
                                          )
                                        )}%`,
                                      }}
                                    >
                                      {isAnalyzed.overall_score > 1 && (
                                        <span className="text-xs font-medium text-white relative z-10">
                                          {isAnalyzed.overall_score.toFixed(1)}
                                        </span>
                                      )}
                                    </div>
                                    {isAnalyzed.overall_score <= 1 && (
                                      <span className="text-xs font-medium text-white absolute left-2 top-1/2 transform -translate-y-1/2 z-10">
                                        {isAnalyzed.overall_score.toFixed(1)}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default LeadCard;
