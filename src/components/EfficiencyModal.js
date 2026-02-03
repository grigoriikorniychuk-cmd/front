import React, { useState, useEffect } from 'react';

// Список всех 19 критериев из ТЗ
const ALL_CRITERIA = [
    { key: 'Приветствие', label: 'Приветствие' },
    { key: 'Имя пациента', label: 'Имя пациента' },
    { key: 'Выявление потребностей', label: 'Выявление потребностей' },
    { key: 'Презентация услуги', label: 'Презентация услуги' },
    { key: 'Презентация клиники', label: 'Презентация клиники' },
    { key: 'Презентация врача', label: 'Презентация врача' },
    { key: 'Запись', label: 'Запись' },
    { key: 'Цена', label: 'Цена' },
    { key: 'Экспертность', label: 'Экспертность' },
    { key: 'Следующий шаг', label: 'Следующий шаг' },
    { key: 'Запись на прием', label: 'Запись на прием ⭐' },
    { key: 'Эмоциональный окрас', label: 'Эмоциональный окрас' },
    { key: 'Речь', label: 'Речь' },
    { key: 'Инициатива', label: 'Инициатива' },
    { key: 'Адрес клиники', label: 'Адрес клиники' },
    { key: 'Паспорт', label: 'Паспорт' },
    { key: 'Работа с возражениями', label: 'Работа с возражениями' },
    { key: 'Апелляция', label: 'Апелляция' },
    { key: 'Уточнение вопроса', label: 'Уточнение вопроса' },
];

