const pad = (n) => String(n).padStart(2, '0');
const utc = (d) => `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00Z`;
const esc = (s) => String(s).replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n');

export function calendarEvent({ title, start, hours = 4, location, details }) {
  const s = new Date(start), e = new Date(s.getTime() + hours * 3600e3);
  return { title, s, e, location, details };
}
export function googleUrl(ev) {
  const q = new URLSearchParams({ action: 'TEMPLATE', text: ev.title, dates: `${utc(ev.s)}/${utc(ev.e)}`, details: ev.details || '', location: ev.location || '' });
  return `https://calendar.google.com/calendar/render?${q}`;
}
export function downloadIcs(ev, slug = 'wedding') {
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Wedding Invitation//EN', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
    `UID:${slug}-${utc(ev.s)}@invitation`, `DTSTAMP:${utc(new Date())}`, `DTSTART:${utc(ev.s)}`, `DTEND:${utc(ev.e)}`,
    `SUMMARY:${esc(ev.title)}`, `LOCATION:${esc(ev.location || '')}`, `DESCRIPTION:${esc(ev.details || '')}`,
    'BEGIN:VALARM', 'TRIGGER:-PT3H', 'ACTION:DISPLAY', 'DESCRIPTION:Wedding today', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
  a.download = `${slug}.ics`;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
