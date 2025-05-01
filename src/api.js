// api.js - файл для работы с API AmoCRM

// Базовый URL API (измените на ваш адрес сервера)
const API_BASE_URL = "https://api.mlab-electronics.ru/api";

/**
 * Получение сделок по дате
 * @param {string} clientId - ID клиента AmoCRM
 * @param {string} date - Дата в формате ДД.ММ.ГГГГ
 * @returns {Promise} - Ответ от API
 */
export const getLeadsByDate = async (clientId, date) => {
  try {
    const response = await fetch(`${API_BASE_URL}/amocrm/leads/by-date`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        client_id: clientId,
        date: date,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Произошла ошибка при обращении к API");
    }

    return data;
  } catch (error) {
    console.error("Error fetching leads:", error);
    throw error;
  }
};

/**
 * Получение сделок по диапазону дат
 * @param {string} clientId - ID клиента AmoCRM
 * @param {string} dateFrom - Начальная дата в формате ДД.ММ.ГГГГ
 * @param {string} dateTo - Конечная дата в формате ДД.ММ.ГГГГ
 * @param {boolean} includeContacts - Включать ли контакты
 * @returns {Promise} - Ответ от API
 */
export const getLeadsByDateRange = async (
  clientId,
  dateFrom,
  dateTo,
  includeContacts = false
) => {
  try {
    const response = await fetch(`${API_BASE_URL}/amocrm/leads/by-date-range`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        client_id: clientId,
        date_from: dateFrom,
        date_to: dateTo,
        include_contacts: includeContacts,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Произошла ошибка при обращении к API");
    }

    return data;
  } catch (error) {
    console.error("Error fetching leads by date range:", error);
    throw error;
  }
};

/**
 * Получение контакта из сделки
 * @param {string} clientId - ID клиента AmoCRM
 * @param {number} leadId - ID сделки
 * @returns {Promise} - Ответ от API
 */
export const getLeadContact = async (clientId, leadId) => {
  try {
    const response = await fetch(`${API_BASE_URL}/amocrm/lead/contact`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        client_id: clientId,
        lead_id: leadId,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.message || "Произошла ошибка при получении контакта"
      );
    }

    return data;
  } catch (error) {
    console.error("Error fetching lead contact:", error);
    throw error;
  }
};

/**
 * Получение звонков контакта
 * @param {string} clientId - ID клиента AmoCRM
 * @param {number} contactId - ID контакта
 * @returns {Promise} - Ответ от API
 */
export const getContactCalls = async (clientId, contactId) => {
  try {
    const response = await fetch(`${API_BASE_URL}/amocrm/contact/calls`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        client_id: clientId,
        contact_id: contactId,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Произошла ошибка при получении звонков");
    }

    return data;
  } catch (error) {
    console.error("Error fetching contact calls:", error);
    throw error;
  }
};

/**
 * Скачивание и транскрибация звонка
 * @param {string} clientId - ID клиента AmoCRM
 * @param {number} noteId - ID записи звонка
 * @param {number} contactId - ID контакта
 * @param {number} leadId - ID сделки
 * @param {boolean} isFirstContact - Первый контакт или нет
 * @returns {Promise} - Ответ от API
 */