const EfficiencyModal = ({ show, onClose, settings, onChange, onSave, isLoading }) => {
    const [localSettings, setLocalSettings] = useState(null);

    useEffect(() => {
        if (settings) {
            setLocalSettings(settings);
        } else {
            // Дефолтные настройки
            setLocalSettings({
                overall: {
                    effective_range: "7-10",
                    ineffective_range: "1-6"
                },
                criteria: {}
            });
        }
    }, [settings]);

    if (!show || !localSettings) return null;

    // Функция парсинга диапазона
    const parseRange = (val) => {
        if (!val) return null;
        const parts = val.toString().split('-').map(v => parseFloat(v?.trim()));
        if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
            return { min: parts[0], max: parts[1] };
        }
        if (parts.length === 1 && !isNaN(parts[0])) {
            return { min: parts[0], max: parts[0] };
        }
        return null;
    };

    // Авторасчет среднего балла
    const calculateAverage = () => {
        const criteriaList = Object.values(localSettings.criteria || {});
        let effSumMin = 0, effSumMax = 0, effCount = 0;
        let ineffSumMin = 0, ineffSumMax = 0, ineffCount = 0;

        criteriaList.forEach(criterion => {
            if (criterion?.effective) {
                const range = parseRange(criterion.effective);
                if (range) {
                    effSumMin += range.min;
                    effSumMax += range.max;
                    effCount++;
                }
            }
            if (criterion?.ineffective) {
                const range = parseRange(criterion.ineffective);
                if (range) {
                    ineffSumMin += range.min;
                    ineffSumMax += range.max;
                    ineffCount++;
                }
            }
        });

        const formatAvg = (minSum, maxSum, count) => {
            if (count === 0) return "";
            const avgMin = Math.round(minSum / count);
            const avgMax = Math.round(maxSum / count);
            return avgMin === avgMax ? `${avgMin}` : `${avgMin}-${avgMax}`;
        };

        return {
            effective: formatAvg(effSumMin, effSumMax, effCount),
            ineffective: formatAvg(ineffSumMin, ineffSumMax, ineffCount)
        };
    };

    // Обработчик изменения критерия
    const handleCriterionChange = (criterionKey, field, value) => {
        const newSettings = { ...localSettings };
        if (!newSettings.criteria) newSettings.criteria = {};
        if (!newSettings.criteria[criterionKey]) {
            newSettings.criteria[criterionKey] = { effective: "", ineffective: "" };
        }
        newSettings.criteria[criterionKey][field] = value;

        // Пересчитываем общий балл
        setLocalSettings(newSettings);
        const averages = calculateAverageFromSettings(newSettings);
        newSettings.overall = {
            effective_range: averages.effective,
            ineffective_range: averages.ineffective
        };

        setLocalSettings(newSettings);
        onChange(newSettings);
    };

    // Вычисление среднего из settings объекта
    const calculateAverageFromSettings = (settings) => {
        const criteriaList = Object.values(settings.criteria || {});
        let effSumMin = 0, effSumMax = 0, effCount = 0;
        let ineffSumMin = 0, ineffSumMax = 0, ineffCount = 0;

        criteriaList.forEach(criterion => {
            if (criterion?.effective) {
                const range = parseRange(criterion.effective);
                if (range) {
                    effSumMin += range.min;
                    effSumMax += range.max;
                    effCount++;
                }
            }
            if (criterion?.ineffective) {
                const range = parseRange(criterion.ineffective);
                if (range) {
                    ineffSumMin += range.min;
                    ineffSumMax += range.max;
                    ineffCount++;
                }
            }
        });

        const formatAvg = (minSum, maxSum, count) => {
            if (count === 0) return "";
            const avgMin = Math.round(minSum / count);
            const avgMax = Math.round(maxSum / count);
            return avgMin === avgMax ? `${avgMin}` : `${avgMin}-${avgMax}`;
        };

        return {
            effective: formatAvg(effSumMin, effSumMax, effCount),
            ineffective: formatAvg(ineffSumMin, ineffSumMax, ineffCount)
        };
    };

    const handleSave = () => {
        onSave(localSettings);
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 overflow-y-auto">
            <div className="bg-white rounded-lg p-6 max-w-6xl w-full mx-4 my-8 max-h-[90vh] overflow-y-auto">
                {/* Заголовок */}
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-xl font-bold flex items-center">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mr-2 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        Настройка критериев эффективности
                    </h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {isLoading ? (
                    <div className="py-10 text-center text-gray-400">Загрузка настроек...</div>
                ) : (
                    <div className="space-y-6">
                        {/* Подсказка */}
                        <div className="p-3 bg-blue-50 text-blue-800 text-xs rounded mb-4">
                            💡 <strong>Введите диапазоны или одиночные значения</strong> (например: "7-10" или "5")<br />
                            Формат: можно вводить как диапазон 1-6, так и одно число 10.
                            <br />
                            <span className="text-indigo-600 font-semibold">ℹ️ Общие баллы рассчитываются автоматически как среднее значение.</span>
                        </div>

                        {/* Общие баллы */}
                        <div className="bg-gradient-to-r from-indigo-50 to-blue-50 p-5 rounded-lg border-2 border-indigo-200 mb-6">
                            <h3 className="font-bold text-lg text-indigo-900 mb-4">📊 Общие баллы (Авторасчет)</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-semibold text-green-700 mb-2">
                                        ✅ Общий средний балл эффективного звонка
                                    </label>
                                    <input
                                        type="text"
                                        value={localSettings.overall?.effective_range || ''}
                                        readOnly
                                        placeholder="Автоматически"
                                        className="w-full px-3 py-2 border border-green-300 rounded-lg bg-green-50 text-gray-600 cursor-not-allowed"
                                        title="Рассчитывается автоматически"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-semibold text-red-700 mb-2">
                                        ❌ Общий средний балл неэффективного звонка
                                    </label>
                                    <input
                                        type="text"
                                        value={localSettings.overall?.ineffective_range || ''}
                                        readOnly
                                        placeholder="Автоматически"
                                        className="w-full px-3 py-2 border border-red-300 rounded-lg bg-red-50 text-gray-600 cursor-not-allowed"
                                        title="Рассчитывается автоматически"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Критерии */}
                        <h3 className="font-bold text-lg text-gray-800 mb-3">📋 Критерии оценки</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {ALL_CRITERIA.map(({ key, label }) => {
                                const criterionData = (localSettings.criteria && localSettings.criteria[key]) || { effective: '', ineffective: '' };
                                return (
                                    <div key={key} className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm">
                                        <label className="block text-sm font-bold text-gray-700 mb-3 border-b border-gray-100 pb-2">
                                            {label}
                                        </label>
                                        <div className="space-y-2">
                                            <div>
                                                <span className="text-xs text-green-700 font-semibold uppercase block mb-1">
                                                    ✅ Эффективный балл
                                                </span>
                                                <input
                                                    type="text"
                                                    value={criterionData.effective || ''}
                                                    onChange={(e) => handleCriterionChange(key, 'effective', e.target.value)}
                                                    placeholder="7-10"
                                                    className="w-full px-2 py-1.5 text-sm border border-green-200 rounded focus:ring-1 focus:ring-green-500"
                                                />
                                            </div>
                                            <div>
                                                <span className="text-xs text-red-700 font-semibold uppercase block mb-1">
                                                    ❌ Неэффективный балл
                                                </span>
                                                <input
                                                    type="text"
                                                    value={criterionData.ineffective || ''}
                                                    onChange={(e) => handleCriterionChange(key, 'ineffective', e.target.value)}
                                                    placeholder="1-6"
                                                    className="w-full px-2 py-1.5 text-sm border border-red-200 rounded focus:ring-1 focus:ring-red-500"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Кнопки действий */}
                        <div className="pt-4 flex justify-end space-x-3 mt-6 border-t border-gray-100">
                            <button
                                onClick={onClose}
                                className="px-4 py-2 bg-gray-200 text-gray-700 font-medium rounded-lg hover:bg-gray-300 transition-colors"
                            >
                                Закрыть
                            </button>
                            <button
                                onClick={handleSave}
                                disabled={isLoading}
                                className="px-4 py-2 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50"
                            >
                                {isLoading ? 'Сохранение...' : 'Сохранить'}
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default EfficiencyModal;
