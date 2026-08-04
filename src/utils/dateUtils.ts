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

export function isTaskOverdue(targetDate: string, status: string, type: string) {
  // If targetDate is today or it's a repetitive task being viewed today
  if ((targetDate === getTodayStr() || type === 'repetitive') && isPast6PM()) {
    return status === 'Not-Started' || status === 'In-Progress';
  }
  return false;
}
