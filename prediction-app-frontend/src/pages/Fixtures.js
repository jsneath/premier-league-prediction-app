import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../api/axios";
import {
  getCurrentGameweek, getWeekFixtures, lastSeenFixtures, lastSeenGameweek,
} from "../api/fixtures";
import FlipScore from "../components/FlipScore";

function FixtureRow({ f }) {
  const ft = ["FT","AET","PEN"].includes(f.status?.short);
  const live = ["1H","HT","2H","ET","BT","P","LIVE"].includes(f.status?.short);
  return (
    <div className="fx-row">
      <div className="fx-team home">
        <span>{f.teams.home.name}</span>
        <img src={f.teams.home.logo} alt="" width="28" height="28" />
      </div>
      <div className="fx-center">
        {ft ? (
          <div className="fx-score">
            <FlipScore value={f.goals.home} /><span>–</span><FlipScore value={f.goals.away} />
          </div>
        ) : live ? (
          <div className="fx-live">
            <span className="fx-live-dot" />
            {f.goals.home ?? 0}–{f.goals.away ?? 0}
          </div>
        ) : (
          <>
            <div className="fx-vs">VS</div>
            <div className="fx-when">
              {new Date(f.date).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
              {" "}
              {new Date(f.date).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
            </div>
          </>
        )}
      </div>
      <div className="fx-team">
        <img src={f.teams.away.logo} alt="" width="28" height="28" />
        <span>{f.teams.away.name}</span>
      </div>
    </div>
  );
}

function Fixtures() {
  const [tab, setTab] = useState("matchweek");
  const [fixtures, setFixtures] = useState([]);
  const [upcomingFixtures, setUpcomingFixtures] = useState([]);
  const [currentWeek, setCurrentWeek] = useState(lastSeenGameweek);
  const [selectedWeek, setSelectedWeek] = useState(lastSeenGameweek);
  const [loading, setLoading] = useState(true);
  const [upcomingLoading, setUpcomingLoading] = useState(false);
  const [error, setError] = useState(null);
  const { user } = useAuth();

  useEffect(() => {
    const opened = lastSeenGameweek();
    getCurrentGameweek()
      .then((data) => {
        setCurrentWeek(data.matchweek);
        // Move to the new gameweek, unless they've already browsed elsewhere
        setSelectedWeek((w) => (w === null || w === opened ? data.matchweek : w));
      })
      .catch(() => {
        if (opened === null) { setError("Could not load fixtures"); setLoading(false); }
      });
  }, []);

  useEffect(() => {
    if (selectedWeek === null) return;
    let cancelled = false; // ignore replies for a week they've moved on from
    const seen = lastSeenFixtures(selectedWeek);
    setError(null);
    setFixtures(seen || []);
    setLoading(!seen);
    getWeekFixtures(selectedWeek)
      .then((data) => { if (!cancelled) { setFixtures(data); setLoading(false); } })
      .catch(() => {
        if (cancelled || seen) return;
        setError("Could not load fixtures"); setLoading(false);
      });
    return () => { cancelled = true; };
  }, [selectedWeek]);

  // Keep scores moving while a match is on and the page is visible
  const anyInPlay = fixtures.some((f) => {
    const since = Date.now() - new Date(f.date).getTime();
    return since >= 0 && since < 3 * 60 * 60 * 1000 && !["FT","AET","PEN","PST","CANC","ABD","AWD","WO"].includes(f.status?.short);
  });
  useEffect(() => {
    if (!anyInPlay) return;
    let cancelled = false;
    const id = setInterval(() => {
      if (document.visibilityState !== "visible") return;
      getWeekFixtures(selectedWeek)
        .then((data) => { if (!cancelled) setFixtures(data); })
        .catch(() => {});
    }, 2 * 60 * 1000);
    return () => { cancelled = true; clearInterval(id); };
  }, [anyInPlay, selectedWeek]);

  useEffect(() => {
    if (tab !== "upcoming") return;
    setUpcomingLoading(true);
    api.get("/api/fixtures/upcoming")
      .then((res) => { setUpcomingFixtures(res.data); setUpcomingLoading(false); })
      .catch(() => setUpcomingLoading(false));
  }, [tab]);

  // Group upcoming fixtures by matchweek
  const upcomingByWeek = upcomingFixtures.reduce((acc, f) => {
    const wk = f.matchweek;
    if (!acc[wk]) acc[wk] = [];
    acc[wk].push(f);
    return acc;
  }, {});
  const upcomingWeeks = Object.keys(upcomingByWeek).map(Number).sort((a, b) => a - b);

  const sorted = [...fixtures].sort((a, b) => new Date(a.date) - new Date(b.date));
  const hasOpen = sorted.some((f) => new Date(f.date).getTime() - Date.now() > 60 * 60 * 1000);
  const allFT = sorted.length > 0 && sorted.every((f) => ["FT","AET","PEN"].includes(f.status?.short));

  return (
    <div>
      {/* Tabs */}
      <ul className="nav nav-tabs mb-3">
        <li className="nav-item">
          <button className={`nav-link ${tab === "matchweek" ? "active" : ""}`} onClick={() => setTab("matchweek")}>
            By Matchweek
          </button>
        </li>
        <li className="nav-item">
          <button className={`nav-link ${tab === "upcoming" ? "active" : ""}`} onClick={() => setTab("upcoming")}>
            All Upcoming
          </button>
        </li>
      </ul>

      {tab === "matchweek" && (
        <>
          <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
            <h1 className="page-title mb-0">Matchweek {selectedWeek}</h1>
            <div className="d-flex align-items-center gap-2">
              <button className="btn btn-outline-secondary btn-sm" disabled={!selectedWeek || selectedWeek <= 1}
                onClick={() => setSelectedWeek((w) => w - 1)}>‹ Prev</button>
              {selectedWeek !== currentWeek && (
                <button className="btn btn-outline-primary btn-sm" onClick={() => setSelectedWeek(currentWeek)}>
                  Current
                </button>
              )}
              <button className="btn btn-outline-secondary btn-sm" disabled={!selectedWeek || selectedWeek >= 38}
                onClick={() => setSelectedWeek((w) => w + 1)}>Next ›</button>
            </div>
          </div>

          <div className="card">
            {loading ? (
              <div className="card-body text-center py-5"><div className="spinner-border" role="status" /></div>
            ) : error ? (
              <div className="card-body">
                <div className="alert alert-danger mb-0">{error}</div>
              </div>
            ) : sorted.length === 0 ? (
              <div className="card-body">
                <div className="alert alert-info mb-0">No fixtures for GW{selectedWeek} yet.</div>
              </div>
            ) : (
              <>
                <div className="card-header d-flex align-items-center justify-content-between gap-2 flex-wrap">
                  {allFT ? <span className="status-ft">All Finished</span>
                    : hasOpen ? <span className="status-upcoming">Upcoming</span>
                    : <span style={{ color: "var(--text-muted)", fontSize: "0.8rem" }}>Predictions Locked</span>}

                  <div className="d-flex gap-2 flex-wrap">
                    {hasOpen && user && (
                      <Link to={`/predictions/${selectedWeek}`} className="btn btn-primary btn-sm">
                        Make Predictions
                      </Link>
                    )}
                    {hasOpen && !user && (
                      <Link to="/login" className="btn btn-outline-primary btn-sm">Login to Predict</Link>
                    )}
                    {user && (
                      <Link to={`/gameweek/${selectedWeek}`} className="btn btn-outline-secondary btn-sm">
                        View Results
                      </Link>
                    )}
                  </div>
                </div>
                {!hasOpen && !allFT && (
                  <div className="px-3 pt-2">
                    <p className="text-muted small mb-0">
                      All predictions locked — kickoffs are within 1 hour.
                    </p>
                  </div>
                )}
                <div>
                  {sorted.map((f) => <FixtureRow key={f._id} f={f} />)}
                </div>
              </>
            )}
          </div>
        </>
      )}

      {tab === "upcoming" && (
        <>
          <h1 className="page-title mb-3">All Upcoming Fixtures</h1>
          {upcomingLoading ? (
            <div className="text-center py-5"><div className="spinner-border" role="status" /></div>
          ) : upcomingWeeks.length === 0 ? (
            <div className="alert alert-info">No upcoming fixtures found.</div>
          ) : (
            upcomingWeeks.map((wk) => {
              const wkFixtures = [...upcomingByWeek[wk]].sort((a, b) => new Date(a.date) - new Date(b.date));
              const wkHasOpen = wkFixtures.some((f) => new Date(f.date).getTime() - Date.now() > 60 * 60 * 1000);
              return (
                <div className="card mb-3" key={wk}>
                  <div className="card-header d-flex justify-content-between align-items-center">
                    <span className="fw-bold">GW{wk}</span>
                    <div className="d-flex gap-2">
                      {wkHasOpen && user && (
                        <Link to={`/predictions/${wk}`} className="btn btn-primary btn-sm">Predict</Link>
                      )}
                      {user && (
                        <Link to={`/gameweek/${wk}`} className="btn btn-outline-secondary btn-sm">Results</Link>
                      )}
                    </div>
                  </div>
                  <div>
                    {wkFixtures.map((f) => <FixtureRow key={f._id} f={f} />)}
                  </div>
                </div>
              );
            })
          )}
        </>
      )}
    </div>
  );
}

export default Fixtures;
