// Cairo's civil clock, including daylight-saving changes, is the world clock.
const cairoClock = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
});

export function cairoMinutes(date = new Date()) {
  const parts = Object.fromEntries(cairoClock.formatToParts(date).map(({ type, value }) => [type, value]));
  return Number(parts.hour) * 60 + Number(parts.minute) + Number(parts.second) / 60 + date.getUTCMilliseconds() / 60000;
}

// The art-directed sunrise and sunset are fixed at 06:00 and 18:00 Cairo time.
// The night retains soft moonlight so navigation remains readable.
const stops = [
  { minute: 0, sky: '#24374d', sun: '#a9bed9', hemi: '#b8c9da', ground: '#394b4b', sunPower: 0.65, hemiPower: 0.85, night: 1, elevation: 0.45 },
  { minute: 330, sky: '#24374d', sun: '#a9bed9', hemi: '#b8c9da', ground: '#394b4b', sunPower: 0.65, hemiPower: 0.85, night: 1, elevation: 0.45 },
  { minute: 360, sky: '#efb291', sun: '#ff966b', hemi: '#f6d3b6', ground: '#6e7067', sunPower: 1.25, hemiPower: 1.25, night: 0.55, elevation: 0.12 },
  { minute: 480, sky: '#a8cce4', sun: '#ffe5c4', hemi: '#f6f2e6', ground: '#798578', sunPower: 2.4, hemiPower: 1.8, night: 0, elevation: 0.65 },
  { minute: 720, sky: '#91c4e9', sun: '#fff2d9', hemi: '#f4f6f2', ground: '#78897a', sunPower: 2.5, hemiPower: 1.9, night: 0, elevation: 1 },
  { minute: 960, sky: '#a8cce4', sun: '#ffe5c4', hemi: '#f6f2e6', ground: '#798578', sunPower: 2.4, hemiPower: 1.8, night: 0, elevation: 0.65 },
  { minute: 1080, sky: '#efac89', sun: '#ff8e62', hemi: '#f6cdb2', ground: '#6e7067', sunPower: 1.25, hemiPower: 1.25, night: 0.55, elevation: 0.12 },
  { minute: 1110, sky: '#24374d', sun: '#a9bed9', hemi: '#b8c9da', ground: '#394b4b', sunPower: 0.65, hemiPower: 0.85, night: 1, elevation: 0.45 },
  { minute: 1440, sky: '#24374d', sun: '#a9bed9', hemi: '#b8c9da', ground: '#394b4b', sunPower: 0.65, hemiPower: 0.85, night: 1, elevation: 0.45 },
];

export function lightingAt(minutes) {
  const minute = ((minutes % 1440) + 1440) % 1440;
  let index = 0;
  while (index < stops.length - 2 && minute > stops[index + 1].minute) index++;
  const a = stops[index], b = stops[index + 1];
  const t = (minute - a.minute) / (b.minute - a.minute);
  return { a, b, t, minute };
}

export function normalizeMinutes(minutes) {
  return ((minutes % 1440) + 1440) % 1440;
}

// Preview runs at real speed, is local to this page, and never changes the
// real Cairo clock. Injecting now lets tests cover rollover and reset exactly.
export function createWorldClock(now = Date.now) {
  let preview = null;
  return {
    minutes() {
      const instant = now();
      return preview
        ? normalizeMinutes(preview.minutes + (instant - preview.startedAt) / 60000)
        : cairoMinutes(new Date(instant));
    },
    setPreview(minutes) {
      if (!Number.isFinite(minutes) || minutes < 0 || minutes >= 1440) throw new RangeError('Time must be between 00:00 and 23:59');
      preview = { minutes, startedAt: now() };
    },
    useCairo() { preview = null; },
    isPreview() { return preview !== null; },
  };
}

export function parseClockInput(value) {
  const match = /^(\d{2}):(\d{2})$/.exec(value);
  if (!match) return null;
  const hours = Number(match[1]), minutes = Number(match[2]);
  return hours < 24 && minutes < 60 ? hours * 60 + minutes : null;
}

export function clockInputValue(minutes) {
  const whole = Math.floor(normalizeMinutes(minutes));
  return `${String(Math.floor(whole / 60)).padStart(2, '0')}:${String(whole % 60).padStart(2, '0')}`;
}

export function formatClock(minutes) {
  const whole = Math.floor(normalizeMinutes(minutes));
  const hours = Math.floor(whole / 60), mins = whole % 60;
  return `${hours % 12 || 12}:${String(mins).padStart(2, '0')} ${hours < 12 ? 'AM' : 'PM'}`;
}

// Sun reaches the horizon at 06:00 and 18:00 Cairo time, every day.
export function celestialAt(minutes) {
  const minute=normalizeMinutes(minutes);
  const daytime=minute>=360 && minute<1080;
  const progress=daytime ? (minute-360)/720 : (minute>=1080 ? (minute-1080)/720 : (minute+360)/720);
  const angle=progress*Math.PI;
  return { daytime, x:-Math.cos(angle), y:Math.max(0,Math.sin(angle))*.95, z:-.35 };
}
