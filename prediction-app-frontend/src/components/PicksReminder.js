import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";

const ONE_HOUR_MS = 60 * 60 * 1000;

// Tells a signed-in player how many picks they still owe this gameweek, and
// when the next one locks. Shows nothing once they're up to date.
function PicksReminder({ matchweek }) {
  const [missing, setMissing] = useState([]);

  useEffect(() => {
    if (!matchweek) return;
    let cancelled = false;
    api
      .get(`/api/predictions/${matchweek}`)
      .then((res) => {
        if (cancelled) return;
        const picked = new Set((res.data.predictions || []).map((p) => p.fixtureId));
        setMissing(
          (res.data.deadlines || [])
            .filter((d) => !d.locked && !picked.has(d.fixtureId))
            .map((d) => new Date(d.kickoff).getTime() - ONE_HOUR_MS)
            .sort((a, b) => a - b)
        );
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [matchweek]);

  if (missing.length === 0) return null;

  const locks = new Date(missing[0]).toLocaleString("en-GB", {
    weekday: "short", hour: "2-digit", minute: "2-digit",
  });

  return (
    <div className="alert alert-warning d-flex justify-content-between align-items-center flex-wrap gap-2 mt-3">
      <span>
        <strong>
          {missing.length} GW{matchweek} pick{missing.length !== 1 ? "s" : ""} still to make.
        </strong>{" "}
        {missing.length !== 1 ? "The first locks" : "It locks"} {locks}.
      </span>
      <Link to={`/predictions/${matchweek}`} className="btn btn-primary btn-sm">
        Make picks
      </Link>
    </div>
  );
}

export default PicksReminder;
