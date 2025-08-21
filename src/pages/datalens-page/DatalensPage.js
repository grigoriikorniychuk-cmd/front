import React, { useState, useEffect } from 'react';
import { getClinics } from '../../api';

const DatalensPage = () => {
  const [clinics, setClinics] = useState([]);
  const [selectedClinicId, setSelectedClinicId] = useState('');
  const [dashboardUrl, setDashboardUrl] = useState('');
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const fetchClinics = async () => {
      setIsLoading(true);
      try {
        const clinicsData = await getClinics();
        setClinics(clinicsData || []);
      } catch (error) {
        setMessage(error.message || 'Ошибка при загрузке списка клиник.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchClinics();
  }, []);

  const handleClinicChange = (e) => {
    const clinicId = e.target.value;
    setSelectedClinicId(clinicId);
    setMessage('');

    if (clinicId) {
      const selectedClinic = clinics.find(c => c.id === clinicId);
      if (selectedClinic && selectedClinic.datalens_dashboard_url) {
        setDashboardUrl(selectedClinic.datalens_dashboard_url);
      } else {
        setDashboardUrl('');
        setMessage('Для этой клиники дашборд еще не настроен.');
      }
    } else {
      setDashboardUrl('');
    }
  };

  return (
    <div className="py-6 px-4">
      <div className="text-center mb-10">
        <h1 className="text-4xl font-bold mb-4">
          Аналитические дашборды <span className="gradient-text">DataLens</span>
        </h1>
        <p className="text-gray-500 text-xl max-w-2xl mx-auto">
          Выберите клинику для просмотра её аналитического дашборда.
        </p>
      </div>

      <div className="max-w-4xl mx-auto bg-white p-8 rounded-lg shadow-lg border border-gray-200 mb-8">
        <div className="grid grid-cols-1 gap-6">
          <div>
            <label htmlFor="clinic-select" className="block text-sm font-medium text-gray-600 mb-2">
              Выберите клинику
            </label>
            <select
              id="clinic-select"
              value={selectedClinicId}
              onChange={handleClinicChange}
              disabled={isLoading}
              className="w-full bg-white border border-gray-200 rounded-md p-2.5 text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-purple-500 transition-colors disabled:opacity-50"
            >
              <option value="">{isLoading ? 'Загрузка клиник...' : '-- Выберите клинику --'}</option>
              {clinics.map(clinic => (
                <option key={clinic.id} value={clinic.id}>
                  {clinic.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {message && (
        <div className="max-w-4xl mx-auto mt-6 p-4 bg-yellow-100 text-gray-800 rounded-md text-center">
          <p>{message}</p>
        </div>
      )}

      {dashboardUrl && (
        <div className="max-w-full mx-auto mt-8">
          <iframe
            title="Datalens Dashboard"
            src={dashboardUrl}
            width="100%"
            height="800px"
            className="border-2 border-gray-200 rounded-lg shadow-lg"
            allowFullScreen
          ></iframe>
        </div>
      )}
    </div>
  );
};

export default DatalensPage;

