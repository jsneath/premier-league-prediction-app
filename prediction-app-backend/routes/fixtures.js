const express = require("express");
const router = express.Router();
const rateLimit = require("express-rate-limit");
const verifyToken = require("../middleware/verifyToken");
const refreshFixtures = require("../utils/refreshFixtures");
const { getSeasonFixtures } = require("../utils/fixtureCache");
const { CURRENT_SEASON, seasonLabel } = require("../utils/season");

// Finished (FT, AET, PEN) or not going to be played as scheduled
const DONE_STATUSES = new Set(["FT", "AET", "PEN", "PST", "CANC", "ABD", "AWD", "WO"]);
const isDone = (f) => DONE_STATUSES.has(f.status?.short);

// GET /api/fixtures - Current season only, optionally by status or matchweek
router.get("/", async (req, res) => {
  try {
    let fixtures = await getSeasonFixtures();
    if (req.query.status) {
      fixtures = fixtures.filter((f) => f.status?.short === req.query.status);
    }
    if (req.query.matchweek) {
      const matchweek = parseInt(req.query.matchweek, 10);
      fixtures = fixtures.filter((f) => f.matchweek === matchweek);
    }
    res.json(fixtures);
  } catch (err) {
    console.error("Error fetching fixtures:", err.message);
    res.status(500).json({ msg: "Server error" });
  }
});

// GET /api/fixtures/current - Get the current/next matchweek number.
// ?withFixtures=1 also returns that week's fixtures, saving a second request.
router.get("/current", async (req, res) => {
  try {
    const fixtures = await getSeasonFixtures();

    // The earliest fixture still in play or to come; if the season is over,
    // the last matchweek.
    const active = fixtures.find((f) => !isDone(f));
    const matchweek = active
      ? active.matchweek
      : fixtures.reduce((max, f) => Math.max(max, f.matchweek || 1), 1);

    const body = {
      matchweek,
      season: CURRENT_SEASON,
      seasonLabel: seasonLabel(CURRENT_SEASON),
    };
    if (req.query.withFixtures) {
      body.fixtures = fixtures.filter((f) => f.matchweek === matchweek);
    }
    res.json(body);
  } catch (err) {
    console.error("Error getting current matchweek:", err.message);
    res.status(500).json({ msg: "Server error" });
  }
});

// GET /api/fixtures/upcoming - Unplayed fixtures across all matchweeks, sorted
// by date. ?limit=8 returns just the next 8.
router.get("/upcoming", async (req, res) => {
  try {
    const now = Date.now();
    const upcoming = (await getSeasonFixtures()).filter(
      (f) => !isDone(f) && new Date(f.date).getTime() > now
    );
    const limit = parseInt(req.query.limit, 10);
    res.json(limit > 0 ? upcoming.slice(0, limit) : upcoming);
  } catch (err) {
    console.error("Error fetching upcoming fixtures:", err.message);
    res.status(500).json({ msg: "Server error" });
  }
});

// Shared by everyone: each refresh spends one call of the daily API quota
const refreshLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 2,
  keyGenerator: () => "all",
  message: { message: "Fixtures were refreshed recently, please try again later" },
});

// POST /api/fixtures/refresh - Manual sync from API-Football (logged-in users only,
// so strangers can't burn the free API quota)
router.post("/refresh", verifyToken, refreshLimiter, async (req, res) => {
  try {
    const count = await refreshFixtures();
    res.json({ message: `Refreshed ${count} fixtures` });
  } catch (err) {
    console.error("Refresh error:", err.message);
    res.status(500).json({ msg: "Server error" });
  }
});

module.exports = router;
