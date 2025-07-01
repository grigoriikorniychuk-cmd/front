import React, { useState, useEffect } from 'react';
import { getAllCallsFromDb } from '../../api';
import { BarChart } from '@mui/x-charts/BarChart';
import { PieChart } from '@mui/x-charts/PieChart';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';

// Определяем темную тему для графиков, чтобы они сочетались с остальным интерфейсом
const darkTheme = createTheme({
  palette: {
    mode: 'dark',
  },
});

// Компонент-обертка для графика с заголовком
const ChartContainer = ({ title, children }) => {
  return (
    <div className="bg-gray-800 p-4 rounded-lg shadow">
      <h3 className="text-xl font-semibold mb-4 text-white text-center">{title}</h3>
      {children}
    </div>
  );
};

const DashboardPage = () => {
  const [callsData, setCallsData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // TODO: Добавить инпуты для startDate, endDate, clientId
  const exampleFilters = {
    startDate: '16.05.2025', // Пример даты
    endDate: '21.05.2025',   // Пример даты
    clientId: '906c06fb-1844-4892-9dc6-6a4e30129fdf' // Пример ID клиента
  };

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        // Используем getAllCallsFromDb для получения данных
        const response = await getAllCallsFromDb(exampleFilters.startDate, exampleFilters.endDate, exampleFilters.clientId);
        if (response && response.data && response.data.calls) {
          setCallsData(response.data.calls);
        } else {
          setCallsData([]);
          console.warn('Data received is not in expected format:', response);
        }
      } catch (err) {
        setError('Ошибка при загрузке данных для дашборда: ' + err.message);
        console.error(err);
      }
      setLoading(false);
    };

    fetchData();
  }, [exampleFilters.startDate, exampleFilters.endDate, exampleFilters.clientId]);

  const processCallsByDay = (calls) => {
    if (!calls || calls.length === 0) return [];
    const countsByDay = calls.reduce((acc, call) => {
      const day = call.created_date_for_filtering; // 'YYYY-MM-DD'
      if (day) {
        acc[day] = (acc[day] || 0) + 1;
      }
      return acc;
    }, {});

    return Object.entries(countsByDay)
      .map(([day, count]) => ({ day, calls: count }))
      .sort((a, b) => new Date(a.day) - new Date(b.day)); // Сортируем по дате
  };

  const callsByDayData = processCallsByDay(callsData);

  const processAverageScoreByDay = (calls) => {
    if (!calls || calls.length === 0) return [];
    const dailyScores = calls.reduce((acc, call) => {
      const day = call.created_date_for_filtering;
      const score = parseFloat(call.overall_score);

      if (day && !isNaN(score)) {
        if (!acc[day]) {
          acc[day] = { totalScore: 0, count: 0 };
        }
        acc[day].totalScore += score;
        acc[day].count += 1;
      }
      return acc;
    }, {});

    return Object.entries(dailyScores)
      .map(([day, data]) => ({ day, averageScore: parseFloat((data.totalScore / data.count).toFixed(1)) }))
      .sort((a, b) => new Date(a.day) - new Date(b.day));
  };

  const averageScoreByDayData = processAverageScoreByDay(callsData);

  const processCallTypes = (calls) => {
    if (!calls || calls.length === 0) return [];
    const callTypeCounts = calls.reduce((acc, call) => {
      const type = call.metrics?.call_type_classification;
      if (type) {
        acc[type] = (acc[type] || 0) + 1;
      }
      return acc;
    }, {});

    // Определим цвета для наглядности, можно расширить при необходимости
    const colors = ['#3b82f6', '#10b981', '#f97316', '#8b5cf6', '#ec4899'];
    let idCounter = 0;

    return Object.entries(callTypeCounts).map(([type, count]) => ({
      id: idCounter++,
      value: count,
      label: type.charAt(0).toUpperCase() + type.slice(1), // Делаем первую букву заглавной
      color: colors[idCounter -1 % colors.length] // Цикличное использование цветов
    }));
  };

  const callTypesData = processCallTypes(callsData);

  const processCustomerSatisfaction = (calls) => {
    if (!calls || calls.length === 0) return [];
    const satisfactionCounts = calls.reduce((acc, call) => {
      const satisfaction = call.metrics?.customer_satisfaction?.toLowerCase(); // Приводим к нижнему регистру для унификации
      if (satisfaction) {
        acc[satisfaction] = (acc[satisfaction] || 0) + 1;
      }
      return acc;
    }, {});

    // Маппинг и цвета (можно настроить)
    const satisfactionMap = {
      'low': { label: 'Недоволен', color: '#ef4444' }, // red-500
      'medium': { label: 'Нейтрально', color: '#f59e0b' }, // amber-500
      'high': { label: 'Доволен', color: '#22c55e' },    // green-500
      // Добавь другие значения, если они есть
    };
    const defaultColor = '#6b7280'; // gray-500

    let idCounter = 0;
    return Object.entries(satisfactionCounts).map(([level, count]) => ({
      id: idCounter++,
      value: count,
      label: satisfactionMap[level]?.label || (level.charAt(0).toUpperCase() + level.slice(1)),
      color: satisfactionMap[level]?.color || defaultColor,
    }));
  };

  const customerSatisfactionData = processCustomerSatisfaction(callsData);

  const processConversion = (calls) => {
    if (!calls || calls.length === 0) return [];
    let converted = 0;
    let notConverted = 0;
    calls.forEach(call => {
      if (call.metrics?.conversion === true) {
        converted++;
      } else {
        notConverted++; // Считаем и false, и undefined/null как неконвертированные
      }
    });

    return [
      { id: 0, value: converted, label: 'Конверсия есть', color: '#22c55e' }, // green-500
      { id: 1, value: notConverted, label: 'Конверсии нет', color: '#ef4444' }, // red-500
    ].filter(item => item.value > 0); // Показываем только если есть данные
  };

  const conversionData = processConversion(callsData);

  // TODO: Логика для графика распределения оценок по критериям

  if (loading) {
    return <div className="text-center py-10">Загрузка данных для дашборда...</div>;
  }

  if (error) {
    return <div className="text-center py-10 text-red-500">{error}</div>;
  }

  return (
    <ThemeProvider theme={darkTheme}>
      <CssBaseline /> {/* Для корректного применения темной темы MUI */}
      <div className="space-y-6">
        <h2 className="text-3xl font-semibold text-white">Дашборд</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {callsByDayData.length > 0 ? (
            <ChartContainer title="Количество звонков по дням">
              <BarChart
                dataset={callsByDayData}
                xAxis={[{
                  scaleType: 'band',
                  dataKey: 'day',
                  tickLabelStyle: { angle: -45, textAnchor: 'end', fontSize: 10 }, // Наклон меток для лучшей читаемости
                }]}
                series={[{
                  dataKey: 'calls',
                  label: 'Количество звонков',
                  color: '#60a5fa', // Tailwind blue-400
                }]}
                height={300} // Можно настроить высоту
                margin={{ top: 30, bottom: 70, left: 50, right: 20 }} // Отступы для меток
                //slotProps={{ legend: { hidden: true } }} // Можно скрыть легенду, если она не нужна
              />
            </ChartContainer>
          ) : (
            <ChartContainer title="Количество звонков по дням">
              <div className="h-64 flex items-center justify-center text-gray-400">
                Нет данных для отображения
              </div>
            </ChartContainer>
          )}

          {averageScoreByDayData.length > 0 ? (
            <ChartContainer title="Средний Overall Score по дням">
              <BarChart
                dataset={averageScoreByDayData}
                xAxis={[{
                  scaleType: 'band',
                  dataKey: 'day',
                  tickLabelStyle: { angle: -45, textAnchor: 'end', fontSize: 10 },
                }]}
                series={[{
                  dataKey: 'averageScore',
                  label: 'Средний Score',
                  color: '#84cc16', // Tailwind lime-500
                }]}
                yAxis={[{ label: 'Score' }]} // Добавим метку для оси Y
                height={300}
                margin={{ top: 30, bottom: 70, left: 50, right: 20 }}
              />
            </ChartContainer>
          ) : (
            <ChartContainer title="Средний Overall Score по дням">
              <div className="h-64 flex items-center justify-center text-gray-400">
                Нет данных для отображения
              </div>
            </ChartContainer>
          )}

          {callTypesData.length > 0 ? (
            <ChartContainer title="Типы звонков">
              <PieChart
                series={[
                  {
                    data: callTypesData,
                    highlightScope: { faded: 'global', highlighted: 'item' },
                    faded: { innerRadius: 30, additionalRadius: -30, color: 'gray' },
                    // Можно добавить valueFormatter для отображения процентов или значений
                    // valueFormatter: (item) => `${item.value} (${((item.value / callTypesData.reduce((sum, i) => sum + i.value, 0)) * 100).toFixed(1)}%)`,
                  },
                ]}
                height={300} // Высота графика
                margin={{ top: 20, bottom: 20, left: 20, right: 20 }}
                // slotProps={{ legend: { direction: 'row', position: { vertical: 'bottom', horizontal: 'middle' } } }} // Настройка легенды
              />
            </ChartContainer>
          ) : (
            <ChartContainer title="Типы звонков">
              <div className="h-64 flex items-center justify-center text-gray-400">
                Нет данных для отображения
              </div>
            </ChartContainer>
          )}

          {customerSatisfactionData.length > 0 ? (
            <ChartContainer title="Уровень удовлетворенности клиентов">
              <PieChart
                series={[
                  {
                    data: customerSatisfactionData,
                    highlightScope: { faded: 'global', highlighted: 'item' },
                    faded: { innerRadius: 30, additionalRadius: -30, color: 'gray' },
                  },
                ]}
                height={300}
                margin={{ top: 20, bottom: 20, left: 20, right: 20 }}
              />
            </ChartContainer>
          ) : (
            <ChartContainer title="Уровень удовлетворенности клиентов">
              <div className="h-64 flex items-center justify-center text-gray-400">
                Нет данных для отображения
              </div>
            </ChartContainer>
          )}

          {conversionData.length > 0 ? (
            <ChartContainer title="Конверсия">
              <PieChart
                series={[
                  {
                    data: conversionData,
                    highlightScope: { faded: 'global', highlighted: 'item' },
                    faded: { innerRadius: 30, additionalRadius: -30, color: 'gray' },
                  },
                ]}
                height={300}
                margin={{ top: 20, bottom: 20, left: 20, right: 20 }}
              />
            </ChartContainer>
          ) : (
            <ChartContainer title="Конверсия">
              <div className="h-64 flex items-center justify-center text-gray-400">
                Нет данных для отображения
              </div>
            </ChartContainer>
          )}
        </div>

        {/* <pre className="bg-gray-800 p-4 rounded-lg text-xs whitespace-pre-wrap">
          {JSON.stringify(callsData, null, 2)}
        </pre> */}
      </div>
    </ThemeProvider>
  );
};

export default DashboardPage;
