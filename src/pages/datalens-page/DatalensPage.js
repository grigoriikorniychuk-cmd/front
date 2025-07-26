import React, { useState } from 'react';
import { getDatalensUrl } from '../../api';

const DatalensPage = () => {
  const [clinicId, setClinicId] = useState('');
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleNavigate = async () => {
    if (!clinicId) {
      setMessage('Пожалуйста, введите Clinic ID.');
      return;
    }

    setIsLoading(true);
    setMessage('');

    try {
      const url = await getDatalensUrl(clinicId);
      if (url) {
        window.open(url, '_blank', 'noopener,noreferrer');
      } else {
        setMessage('URL для дашборда не найден.');
      }
    } catch (error) {
      setMessage(error.message || 'Произошла ошибка. Проверьте Clinic ID и попробуйте снова.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="py-6">
      <div className="text-center mb-10">
        <h1 className="text-4xl font-bold mb-4">
          Доступ к <span className="gradient-text">DataLens</span>
        </h1>
        <p className="text-gray-500 text-xl max-w-2xl mx-auto">
          Получите доступ к аналитическим дашбордам вашей клиники
        </p>
      </div>

      <div className="max-w-xl mx-auto bg-white p-8 rounded-lg shadow-lg border border-gray-200">
        <div className="grid grid-cols-1 gap-6">
          <div>
            <label htmlFor="clinicId" className="block text-sm font-medium text-gray-600 mb-2">
              Clinic ID
            </label>
            <input
              id="clinicId"
              type="text"
              value={clinicId}
              onChange={(e) => setClinicId(e.target.value)}
              placeholder="Введите ваш Clinic ID"
              className="w-full bg-white border border-gray-200 rounded-md p-2.5 text-gray-800 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-colors"
            />
          </div>
        </div>

        <div className="mt-8">
          <button
            onClick={handleNavigate}
            disabled={isLoading}
            className="gradient-button text-gray-800 font-medium py-3 px-6 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500 transition duration-200 w-full md:w-auto disabled:opacity-50"
          >
            {isLoading ? 'Загрузка...' : 'Перейти к дашборду'}
          </button>
        </div>

        {message && (
          <div className="mt-6 p-4 bg-red-100 text-gray-800 rounded-md">
            <p>{message}</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default DatalensPage;

