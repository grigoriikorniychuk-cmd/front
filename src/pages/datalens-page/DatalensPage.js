import React, { useState } from 'react';

const DatalensPage = () => {
  const [clinicId, setClinicId] = useState('');
  const [message, setMessage] = useState('');

  const handleNavigate = () => {
    if (clinicId === '906c06fb-1844-4892-9dc6-6a4e30129fdf') {
      window.location.href = 'https://datalens.yandex.cloud/n8mbqubjtr2g8';
    } else {
      setMessage('У Вас нет доступа к дашборду!');
    }
  };

  return (
    <div className="py-6">
      <div className="text-center mb-10">
        <h1 className="text-4xl font-bold mb-4">
          Доступ к <span className="gradient-text">DataLens</span>
        </h1>
        <p className="text-gray-400 text-xl max-w-2xl mx-auto">
          Получите доступ к аналитическим дашбордам вашей клиники
        </p>
      </div>

      <div className="max-w-xl mx-auto bg-gray-800 p-8 rounded-lg shadow-lg border border-gray-700">
        <div className="grid grid-cols-1 gap-6">
          <div>
            <label htmlFor="clinicId" className="block text-sm font-medium text-gray-300 mb-2">
              Clinic ID
            </label>
            <input
              id="clinicId"
              type="text"
              value={clinicId}
              onChange={(e) => setClinicId(e.target.value)}
              placeholder="Введите ваш Clinic ID"
              className="w-full bg-gray-800 border border-gray-700 rounded-md p-2.5 text-white focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-colors"
            />
          </div>
        </div>

        <div className="mt-8">
          <button
            onClick={handleNavigate}
            className="gradient-button text-white font-medium py-3 px-6 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500 transition duration-200 w-full md:w-auto"
          >
            Перейти к дашборду
          </button>
        </div>

        {message && (
          <div className="mt-6 p-4 bg-red-900 text-white rounded-md">
            <p>{message}</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default DatalensPage;

