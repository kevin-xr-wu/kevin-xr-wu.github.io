// What you've chosen in the settings. They're kept apart from the save, so erasing your
// progress leaves them alone.

export const SETTINGS = ['shake', 'flash'];

// Whatever is damaged or was never chosen comes from `defaults`.
export function readSettings(text, defaults) {
  let found;
  try {
    found = JSON.parse(text);
  } catch {
    // The defaults will do.
  }
  return Object.fromEntries(SETTINGS.map((name) => [name, typeof found?.[name] === 'boolean' ? found[name] : defaults[name]]));
}
