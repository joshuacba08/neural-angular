import type { NChartsMessages } from './charts-messages.js';

/** Texts in Spanish. */
export const N_CHARTS_MESSAGES_ES: NChartsMessages = {
  chart: 'Gráfico',
  loading: 'Cargando el gráfico…',
  empty: 'No hay datos',
  error: 'No se pudo cargar el gráfico.',
  retry: 'Reintentar',
  chartHelp: 'Usa las flechas para leer los valores.',
  category: 'Categoría',
  value: 'Valor',
  noValue: 'Sin valor',
  first: 'Primero',
  last: 'Último',
  lowest: 'Mínimo',
  highest: 'Máximo',
  chart3d: 'Gráfico 3D',
  chart3dHelp: 'Usa las flechas para girarlo, más y menos para acercarlo o alejarlo, y 0 para volver al inicio.',
  row: (index) => `Fila ${index}`,
  column: (index) => `Columna ${index}`,
  periods: 'Periodo',
  activity: 'Actividad',
  level: (level) => `Nivel ${level} de 4`,
  activeCells: (active, total) => `${active} de ${total} con actividad`,
  less: 'Menos',
  more: 'Más',
};
