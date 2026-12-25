// Seconds as a clock: 83 is 1:23. The speed test never runs out.
export function formatTime(seconds) {
  if (seconds === Infinity) return 'No limit';
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

export const capital = (text) => text[0].toUpperCase() + text.slice(1);
