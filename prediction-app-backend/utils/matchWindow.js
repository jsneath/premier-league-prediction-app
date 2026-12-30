// Statuses that mean a match won't produce any (more) score updates
const SETTLED = new Set(["FT", "AET", "PEN", "PST", "CANC", "ABD", "AWD", "WO"]);
const WINDOW_MS = 3 * 60 * 60 * 1000;

// True while any match could be in play: from kickoff until it is marked
// finished, giving up after 3 hours in case the data never settles.
function matchInPlay(fixtures, now = Date.now()) {
  return fixtures.some((f) => {
    const since = now - new Date(f.date).getTime();
    return since >= 0 && since <= WINDOW_MS && !SETTLED.has(f.status?.short);
  });
}

module.exports = { matchInPlay };