export const downloadAndTranscribeCall = async (
  clientId,
  noteId,
  contactId,
  leadId,
  isFirstContact = false
) => {
  try {
    const response = await fetch(
      `${API_BASE_URL}/amocrm/contact/call/${noteId}/download-and-transcribe?client_id=${clientId}&num_speakers=2&lead_id=${leadId}&contact_id=${contactId}&is_first_contact=${isFirstContact}`,
      {
        method: "POST",
        headers: {
          accept: "application/json",
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.message || "Произошла ошибка при транскрибации звонка"
      );
    }

    return data;
  } catch (error) {
    console.error("Error transcribing call:", error);
    throw error;
  }
};

/**
 * Скачивание звонка
 * @param {string} clientId - ID клиента AmoCRM
 * @param {number} noteId - ID записи звонка
 * @param {number} contactId - ID контакта
 * @returns {string} - URL для скачивания
 */
export const downloadCall = (clientId, noteId, contactId) => {
  return `${API_BASE_URL}/amocrm/contact/call/${noteId}/download?client_id=${clientId}&contact_id=${contactId}`;
};

/**
 * Скачивание файла транскрипции
 * @param {string} filename - Имя файла транскрипции
 * @returns {string} - URL для скачивания
 */
export const downloadTranscription = (filename) => {
  return `${API_BASE_URL}/transcriptions/${filename}/download`;
};

/**
 * Обновление токена клиники
 * @param {string} clinicId - ID клиники
 * @param {string} clientSecret - Секретный ключ клиента
 * @param {string} redirectUrl - URL редиректа
 * @returns {Promise} - Ответ от API
 */
export const refreshClinicToken = async (
  clinicId,
  clientSecret,
  redirectUrl
) => {
  try {
    // Создаем объект для тела запроса
    const requestBody = {};

    // Добавляем параметры только если они предоставлены
    if (clientSecret) {
      requestBody.client_secret = clientSecret;
    }

    if (redirectUrl) {
      requestBody.redirect_url = redirectUrl;
    }

    const response = await fetch(
      `${API_BASE_URL}/admin/clinics/${clinicId}/refresh-token`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Произошла ошибка при обновлении токена");
    }

    return data;
  } catch (error) {
    console.error("Error refreshing token:", error);
    throw error;
  }
};

/**
 * Регистрация новой клиники
 * @param {object} clinicData - Данные клиники для регистрации
 * @returns {Promise} - Ответ от API
 */
export const registerClinic = async (clinicData) => {
  try {
    const response = await fetch(`${API_BASE_URL}/admin/clinics`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(clinicData),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.message || "Произошла ошибка при регистрации клиники"
      );
    }

    return data;
  } catch (error) {
    console.error("Error registering clinic:", error);
    throw error;
  }
};

/**
 * Форматирование цены для отображения
 * @param {number} price - Цена
 * @returns {string} - Отформатированная цена
 */
export const formatPrice = (price) => {
  return new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency: "RUB",
    maximumFractionDigits: 0,
  }).format(price);
};

/**
 * Генерация отчёта
 * @param {string} clientId - ID клиента AmoCRM
 * @param {object} reportData - Данные для генерации отчёта
 * @returns {Promise} - Ответ от API
 */
