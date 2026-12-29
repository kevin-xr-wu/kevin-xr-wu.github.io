// Seconds as a clock: 83 is 1:23. The speed test never runs out.
export function formatTime(seconds) {
  if (seconds === Infinity) return 'No limit';
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

export const capital = (text) => text[0].toUpperCase() + text.slice(1);

// An area's name in the middle of a sentence.
export const inWords = (area) => `the ${area.toLowerCase()}`;

// What a place on a floor is called: 'Forest, stage 2 of 5'.
export function placeName({ name, title, number, of, boss }) {
  if (title) return title;
  if (number) return `${name}, stage ${number} of ${of}`;
  return boss ? `${name}, the last clearing` : name;
}

const COMPASS = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'];

// Which way something lies, where down the map is south.
export const compass = (dx, dy) => COMPASS[(Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8];
