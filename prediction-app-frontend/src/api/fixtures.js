import api from "./axios";

// The current gameweek is needed by several components at once, so they share
// one request instead of each making their own.
const CURRENT_TTL_MS = 60 * 1000;
let current = null; // { at, promise }

export function getCurrentGameweek() {
  if (current && Date.now() - current.at < CURRENT_TTL_MS) return current.promise;

  const entry = {
    at: Date.now(),
    promise: api.get("/api/fixtures/current?withFixtures=1").then((res) => {
      if (Array.isArray(res.data.fixtures)) {
        rememberWeek(res.data.matchweek, res.data.fixtures);
      }
      try {
        localStorage.setItem("currentGameweek", String(res.data.matchweek));
      } catch {}
      return res.data;
    }),
  };
  current = entry;
  entry.promise.catch(() => {
    if (current === entry) current = null;
  });
  return entry.promise;
}

// Last fixtures seen for a gameweek, so a page can show something straight
// away while the latest version loads (or the server wakes up).
const weekKey = (week) => `fixtures:gw${week}`;

function rememberWeek(week, fixtures) {
  try {
    localStorage.setItem(weekKey(week), JSON.stringify(fixtures));
  } catch {}
}

export function lastSeenGameweek() {
  try {
    return parseInt(localStorage.getItem("currentGameweek"), 10) || null;
  } catch {
    return null;
  }
}

export function lastSeenFixtures(week) {
  try {
    const list = JSON.parse(localStorage.getItem(weekKey(week)));
    return Array.isArray(list) && list.length > 0 ? list : null;
  } catch {
    return null;
  }
}

export function getWeekFixtures(week) {
  return api.get(`/api/fixtures?matchweek=${week}`).then((res) => {
    rememberWeek(week, res.data);
    return res.data;
  });
}
