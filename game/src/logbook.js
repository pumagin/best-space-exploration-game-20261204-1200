// The discovery logbook: every find the survey writes down, with the mission clock
// at the moment it was found. The HUD shows the newest entries; the win screen
// reads the whole book back.

export function createLogbook() {
  return { entries: [] };
}

/** Format the mission clock as MM:SS. */
export function clockText(seconds) {
  const total = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return `${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`;
}

/** Add one line to the book. */
export function logFind(logbook, seconds, text) {
  logbook.entries.push({ at: clockText(seconds), text });
}

/** The newest `count` entries, oldest first. */
export function recentEntries(logbook, count) {
  return logbook.entries.slice(-count);
}
