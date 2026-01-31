import React, { useState, useEffect, useMemo } from 'react';
import { getAllCallsFromDb, getClinics } from '../../api';
import { BarChart } from '@mui/x-charts/BarChart';
import { PieChart } from '@mui/x-charts/PieChart';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';

// Определяем темную тему для MUI компонентов
const darkTheme = createTheme({
  palette: {
    mode: 'dark',
    primary: {
      main: '#3b82f6',
    },
    background: {
      default: '#111827',
      paper: '#1f2937',
    },
  },
});

const ChartContainer = ({ title, children }) => (
  <div className="bg-gray-800 p-4 rounded-xl shadow-lg border border-gray-700">
    <h3 className="text-lg font-semibold mb-4 text-white text-center">{title}</h3>
    {children}
  </div>
);

const DashboardPage = () => {
  const [callsData, setCallsData] = useState([]);
  const [clinics, setClinics] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Состояние фильтров
  const [filters, setFilters] = useState({
    clientId: '',
    startDate: new Date(new Date().setDate(new Date().getDate() - 7)).toISOString().split('T')[0].split('-').reverse().join('.'), // 7 дней назад
    endDate: new Date().toISOString().split('T')[0].split('-').reverse().join('.'),
    isEffective: 'all',
  });

  // Загрузка списка клиник при монтаже
  useEffect(() => {
    const fetchClinicsList = async () => {
      try {
        const data = await getClinics();
        setClinics(data || []);
        if (data && data.length > 0 && !filters.clientId) {
          setFilters(prev => ({ ...prev, clientId: data[0].client_id }));
        }
      } catch (err) {
        console.error('Ошибка при загрузке клиник:', err);
      }
    };
    fetchClinicsList();
  }, []);

  const fetchData = async () => {
    if (!filters.clientId) return;

    setLoading(true);
    setError(null);
    try {
      const apiFilters = {};
      if (filters.isEffective === 'true') apiFilters.is_effective = true;
      if (filters.isEffective === 'false') apiFilters.is_effective = false;

      const response = await getAllCallsFromDb(
        filters.clientId,
        200, // limit
        0,   // skip
        filters.startDate,
        filters.endDate,
        apiFilters
      );

      if (response && response.data && response.data.calls) {
        setCallsData(response.data.calls);
      } else {
        setCallsData([]);
      }
    } catch (err) {
      setError('Ошибка при загрузке данных: ' + err.message);
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [filters.clientId, filters.startDate, filters.endDate, filters.isEffective]);

  // Обработчики фильтров
  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({ ...prev, [name]: value }));
  };

  // Процессинг данных для графиков
  const chartData = useMemo(() => {
    if (!callsData.length) return { byDay: [], avgScore: [], types: [], satisfaction: [], conversion: [] };

    // Звонки по дням и средний балл
    const dailyData = callsData.reduce((acc, call) => {
      const day = call.created_date_for_filtering || 'Unknown';
      const score = parseFloat(call.metrics?.overall_score);

      if (!acc[day]) acc[day] = { day, calls: 0, totalScore: 0, scoreCount: 0 };
      acc[day].calls += 1;
      if (!isNaN(score)) {
        acc[day].totalScore += score;
        acc[day].scoreCount += 1;
      }
      return acc;
    }, {});

    const sortedDaily = Object.values(dailyData).sort((a, b) => new Date(a.day) - new Date(b.day));

    // Типы звонков
    const typeCounts = callsData.reduce((acc, call) => {
      const type = call.metrics?.call_type_classification || 'Не определен';
      acc[type] = (acc[type] || 0) + 1;
      return acc;
    }, {});

    // Удовлетворенность
    const satCounts = callsData.reduce((acc, call) => {
      const sat = call.metrics?.customer_satisfaction?.toLowerCase() || 'unknown';
      acc[sat] = (acc[sat] || 0) + 1;
      return acc;
    }, {});

    // Конверсия
    const convCounts = callsData.reduce((acc, call) => {
      const isConv = call.metrics?.conversion === true;
      acc[isConv ? 'yes' : 'no'] += 1;
      return acc;
    }, { yes: 0, no: 0 });

    return {
      byDay: sortedDaily.map(d => ({ day: d.day, calls: d.calls })),
      avgScore: sortedDaily.filter(d => d.scoreCount > 0).map(d => ({ day: d.day, averageScore: parseFloat((d.totalScore / d.scoreCount).toFixed(1)) })),
      types: Object.entries(typeCounts).map(([label, value], id) => ({ id, value, label })),
      satisfaction: [
        { id: 0, value: satCounts.high || 0, label: 'Доволен', color: '#10b981' },
        { id: 1, value: satCounts.medium || 0, label: 'Нейтрально', color: '#f59e0b' },
        { id: 2, value: satCounts.low || 0, label: 'Недоволен', color: '#ef4444' },
      ].filter(i => i.value > 0),
      conversion: [
        { id: 0, value: convCounts.yes, label: 'Запись', color: '#10b981' },
        { id: 1, value: convCounts.no, label: 'Нет записи', color: '#ef4444' },
      ].filter(i => i.value > 0)
    };
  }, [callsData]);

  if (error) return <div className="text-center py-10 text-red-500">{error}</div>;

  return (
    <ThemeProvider theme={darkTheme}>
      <CssBaseline />
      <div className="space-y-6 pb-12">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <h2 className="text-3xl font-bold text-white">Дашборд эффективности</h2>

          {/* Панель фильтров */}
          <div className="flex flex-wrap items-center gap-3 bg-gray-800 p-3 rounded-xl border border-gray-700">
            <select
              name="clientId"
              value={filters.clientId}
              onChange={handleFilterChange}
              className="bg-gray-700 text-white text-sm rounded-lg px-3 py-2 outline-none border border-gray-600 focus:border-blue-500"
            >
              <option value="">Выберите клинику</option>
              {clinics.map(c => <option key={c.client_id} value={c.client_id}>{c.name}</option>)}
            </select>

            <input
              type="text"
              name="startDate"
              value={filters.startDate}
              onChange={handleFilterChange}
              placeholder="ДД.ММ.ГГГГ"
              className="bg-gray-700 text-white text-sm rounded-lg px-3 py-2 w-32 outline-none border border-gray-600 focus:border-blue-500"
            />
            <span className="text-gray-500">-</span>
            <input
              type="text"
              name="endDate"
              value={filters.endDate}
              onChange={handleFilterChange}
              placeholder="ДД.ММ.ГГГГ"
              className="bg-gray-700 text-white text-sm rounded-lg px-3 py-2 w-32 outline-none border border-gray-600 focus:border-blue-500"
            />

            <select
              name="isEffective"
              value={filters.isEffective}
              onChange={handleFilterChange}
              className="bg-gray-700 text-white text-sm rounded-lg px-3 py-2 outline-none border border-gray-600 focus:border-blue-500"
            >
              <option value="all">Все звонки</option>
              <option value="true">Только эффективные</option>
              <option value="false">Только неэффективные</option>
            </select>

            <button
              onClick={fetchData}
              className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
            >
              Применить
            </button>
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 space-y-4">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
            <p className="text-gray-400">Загрузка данных...</p>
          </div>
        ) : (
          <>
            {/* Графики */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <ChartContainer title="Звонки по дням">
                <BarChart
                  dataset={chartData.byDay}
                  xAxis={[{ scaleType: 'band', dataKey: 'day', tickLabelStyle: { angle: -45, textAnchor: 'end', fontSize: 10 } }]}
                  series={[{ dataKey: 'calls', color: '#3b82f6' }]}
                  height={240}
                  margin={{ top: 10, bottom: 60, left: 40, right: 10 }}
                />
              </ChartContainer>

              <ChartContainer title="Средний балл">
                <BarChart
                  dataset={chartData.avgScore}
                  xAxis={[{ scaleType: 'band', dataKey: 'day', tickLabelStyle: { angle: -45, textAnchor: 'end', fontSize: 10 } }]}
                  series={[{ dataKey: 'averageScore', color: '#10b981' }]}
                  height={240}
                  margin={{ top: 10, bottom: 60, left: 40, right: 10 }}
                />
              </ChartContainer>

              <ChartContainer title="Конверсия">
                <PieChart
                  series={[{ data: chartData.conversion, innerRadius: 40, paddingAngle: 5, cornerRadius: 5 }]}
                  height={240}
                />
              </ChartContainer>

              <ChartContainer title="Типы звонков">
                <PieChart
                  series={[{ data: chartData.types, innerRadius: 40, paddingAngle: 2 }]}
                  height={240}
                />
              </ChartContainer>

              <ChartContainer title="Удовлетворенность">
                <PieChart
                  series={[{ data: chartData.satisfaction, innerRadius: 40 }]}
                  height={240}
                />
              </ChartContainer>
            </div>

            {/* Таблица звонков */}
            <div className="bg-gray-800 rounded-xl shadow-lg border border-gray-700 overflow-hidden">
              <div className="p-4 border-b border-gray-700 flex justify-between items-center">
                <h3 className="text-xl font-semibold text-white">Список звонков</h3>
                <span className="text-sm text-gray-400">Найдено: {callsData.length}</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-gray-900/50 text-gray-400 text-xs uppercase tracking-wider">
                      <th className="p-4 font-medium">Дата и время</th>
                      <th className="p-4 font-medium">Администратор</th>
                      <th className="p-4 font-medium">Тип</th>
                      <th className="p-4 font-medium text-center">Балл</th>
                      <th className="p-4 font-medium text-center">Эффективность</th>
                      <th className="p-4 font-medium">Критерии</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-700">
                    {callsData.map((call) => (
                      <tr key={call._id} className="hover:bg-gray-700/30 transition-colors">
                        <td className="p-4 text-sm text-gray-300">
                          {new Date(call.created_at * 1000).toLocaleString('ru-RU')}
                        </td>
                        <td className="p-4 text-sm text-white font-medium">
                          {call.administrator || '—'}
                        </td>
                        <td className="p-4 text-sm text-gray-400 capitalize">
                          {call.metrics?.call_type_classification || '—'}
                        </td>
                        <td className="p-4 text-center">
                          <span className={`inline-block px-2 py-1 rounded text-xs font-bold ${call.metrics?.overall_score >= 8 ? 'bg-green-900/50 text-green-400' :
                              call.metrics?.overall_score >= 5 ? 'bg-yellow-900/50 text-yellow-400' :
                                'bg-red-900/50 text-red-400'
                            }`}>
                            {call.metrics?.overall_score?.toFixed(1) || '0.0'}
                          </span>
                        </td>
                        <td className="p-4 text-center">
                          <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest ${call.metrics?.is_effective
                              ? 'bg-green-500/20 text-green-500 border border-green-500/30'
                              : 'bg-red-500/20 text-red-500 border border-red-500/30'
                            }`}>
                            {call.metrics?.is_effective ? 'Эффективен' : 'Неэффективен'}
                          </span>
                        </td>
                        <td className="p-4 text-xs text-gray-500 italic max-w-xs truncate">
                          {call.metrics?.matched_criteria?.join(', ') || 'Нет совпадений'}
                        </td>
                      </tr>
                    ))}
                    {callsData.length === 0 && (
                      <tr>
                        <td colSpan="6" className="p-12 text-center text-gray-500">
                          Звонки не найдены за выбранный период
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </ThemeProvider>
  );
};

export default DashboardPage;
