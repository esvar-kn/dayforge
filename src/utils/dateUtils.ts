import { format, isToday, parseISO } from 'date-fns';

export function getTodayStr() {
  return format(new Date(), 'yyyy-MM-dd');
}

export function isPast6PM() {
  const now = new Date();
  return now.getHours() >= 18;
}

export function formatTime(timeStr: string | null) {
  if (!timeStr) return '';
  // Check if it's a duration like "30" or scheduled like "14:00"
  if (timeStr.includes(':')) {
    const [h, m] = timeStr.split(':');
    const date = new Date();
    date.setHours(parseInt(h, 10));
    date.setMinutes(parseInt(m, 10));
    return format(date, 'h:mm a');
  }
  return `${timeStr} mins`;
}

export function isTaskOverdue(
  targetDate: string,
  status: string,
  type: string,
  assignedTime?: string | null
) {
  // Only today's instances (custom due today, or any repetitive habit) can be "overdue".
  const relevantToday = targetDate === getTodayStr() || type === 'repetitive';
  if (!relevantToday) return false;
  if (status !== 'Not-Started' && status !== 'In-Progress') return false;

  const now = new Date();
  // Scheduled task: overdue once its assigned time has passed.
  if (assignedTime && assignedTime.includes(':')) {
    const [h, m] = assignedTime.split(':').map(n => parseInt(n, 10));
    const due = new Date();
    due.setHours(h, m, 0, 0);
    return now > due;
  }
  // Flexible task (no scheduled time): fall back to the end-of-day 6 PM rule.
  return now.getHours() >= 18;
}
