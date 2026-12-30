const Fixture = require("../models/Fixture");
const { CURRENT_SEASON } = require("./season");

// Fixtures only change when refreshFixtures runs, so serve the season from
// memory rather than asking MongoDB on every page view.
const TTL_MS = 60 * 1000;
const FIELDS = "id date status matchweek teams goals";

let cached = null; // { at, promise }

// Current-season fixtures in kickoff order. Treat the result as read-only.
function getSeasonFixtures() {
  if (cached && Date.now() - cached.at < TTL_MS) return cached.promise;

  const entry = {
    at: Date.now(),
    promise: Fixture.find({ "league.season": CURRENT_SEASON })
      .select(FIELDS)
      .sort({ date: 1 })
      .lean()
      .exec(),
  };
  cached = entry;
  // Never hold on to a failed read
  entry.promise.catch(() => {
    if (cached === entry) cached = null;
  });
  return entry.promise;
}

function clearFixtureCache() {
  cached = null;
}

module.exports = { getSeasonFixtures, clearFixtureCache };