export const generateReport = async (clientId, reportData) => {
  try {
    const requestData = {
      ...reportData,
      client_id: clientId,
    };

    const response = await fetch(`${API_BASE_URL}/call/reports/generate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestData),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Произошла ошибка при генерации отчёта");
    }

    return data;
  } catch (error) {
    console.error("Error generating report:", error);
    throw error;
  }
};

/**
 * Получение списка доступных отчётов
 * @param {string} clientId - ID клиента AmoCRM
 * @param {object} params - Параметры запроса (clinic_id, start_date, end_date, report_type, limit, skip)
 * @returns {Promise} - Ответ от API
 */
export const getReports = async (clientId, params = {}) => {
  try {
    // Формируем URL с параметрами запроса
    const queryParams = new URLSearchParams();

    if (clientId) queryParams.append("client_id", clientId);
    if (params.clinic_id) queryParams.append("clinic_id", params.clinic_id);
    if (params.start_date) queryParams.append("start_date", params.start_date);
    if (params.end_date) queryParams.append("end_date", params.end_date);
    if (params.report_type)
      queryParams.append("report_type", params.report_type);
    if (params.limit) queryParams.append("limit", params.limit);
    if (params.skip) queryParams.append("skip", params.skip);

    const response = await fetch(
      `${API_BASE_URL}/call/reports?${queryParams.toString()}`,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Произошла ошибка при получении отчётов");
    }

    return data;
  } catch (error) {
    console.error("Error fetching reports:", error);
    throw error;
  }
};

/**
 * Получение детальной информации об отчёте по его ID
 * @param {string} reportId - ID отчёта
 * @returns {Promise} - Ответ от API
 */
export const getReportById = async (reportId) => {
  try {
    const response = await fetch(`${API_BASE_URL}/call/reports/${reportId}`, {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Произошла ошибка при получении отчёта");
    }

    return data;
  } catch (error) {
    console.error(`Error fetching report with ID ${reportId}:`, error);
    throw error;
  }
};

/**
 * Формирование URL для скачивания отчёта
 * @param {string} filename - Имя файла отчёта
 * @returns {string} - URL для скачивания
 */
export const getReportDownloadUrl = (filename) => {
  return `${API_BASE_URL}/call/reports/${filename}/download`;
};

/**
 * Проверка формата даты (ДД.ММ.ГГГГ)
 * @param {string} date - Дата для проверки
 * @returns {boolean} - Валидность даты
 */
export const isValidDateFormat = (date) => {
  // Регулярное выражение для проверки формата даты ДД.ММ.ГГГГ
  const dateRegex = /^(0[1-9]|[12][0-9]|3[01])\.(0[1-9]|1[0-2])\.\d{4}$/;
  return dateRegex.test(date);
};

/**
 * Синхронизация звонков по дате
 * @param {string} date - Дата в формате ДД.ММ.ГГГГ
 * @param {string} clientId - ID клиента AmoCRM
 * @returns {Promise} - Ответ от API
 */
export const syncCallsByDate = async (date, clientId) => {
  try {
    // Формируем URL с параметрами запроса
    const queryParams = new URLSearchParams();
    if (date) queryParams.append("date", date);
    if (clientId) queryParams.append("client_id", clientId);

    const response = await fetch(
      `${API_BASE_URL}/calls/sync-by-date?${queryParams.toString()}`,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.message || "Произошла ошибка при синхронизации звонков"
      );
    }

    return data;
  } catch (error) {
    console.error("Error syncing calls by date:", error);
    throw error;
  }
};

/**
 * Получение списка звонков из базы за период
 * @param {string} startDate - Начальная дата в формате ГГГГ-ММ-ДД
 * @param {string} endDate - Конечная дата в формате ГГГГ-ММ-ДД
 * @param {number} limit - Максимальное количество звонков
 * @param {number} skip - Количество записей для пропуска (для пагинации)
 * @returns {Promise} - Ответ от API
 */
export const getCallsList = async (
  startDate,
  endDate,
  limit = 50,
  skip = 0
) => {
  try {
    // Формируем URL с параметрами запроса
    const queryParams = new URLSearchParams();
    if (startDate) queryParams.append("start_date", startDate);
    if (endDate) queryParams.append("end_date", endDate);
    if (limit) queryParams.append("limit", limit);
    if (skip !== undefined) queryParams.append("skip", skip);

    const response = await fetch(
      `${API_BASE_URL}/calls/list?${queryParams.toString()}`,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.message || "Произошла ошибка при получении списка звонков"
      );
    }

    return data;
  } catch (error) {
    console.error("Error fetching calls list:", error);
    throw error;
  }
};

/**
 * Загрузка и транскрибация звонка по ID
 * @param {string} callId - ID звонка
 * @param {number} numSpeakers - Количество говорящих для распознавания
 * @returns {Promise} - Ответ от API
 */
export const downloadAndTranscribeCallById = async (
  callId,
  numSpeakers = 2
) => {
  try {
    const response = await fetch(
      `${API_BASE_URL}/calls/download-and-transcribe/${callId}?num_speakers=${numSpeakers}`,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.message || "Произошла ошибка при загрузке и транскрибации звонка"
      );
    }

    return data;
  } catch (error) {
    console.error("Error downloading and transcribing call:", error);
    throw error;
  }
};

/**
 * Скачивание транскрибации по имени файла
 * @param {string} filename - Имя файла транскрибации
 * @returns {string} - URL для скачивания файла
 */
export const downloadTranscriptionByFilename = (filename) => {
  return `${API_BASE_URL}/transcriptions/${filename}/download`;
};

/**
 * Анализ звонка по ID
 * @param {string} callId - ID звонка
 * @returns {Promise} - Ответ от API
 */
export const analyzeCallById = async (callId) => {
  try {
    const response = await fetch(
      `${API_BASE_URL}/call/analyze-call-new/${callId}`,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Произошла ошибка при анализе звонка");
    }

    return data;
  } catch (error) {
    console.error("Error analyzing call:", error);
    throw error;
  }
};

/**
 * Генерация отчёта по звонкам (новый метод)
 * @param {object} reportData - Данные для генерации отчёта (start_date, end_date, clinic_id)
 * @returns {Promise} - Ответ от API
 */
export const generateCallReportNew = async (reportData) => {
  try {
    const response = await fetch(
      `${API_BASE_URL}/reports/generate_call_report`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          start_date: reportData.start_date,
          end_date: reportData.end_date,
          clinic_id: reportData.clinic_id,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Произошла ошибка при генерации отчёта");
    }

    console.log("Ответ от API:", data);
    return data;
  } catch (error) {
    console.error("Error generating call report:", error);
    throw error;
  }
};

/**
 * Скачивание отчёта по имени файла
 * @param {string} filename - Имя файла отчёта
 * @returns {string} - URL для скачивания файла
 */
export const downloadCallReportByFilename = (filename) => {
  return `${API_BASE_URL}/call/reports/${filename}/download`;
};

/**
 * Скачивание аудиофайла звонка
 * @param {string} callId - ID звонка
 * @returns {string} - URL для скачивания аудиофайла
 */
export const downloadCallAudio = (callId) => {
  return `${API_BASE_URL}/calls/download/${callId}`;
};
