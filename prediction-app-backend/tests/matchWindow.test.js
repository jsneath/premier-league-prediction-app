// Pure-function tests for when scores are refreshed more often. No database.
const { matchInPlay } = require("../utils/matchWindow");

const NOW = Date.parse("2026-12-30T20:00:00Z");
const at = (minsAgo, short) => ({ date: new Date(NOW - minsAgo * 60000), status: { short } });

let fail = 0;
function check(name, actual, expected) {
  if (actual !== expected) fail++;
  console.log(`  ${actual === expected ? "PASS" : "FAIL"}  ${name}`);
}

check("second half counts as in play", matchInPlay([at(80, "2H")], NOW), true);
check("kicked off but still marked not started", matchInPlay([at(5, "NS")], NOW), true);
check("finished match does not", matchInPlay([at(115, "FT")], NOW), false);
check("future match does not", matchInPlay([at(-30, "NS")], NOW), false);
check("postponed match does not", matchInPlay([at(30, "PST")], NOW), false);
check("gives up after 3 hours", matchInPlay([at(200, "2H")], NOW), false);
check("no fixtures", matchInPlay([], NOW), false);

process.exit(fail === 0 ? 0 : 1);
