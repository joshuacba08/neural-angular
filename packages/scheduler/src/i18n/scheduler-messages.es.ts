import type { NSchedulerMessages } from './scheduler-messages.js';

function ordinal(number: number): string {
  return (
    ['primer', 'segundo', 'tercer', 'cuarto', 'quinto'][number - 1] ??
    `${number}.º`
  );
}

/** Spanish texts of the scheduler. */
export const N_SCHEDULER_MESSAGES_ES: NSchedulerMessages = {
  scheduler: 'Calendario',
  toolbar: 'Controles del calendario',
  previous: {
    month: 'Mes anterior',
    week: 'Semana anterior',
    day: 'Día anterior',
    agenda: 'Periodo anterior',
    'timeline-day': 'Día anterior',
    'timeline-week': 'Semana anterior',
    'timeline-month': 'Mes anterior',
    year: 'Año anterior',
    'timeline-year': 'Año anterior',
  },
  next: {
    month: 'Mes siguiente',
    week: 'Semana siguiente',
    day: 'Día siguiente',
    agenda: 'Periodo siguiente',
    'timeline-day': 'Día siguiente',
    'timeline-week': 'Semana siguiente',
    'timeline-month': 'Mes siguiente',
    year: 'Año siguiente',
    'timeline-year': 'Año siguiente',
  },
  today: 'Hoy',
  viewSelector: 'Vista',
  views: {
    month: 'Mes',
    week: 'Semana',
    day: 'Día',
    agenda: 'Agenda',
    'timeline-day': 'Cronograma del día',
    'timeline-week': 'Cronograma de la semana',
    'timeline-month': 'Cronograma del mes',
    year: 'Año',
    'timeline-year': 'Cronograma del año',
  },
  gridHelp:
    'Usa las flechas para moverte, Mayús y las flechas para seleccionar un rango, e Intro para elegirlo. Pulsa Tab para llegar a los eventos del día y T para ir a hoy. D, W, M, Y y A cambian la vista, y J y K van a los días siguientes y anteriores.',
  editHelp: 'En un evento, pulsa M para moverlo o R para cambiar su duración.',
  moving: (title) =>
    `Moviendo ${title}. Usa las flechas, Intro para guardar y Escape para cancelar.`,
  resizing: (title) =>
    `Cambiando la duración de ${title}. Usa las flechas para el final, Mayús y las flechas para el principio, Intro para guardar y Escape para cancelar.`,
  changed: (title, when) => `${title}: ${when}`,
  changeCanceled: 'El evento no cambió',
  changeNotAllowed: 'El evento no puede ir ahí',
  allDay: 'Todo el día',
  weekColumn: 'Semana',
  week: (number) => `S ${number}`,
  weekLabel: (number) => `Semana ${number}`,
  eventCount: (count) => (count === 1 ? '1 evento' : `${count} eventos`),
  more: (count) => `+${count} más`,
  moreLabel: (count, date) => `Mostrar ${count} más del ${date}`,
  continuesBefore: 'Viene de antes',
  continuesAfter: 'Continúa después',
  selected: (range) => `Seleccionado: ${range}`,
  selectionCleared: 'Selección quitada',
  noEvents: 'No hay eventos en estos días.',
  noEventsOfDay: 'Sin eventos',
  createOn: (day) => `Sin eventos. Crear uno el ${day}`,
  close: 'Cerrar',
  timeZone: 'Zona horaria',
  resources: 'Recursos',
  noResource: 'Sin recurso',
  events: 'Eventos',
  showAllResources: 'Mostrar todos',
  expand: (title) => `Desplegar ${title}`,
  collapse: (title) => `Plegar ${title}`,
  recurrence: {
    every: (frequency, interval) => {
      const [one, many] = {
        daily: ['día', 'días'],
        weekly: ['semana', 'semanas'],
        monthly: ['mes', 'meses'],
        yearly: ['año', 'años'],
      }[frequency];
      return interval === 1 ? `Cada ${one}` : `Cada ${interval} ${many}`;
    },
    on: (every, days) => `${every}: ${days}`,
    monthDay: (day) =>
      day > 0
        ? `día ${day}`
        : day === -1
          ? 'último día'
          : `${ordinal(-day)} día desde el final`,
    position: (position, days) =>
      position > 0
        ? `${ordinal(position)} ${days}`
        : position === -1
          ? `último ${days}`
          : `${ordinal(-position)} ${days} desde el final`,
    times: (count) => (count === 1 ? 'una vez' : `${count} veces`),
    until: (date) => `hasta el ${date}`,
    also: (count, dates) =>
      dates ? `también el ${dates}` : `y ${count} días más`,
  },
  repeats: 'Se repite',
  scopeTitle: (title) => `¿Qué eventos de ${title} cambian?`,
  scopes: {
    one: 'Solo este',
    following: 'Este y los siguientes',
    all: 'Todos',
  },
  blocked: 'Bloqueado',
  available: 'Disponible',
  openingsLeft: (left) => (left === 1 ? 'queda 1' : `quedan ${left}`),
  full: 'Completo',
  conflict: (titles) => `A la misma hora que ${titles}`,
  categories: 'Categorías',
  showDay: (date) => `Mostrar los eventos del ${date}`,
  rename: 'Cambiar el título',
  titleField: 'Título',
  actionsOf: (title) => `Acciones de ${title}`,
  selectEvent: 'Seleccionar',
  deselectEvent: 'Quitar de la selección',
  eventSelected: 'Seleccionado',
  eventsSelected: (count) =>
    count === 0
      ? 'Ningún evento seleccionado'
      : count === 1
        ? '1 evento seleccionado'
        : `${count} eventos seleccionados`,
  clearSelectedEvents: 'Quitar la selección',
  sidebar: 'Panel lateral',
  navigator: 'Elegir una fecha',
  createEvent: 'Evento nuevo',
  addTitle: 'Añade un título',
  untitled: 'Sin título',
  save: 'Guardar',
  search: 'Buscar',
  searchHint: 'Busca eventos',
  noResults: 'No se encontró ningún evento',
  undo: 'Deshacer',
  undone: 'Cambio deshecho',
};
