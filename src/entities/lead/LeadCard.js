import React, { useState, useEffect } from "react";
import { getLeadContact, getContactCalls, downloadCall } from "../../api";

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

        if (!data.success) {
          console.error("Не удалось получить детали сделки");
          return;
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
    if (!leadDetails || !leadDetails.custom_fields_values) {
      return "Загрузка...";
    }

    // Ищем поле "Администратор" или похожее
    const adminField = leadDetails.custom_fields_values.find(
      (field) =>
        field.field_name === "Администратор" ||
        field.field_code === "RESPONSIBLE_USER"
    );

    if (adminField && adminField.values && adminField.values.length > 0) {
      return adminField.values[0].value || "Не назначен";
    }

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
      // Шаг 1: Получаем contact_id из сделки
      const contactData = await getLeadContact(clientId, lead.id);

      if (!contactData.success) {
        throw new Error(contactData.message || "Не удалось получить контакт");
      }

      const contactInfo = contactData.data;
      setContact(contactInfo);

      // Проверяем, есть ли ID контакта
      if (!contactInfo || !contactInfo.id) {
        throw new Error("Не найден контакт для этой сделки");
      }

      // Шаг 2: Получаем звонки контакта
      const callsData = await getContactCalls(clientId, contactInfo.id);

      if (!callsData.success) {
        throw new Error(callsData.message || "Не удалось загрузить звонки");
      }

      setCalls(callsData.data.calls || []);
    } catch (err) {
      console.error("Error loading calls:", err);
      // Проверяем, содержит ли сообщение об ошибке статус 404
      if (err.message && err.message.includes("404")) {
        setError("404 Не удалось загрузить данные :(");
      } else {
        setError("Не удалось загрузить звонки");
      }
    } finally {
      setLoading(false);
    }
  };

  // Функция для скачивания звонка
  const handleDownloadCall = (noteId) => {
    if (!contact || !contact.id) {
      console.error("ID контакта не найден");
      return;
    }

    // Формируем URL для скачивания с добавлением contact_id
    const downloadUrl = downloadCall(clientId, noteId, contact.id);

    // Открываем URL в новом окне/вкладке
    window.open(downloadUrl, "_blank");
  };

  // Функция для скачивания транскрипции
  const handleDownloadTranscription = (filename) => {
    if (!filename) {
      console.error("Имя файла транскрипции не найдено");
      alert("Ошибка: имя файла транскрипции не найдено");
      return;
    }

    // Логирование для дебага
    console.log("Скачивание транскрипции. Имя файла:", filename);

    try {
      // Формируем URL для скачивания файла транскрипции
      const downloadUrl = `https://api.mlab-electronics.ru/api/transcriptions/${filename}/download`;
      console.log("URL для скачивания транскрипции:", downloadUrl);

      // Создаем элемент <a> для скачивания, чтобы обойти возможную блокировку всплывающих окон
      const link = document.createElement("a");
      link.href = downloadUrl;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      console.log("Запрос на скачивание отправлен");
    } catch (error) {
      console.error("Ошибка при скачивании транскрипции:", error);
      alert("Ошибка при скачивании: " + error.message);
    }
  };

  // Функция для транскрибации звонка
  const handleTranscribeCall = async (noteId) => {
    if (!contact || !contact.id) {
      console.error("ID контакта не найден");
      return;
    }

    // Устанавливаем статус транскрибации
    setTranscribingCallId(noteId);

    try {
      // Формируем URL для запроса транскрибации
      const transcribeUrl = `https://api.mlab-electronics.ru/api/amocrm/contact/call/${noteId}/download-and-transcribe?client_id=${clientId}&num_speakers=2&lead_id=${lead.id}&contact_id=${contact.id}&is_first_contact=false`;

      console.log("URL для транскрибации:", transcribeUrl);

      // Вызываем API для транскрибации
      const response = await fetch(transcribeUrl, {
        method: "POST",
        headers: {
          accept: "application/json",
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP ошибка: ${response.status}`);
      }

      const data = await response.json();
      console.log("Ответ API транскрибации:", data);

      // Сохраняем информацию о транскрибации
      if (data.success) {
        const transcriptionData = data.data || {};

        // Проверяем наличие имени файла в ответе - используем transcription_file вместо transcription_filename
        if (!transcriptionData.transcription_file) {
          console.warn(
            "В ответе API отсутствует имя файла транскрипции:",
            transcriptionData
          );
        }

        // Добавляем transcription_filename для совместимости с нашим кодом
        const enhancedData = {
          ...transcriptionData,
          transcription_filename: transcriptionData.transcription_file,
        };

        setTranscribedCalls((prev) => ({
          ...prev,
          [noteId]: enhancedData,
        }));

        // Логируем данные для отладки
        console.log("Сохранено в transcribedCalls:", enhancedData);
        console.log("Filename:", enhancedData.transcription_filename);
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
                              <div>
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
