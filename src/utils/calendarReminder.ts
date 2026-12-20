import type { NextWorkoutGuidance } from '../types';

function toIcsUtc(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${date.getUTCFullYear()}` +
    `${pad(date.getUTCMonth() + 1)}` +
    `${pad(date.getUTCDate())}T` +
    `${pad(date.getUTCHours())}` +
    `${pad(date.getUTCMinutes())}` +
    `${pad(date.getUTCSeconds())}Z`
  );
}

function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

export function buildWorkoutReminderIcs(
  guidance: NextWorkoutGuidance,
  minutesPerWorkout = 60
): string {
  const now = new Date();
  const dtStamp = toIcsUtc(now);

  const start = new Date(guidance.recommendedDateTimeIso);
  const end = new Date(start.getTime() + Math.max(30, minutesPerWorkout) * 60 * 1000);

  // Alarme do prazo limite às 09:00 do último dia seguro (dá o dia todo pra treinar)
  const deadlineRaw = new Date(guidance.deadlineDateTimeIso);
  const deadlineMorning = new Date(deadlineRaw);
  deadlineMorning.setHours(9, 0, 0, 0);
  if (deadlineMorning.getTime() <= start.getTime()) {
    deadlineMorning.setTime(deadlineRaw.getTime() - 3 * 60 * 60 * 1000);
  }
  const deadlineEnd = new Date(deadlineMorning.getTime() + 30 * 60 * 1000);

  const uidBase = `ironai-${start.getTime()}`;

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//IronAI//Treino PWA//PT-BR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uidBase}-ideal@ironai.app`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${toIcsUtc(start)}`,
    `DTEND:${toIcsUtc(end)}`,
    `SUMMARY:${escapeIcsText(`IronAI: ${guidance.nextWorkoutLabel}`)}`,
    `DESCRIPTION:${escapeIcsText(
      `Melhor horário sugerido pela IA. ${guidance.aiReason}\nPrazo limite sem perdas: ${guidance.deadlineLabel}`
    )}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'DESCRIPTION:Hora de se preparar para o treino no IronAI!',
    'TRIGGER:-PT30M',
    'END:VALARM',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'DESCRIPTION:Bora treinar! Abra o IronAI.',
    'TRIGGER:PT0M',
    'END:VALARM',
    'END:VEVENT',
    'BEGIN:VEVENT',
    `UID:${uidBase}-deadline@ironai.app`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${toIcsUtc(deadlineMorning)}`,
    `DTEND:${toIcsUtc(deadlineEnd)}`,
    `SUMMARY:${escapeIcsText('IronAI: Último dia pra não perder ganhos')}`,
    `DESCRIPTION:${escapeIcsText(
      `Treine hoje (${guidance.deadlineLabel}) para manter sua sequência, XP e resultados!`
    )}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'DESCRIPTION:Último dia para treinar sem perder sua sequência no IronAI!',
    'TRIGGER:PT0M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR'
  ];

  return `${lines.join('\r\n')}\r\n`;
}

export function downloadWorkoutReminderIcs(
  guidance: NextWorkoutGuidance,
  minutesPerWorkout = 60
): void {
  const ics = buildWorkoutReminderIcs(guidance, minutesPerWorkout);
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'ironai-proximo-treino.ics';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
