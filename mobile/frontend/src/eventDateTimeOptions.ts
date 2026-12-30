const range = (first: number, last: number) => Array.from({ length: last - first + 1 }, (_, i) => first + i);

export function eventDateTimeOptions(now: Date, selection: {
  year: number; month: number; day: number; hour: number; minute: number;
}, eventDate = '') {
  // Event times have minute precision and must be strictly in the future.
  const minimum = new Date(now);
  minimum.setSeconds(0, 0);
  minimum.setMinutes(minimum.getMinutes() + 1);
  const year = Math.max(minimum.getFullYear(), selection.year);
  const minimumMonth = year === minimum.getFullYear() ? minimum.getMonth() + 1 : 1;
  const month = selection.year < minimum.getFullYear() ? minimumMonth : Math.max(minimumMonth, selection.month);
  const minimumDay = year === minimum.getFullYear() && month === minimum.getMonth() + 1 ? minimum.getDate() : 1;
  const day = selection.year < minimum.getFullYear() ? minimumDay :
    Math.max(minimumDay, Math.min(selection.day, new Date(year, month, 0).getDate()));
  const match = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(eventDate);
  const selectedDate = match ? new Date(Number(match[3]), Number(match[2]) - 1, Number(match[1])) : minimum;
  const minimumDate = new Date(minimum.getFullYear(), minimum.getMonth(), minimum.getDate());
  const restricted = selectedDate <= minimumDate;
  const minimumHour = restricted ? minimum.getHours() : 0;
  const hour = Math.max(minimumHour, selection.hour);
  const minimumMinute = restricted && hour === minimum.getHours() ? minimum.getMinutes() : 0;
  const minute = Math.max(minimumMinute, selection.minute);
  return {
    year, month, day, hour, minute,
    years: range(minimum.getFullYear(), minimum.getFullYear() + 10),
    months: range(minimumMonth, 12),
    monthTimeline: range(minimum.getFullYear() * 12 + minimum.getMonth(), (minimum.getFullYear() + 11) * 12 - 1),
    selectedMonth: year * 12 + month - 1,
    days: range(minimumDay, new Date(year, month, 0).getDate()),
    hours: range(minimumHour, 23), minutes: range(minimumMinute, 59),
  };
}
