import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Check, ExternalLink, Eye, Flame, GripVertical, RefreshCw, Scissors, Share2, Sparkles, X, ZoomOut } from "lucide-react";
import { games, sequenceFallback, oddityFallback, MYSTERIES } from "./data";
import { dayNumber, loadDaily, prevKey, rngFor, shuffled, todayKey } from "./museumApi";

/* ───────────────────────── helpers ───────────────────────── */

const pad = n => String(n).padStart(2, "0");
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const formatCountdown = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`; };
const msToMidnight = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1) - n; };
const brief = o => ({ title: o.title, date: o.date, url: o.url, image: o.image, artist: o.artist, note: o.medium || o.culture || "", accessionNumber: o.accessionNumber || "", credit: o.credit || "", department: o.department || "", dimensions: o.dimensions || "" });
const padSequence = found => {
  if (found.length >= 4) return found.slice(0, 4);
  const used = new Set(found.map(f => f.era));
  return [...found, ...sequenceFallback.filter(f => !used.has(f.era))].slice(0, 4);
};

const STORE = "dc:progress:v3";
const readStore = () => {
  try {
    const current = localStorage.getItem(STORE);
    if (current) return JSON.parse(current) || {};
    const legacy = JSON.parse(localStorage.getItem("dc:progress:v2") || "{}");
    return { ...legacy, history: legacy.date && legacy.results ? { [legacy.date]: legacy.results } : {} };
  } catch { return {}; }
};

function useProgress(today) {
  const [state, setState] = useState(() => {
    const s = readStore();
    return { results: s.date === today ? s.results || {} : {}, history: s.history || {}, streak: s.streak || 0, last: s.last || null, best: s.best || 0 };
  });
  const record = useCallback((id, score, info) => {
    setState(prev => {
      if (prev.results[id]) return prev;
      let { streak, last, best } = prev;
      if (last !== today) { streak = last === prevKey(today) ? streak + 1 : 1; last = today; }
      best = Math.max(best, streak);
      const nextResults = { ...prev.results, [id]: { score, info } };
      const history = { ...(prev.history || {}), [today]: nextResults };
      const trimmedHistory = Object.fromEntries(Object.entries(history).sort(([a], [b]) => a.localeCompare(b)).slice(-120));
      const next = { ...prev, results: nextResults, history: trimmedHistory, streak, last, best };
      try { localStorage.setItem(STORE, JSON.stringify({ ...next, date: today })); } catch { /* ignore */ }
      return next;
    });
  }, [today]);
  const streakNow = state.last === today || state.last === prevKey(today) ? state.streak : 0;
  return { state, record, streakNow };
}

function useCountdown() {
  const [ms, setMs] = useState(msToMidnight);
  useEffect(() => {
    const id = setInterval(() => { const left = msToMidnight(); setMs(left); if (left > 86399000) window.location.reload(); }, 1000);
    return () => clearInterval(id);
  }, []);
  return ms;
}

function useTilt(max = 8) {
  const ref = useRef(null);
  const handlers = {
    onPointerMove: e => {
      const el = ref.current; if (!el || e.pointerType === "touch") return;
      const r = el.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width; const y = (e.clientY - r.top) / r.height;
      el.style.setProperty("--rx", `${(0.5 - y) * max}deg`); el.style.setProperty("--ry", `${(x - 0.5) * max}deg`);
      el.style.setProperty("--gx", `${x * 100}%`); el.style.setProperty("--gy", `${y * 100}%`);
    },
    onPointerLeave: () => { const el = ref.current; if (!el) return; el.style.setProperty("--rx", "0deg"); el.style.setProperty("--ry", "0deg"); }
  };
  return { ref, handlers };
}

function useMagnet(strength = 14) {
  const ref = useRef(null);
  const handlers = {
    onPointerMove: e => { const el = ref.current; if (!el || e.pointerType === "touch") return; const r = el.getBoundingClientRect(); el.style.setProperty("--tx", `${((e.clientX - r.left) / r.width - 0.5) * strength}px`); el.style.setProperty("--ty", `${((e.clientY - r.top) / r.height - 0.5) * strength}px`); },
    onPointerLeave: () => { const el = ref.current; if (!el) return; el.style.setProperty("--tx", "0px"); el.style.setProperty("--ty", "0px"); }
  };
  return { ref, handlers };
}

/* ───────────────────────── shared pieces ───────────────────────── */

function ArtworkInner({ src, alt = "", className = "", style, eager = false, onLoad }) {
  const [status, setStatus] = useState("loading");
  if (!src || status === "error") return <div className={`art-fallback ${className}`} style={style} role="img" aria-label="Image unavailable"><span>◌</span></div>;
  return <img className={`art ${status} ${className}`} style={style} src={src} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" onLoad={e => { setStatus("ready"); onLoad?.(e); }} onError={() => setStatus("error")} />;
}
const Artwork = props => <ArtworkInner key={props.src || "none"} {...props} />;

function Header({ onHome, streak }) {
  return <header className="topbar">
    <button className="wordmark" onClick={onHome} aria-label="The Daily Collection home"><span className="mark" aria-hidden="true"><i /></span><span className="wm-text">The Daily Collection</span></button>
    <div className="top-right">
      <span className="top-date">{new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</span>
      <span className={`pill streak ${streak ? "lit" : ""}`} title="Daily streak"><Flame size={14} />{streak}<em>day streak</em></span>
    </div>
  </header>;
}

function GameShell({ game, results, onBack, onJump, children }) {
  return <main className="play" key={game.id}>
    <div className="play-top">
      <button className="back" onClick={onBack}><ArrowLeft size={16} /> Collection</button>
      <nav className="steps" aria-label="Games">{games.map(g => <button key={g.id} className={`step ${g.id === game.id ? "on" : ""} ${results[g.id] ? "done" : ""}`} onClick={() => onJump(g.id)} aria-label={g.name} title={g.name}>{results[g.id] ? <Check size={13} /> : <span className="step-mark" />}</button>)}</nav>
    </div>
    <div className="play-head rise"><span className="eyebrow">{game.type}</span><h1>{game.name}</h1><p>{game.description}</p></div>
    {children}
  </main>;
}

const Loader = ({ text = "Opening today's approved collection…" }) => <div className="panel loader"><span className="spinner" /><p>{text}</p></div>;

function Feedback({ tone, title, text }) { return <div className={`feedback ${tone}`} role="status"><strong>{title}</strong>{text && <span>{text}</span>}</div>; }

/* ───────────────────────── home ───────────────────────── */

function GameCard({ game, index, image, result, loading, onPlay }) {
  const tilt = useTilt(7);
  return <button ref={tilt.ref} {...tilt.handlers} className={`game-card rise ${result ? "done" : ""}`} style={{ "--i": index + 3 }} onClick={() => onPlay(game.id)}>
    <span className="gc-media">
      {image?.image ? <Artwork src={image.image} alt="" className="gc-img" /> : <span className={`gc-skel ${loading ? "pulse" : ""}`}>{game.glyph}</span>}
      <span className="gc-glare" />
      {result && <span className="gc-score"><Check size={13} /> {result.score}</span>}
    </span>
    <span className="gc-body">
      <span className="gc-type">{game.type} · {game.time}</span>
      <strong>{game.name}</strong>
      <span className="gc-desc">{game.description}</span>
      <span className="gc-cta">{result ? "Review" : "Play"} <ArrowRight size={15} /></span>
    </span>
  </button>;
}

function Home({ onPlay, results, art, loading, failed, onRetry, stats }) {
  const hero = art.hero || art.sequence?.find(i => i.image) || null;
  const done = games.filter(g => results[g.id]).length;
  const next = games.find(g => !results[g.id]);
  const images = { sequence: art.sequence?.find(i => i.image), provenance: art.mystery?.item, oddity: art.oddity?.items?.[0], focus: art.focus?.target, label: art.label?.target };
  const tilt = useTilt(9);
  const magnet = useMagnet();
  const missing = !loading && failed.length > 0;


  return <main className="home">
    <section className="hero">
      <div className="hero-copy">
        <span className="eyebrow rise" style={{ "--i": 0 }}>{new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</span>
        <h1 className="rise" style={{ "--i": 1 }}>Look closer.<br /><em>Find the story.</em></h1>
        <p className="hero-sub rise" style={{ "--i": 2 }}>A few small encounters with art, objects, and the stories they carry.</p>
        <div className="hero-actions rise" style={{ "--i": 3 }}>
          <button ref={magnet.ref} {...magnet.handlers} className="cta" onClick={() => onPlay((next || games[0]).id)}>
            {done === 0 ? "Start today's rounds" : done === games.length ? "Review today's rounds" : `Continue · ${next.name}`}<ArrowRight size={18} />
          </button>
          <span className="hero-meta">A new collection every day</span>
        </div>
      </div>
      <div className="hero-art rise" style={{ "--i": 2 }} ref={tilt.ref} {...tilt.handlers}>
        <div className="hero-frame">
          {hero?.image ? <Artwork src={hero.image} alt={hero.title} eager className="hero-img" /> : <div className="hero-skel"><span className="spinner" />{loading ? "Loading today's collection…" : "Today's object awaits"}</div>}
          <span className="frame-glare" />
        </div>
        <span className="hero-tag"><i />Object of the day</span>
        <div className="hero-cap"><strong>{hero?.title || "From the collection"}</strong><span>{[hero?.artist, hero?.date].filter(Boolean).join(" · ") || "The Metropolitan Museum of Art"}</span></div>
      </div>
    </section>

    <section className="games" id="collection">
      <div className="section-head"><h2>Today's collection</h2><span>Tap a card to play</span></div>
      {missing && <div className="notice"><span>Today's approved puzzle file is unavailable. Some rounds may be unavailable until a reviewed daily file is published.</span><button onClick={onRetry}><RefreshCw size={14} /> Retry</button></div>}
      <div className="game-grid">{games.map((g, i) => <GameCard key={g.id} game={g} index={i} image={images[g.id]} result={results[g.id]} loading={loading} onPlay={onPlay} />)}</div>
    </section>

    <section className="progress-strip">
      <div><strong>{stats.playedDays}</strong><span>days played</span></div>
      <div><strong>{stats.rounds}</strong><span>rounds completed</span></div>
      <div><strong>{stats.averageScore || "—"}</strong><span>average score</span></div>
      <div><strong>{stats.best}</strong><span>best streak</span></div>
    </section>
    <section className="history-strip" aria-label="Recent play history">
      <div className="section-head"><h2>Your recent history</h2><span>Last 14 days · saved in this browser</span></div>
      <div className="history-grid">{stats.recentDays.map(day => <div key={day.key} className={`history-day ${day.count ? "played" : ""}`} title={`${day.key}: ${day.count} rounds, ${day.score} points`}>
        <span>{day.label}</span><strong>{day.count ? day.score : "·"}</strong><em>{day.count ? `${day.count}/5` : "—"}</em>
      </div>)}</div>
    </section>

    <footer className="footer">
      <div><span className="footer-note">Made for museum people.</span><small>Images and records from The Metropolitan Museum of Art Open Access program.</small></div>
      <a className="lab-link" href="https://www.livingarchivelabs.com/" target="_blank" rel="noreferrer" aria-label="Living Archive Labs website"><img
        src={`${import.meta.env.BASE_URL}living-archive-labs-logo.png`}
        alt="Living Archive Labs"
      /></a>
    </footer>
  </main>;
}

/* ───────────────────────── game 1: Accession Order ───────────────────────── */

function Sequence({ objects, seed, onFinish }) {
  const sortedIds = useMemo(() => [...objects].sort((a, b) => a.year - b.year).map(o => o.id), [objects]);
  const [items, setItems] = useState(() => { const order = shuffled(objects, rngFor(`${seed}:order`)); return order.every((o, i) => o.id === sortedIds[i]) ? [...order].reverse() : order; });
  const [attempts, setAttempts] = useState(0);
  const [marks, setMarks] = useState({});
  const [status, setStatus] = useState("playing");
  const [note, setNote] = useState("");
  const [dragFrom, setDragFrom] = useState(null);
  const playing = status === "playing";

  const reorder = (from, to) => { if (from === to || to < 0 || to >= items.length) return; setItems(old => { const next = [...old]; const [m] = next.splice(from, 1); next.splice(to, 0, m); return next; }); setMarks({}); };
  const check = () => {
    const flags = items.map((o, i) => o.id === sortedIds[i]);
    const good = flags.filter(Boolean).length;
    const tries = attempts + 1;
    setAttempts(tries);
    const objectsInfo = [...objects].sort((a, b) => a.year - b.year).map(brief);
    if (good === items.length) {
      setStatus("won"); setMarks(Object.fromEntries(items.map(o => [o.id, true])));
      onFinish(Math.max(40, 100 - 25 * (tries - 1)), { headline: tries === 1 ? "First-try chronology." : "Chronology restored.", text: `Solved in ${tries} ${tries === 1 ? "attempt" : "attempts"}.`, objects: objectsInfo });
    } else if (tries >= 3) {
      setStatus("lost"); setItems([...items].sort((a, b) => a.year - b.year));
      onFinish(Math.max(10, good * 10), { headline: "Out of attempts.", text: `You placed ${good} of ${items.length} correctly. Here is the true order.`, objects: objectsInfo });
    } else {
      setMarks(Object.fromEntries(items.map((o, i) => [o.id, flags[i]])));
      setNote(`${good} of ${items.length} in the right place. ${3 - tries} ${3 - tries === 1 ? "try" : "tries"} left.`);
    }
  };

  return <div className="panel rise" style={{ "--i": 1 }}>
    <div className="rail-label"><ArrowUp size={14} /> Oldest</div>
    <ol className="timeline">{items.map((o, i) => {
      const ok = marks[o.id];
      return <li key={o.id} data-index={i} className={`tl-row ${dragFrom === i ? "dragging" : ""} ${ok === true ? "ok" : ok === false ? "no" : ""}`} draggable={playing}
        onDragStart={e => { setDragFrom(i); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", String(i)); }}
        onDragOver={e => { e.preventDefault(); if (dragFrom === null || dragFrom === i) return; reorder(dragFrom, i); setDragFrom(i); }}
        onDragEnd={() => setDragFrom(null)}>
        <span className="tl-grip" onPointerDown={e => { if (!playing) return; e.preventDefault(); e.currentTarget.setPointerCapture?.(e.pointerId); setDragFrom(i); }} onPointerMove={e => { if (!playing || dragFrom === null) return; const under = document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-index]"); if (under) { const to = Number(under.dataset.index); if (Number.isInteger(to) && to !== dragFrom) { reorder(dragFrom, to); setDragFrom(to); } } }} onPointerUp={() => setDragFrom(null)} onPointerCancel={() => setDragFrom(null)}><GripVertical size={18} /></span>
        <span className="tl-thumb"><Artwork src={o.image} alt={o.title} /></span>
        <span className="tl-copy"><strong>{o.title}</strong><em>{o.culture || o.department || o.medium}</em></span>
        <span className={`tl-date ${!playing || ok ? "show" : ""}`}>{!playing || ok ? o.date : "· · ·"}</span>
        {playing && <span className="tl-move"><button aria-label="Move earlier" disabled={i === 0} onClick={() => reorder(i, i - 1)}><ArrowUp size={16} /></button><button aria-label="Move later" disabled={i === items.length - 1} onClick={() => reorder(i, i + 1)}><ArrowDown size={16} /></button></span>}
      </li>;
    })}</ol>
    <div className="rail-label"><ArrowDown size={14} /> Newest</div>
    {note && playing && <Feedback tone="warn" title="Not quite." text={note} />}
    {status === "won" && <Feedback tone="good" title="Perfect chronology." text="Every object is in its historical place." />}
    {status === "lost" && <Feedback tone="bad" title="Out of attempts." text="The true order is shown above." />}
    <div className="actions"><span className="hint">Drag to reorder, or use the arrows · attempt {Math.min(attempts + (playing ? 1 : 0), 3)} of 3</span>{playing && <button className="btn primary" onClick={check}>Check order <ArrowRight size={16} /></button>}</div>
  </div>;
}

/* ───────────────────────── game 2: Provenance ───────────────────────── */

function Provenance({ puzzle, onFinish }) {
  const [clues, setClues] = useState(1);
  const [sel, setSel] = useState("");
  const [wrong, setWrong] = useState([]);
  const [status, setStatus] = useState("playing");
  const playing = status === "playing";
  const blur = playing ? [22, 10, 3][clues - 1] : 0;
  const info = (headline, text) => ({ headline, text, objects: puzzle.item ? [brief(puzzle.item)] : [] });

  const submit = () => {
    if (!sel) return;
    if (sel === puzzle.answer) {
      const score = Math.max(10, 100 - 20 * (clues - 1) - 15 * wrong.length);
      setStatus("won"); onFinish(score, info(`It's a ${puzzle.answer.toLowerCase()}.`, puzzle.detail)); return;
    }
    const w = [...wrong, sel]; setWrong(w); setSel("");
    if (w.length >= 3) { setStatus("lost"); onFinish(10, info(`It was a ${puzzle.answer.toLowerCase()}.`, puzzle.detail)); }
  };

  return <div className="panel rise" style={{ "--i": 1 }}>
    <div className="prov">
      <div className="prov-media">
        {puzzle.item?.image ? <Artwork src={puzzle.item.image} alt={playing ? "A mystery object, partly blurred" : puzzle.item.title} className="prov-img" style={{ filter: `blur(${blur}px)`, transform: `scale(${playing ? 1.06 : 1})` }} /> : <span className="prov-glyph">⌖</span>}
        {playing && <span className="prov-badge">Focus {clues}/3</span>}
        {!playing && puzzle.item && <span className="prov-cap">{puzzle.item.title}{puzzle.item.date ? ` · ${puzzle.item.date}` : ""}</span>}
      </div>
      <div className="clues">
        <div className="clues-head"><strong>What am I?</strong><span>{clues} of 3 clues</span></div>
        {puzzle.clues.slice(0, playing ? clues : 3).map((c, i) => <div className="clue" key={i} style={{ "--i": 0 }}><b>{i + 1}</b><p>{c}</p></div>)}
        {playing && clues < 3 && <button className="link" onClick={() => setClues(c => c + 1)}><Eye size={15} /> Reveal clue {clues + 1} <em>−20 pts</em></button>}
      </div>
    </div>
    <div className="answers">
      {puzzle.choices.map(c => <button key={c} disabled={!playing || wrong.includes(c)} className={`choice ${sel === c ? "sel" : ""} ${wrong.includes(c) ? "struck" : ""} ${!playing && c === puzzle.answer ? "right" : ""}`} onClick={() => setSel(c)}>{c}</button>)}
    </div>
    {wrong.length > 0 && playing && <Feedback tone="warn" title="Not that one." text={`${3 - wrong.length} ${3 - wrong.length === 1 ? "guess" : "guesses"} left (−15 pts each miss).`} />}
    {status === "won" && <Feedback tone="good" title="Identified!" text={puzzle.detail} />}
    {status === "lost" && <Feedback tone="bad" title={`It was ${puzzle.answer.toLowerCase()}.`} text={puzzle.detail} />}
    <div className="actions"><span className="hint">{sel ? "One selected" : "Choose your identification"}</span>{playing && <button className="btn primary" disabled={!sel} onClick={submit}>Identify <ArrowRight size={16} /></button>}</div>
  </div>;
}

/* ───────────────────────── game 3: Deaccession ───────────────────────── */

function Oddity({ puzzle, onFinish }) {
  const [sel, setSel] = useState(null);
  const [wrong, setWrong] = useState([]);
  const [labels, setLabels] = useState(false);
  const [status, setStatus] = useState("playing");
  const playing = status === "playing";
  const odd = puzzle.items.find(i => i.id === puzzle.oddId);
  const info = headline => ({ headline, text: `Three objects are ${puzzle.commonLabel}. The odd one out is ${odd.title}: ${odd.medium || puzzle.oddLabel}.`, objects: puzzle.items.map(brief) });

  const cut = () => {
    if (!sel) return;
    if (sel === puzzle.oddId) { setStatus("won"); onFinish(Math.max(10, 100 - (labels ? 30 : 0) - 35 * wrong.length), info("Clean cut.")); return; }
    const w = [...wrong, sel]; setWrong(w); setSel(null);
    if (w.length >= 2) { setStatus("lost"); onFinish(10, info("Wrong cut.")); }
  };

  return <div className="panel rise" style={{ "--i": 1 }}>
    <div className="clues-head"><strong>Which object has a different story?</strong><span>{2 - wrong.length} cuts left</span></div>
    <div className="odd-grid">{puzzle.items.map(o => {
      const gone = wrong.includes(o.id);
      const showLabel = labels || !playing || gone;
      return <button key={o.id} disabled={!playing || gone} className={`odd-card ${sel === o.id ? "sel" : ""} ${gone ? "kept" : ""} ${!playing && o.id === puzzle.oddId ? "odd" : ""} ${!playing && o.id !== puzzle.oddId ? "dim" : ""}`} onClick={() => setSel(o.id)}>
        <span className="odd-media"><Artwork src={o.image} alt={o.title} />{sel === o.id && <span className="odd-scissors"><Scissors size={18} /></span>}</span>
        <span className="odd-title">{o.title}</span>
        <span className={`odd-label ${showLabel ? "show" : ""}`}><b>{o.medium || "Medium unrecorded"}</b>{[o.culture, o.date].filter(Boolean).join(" · ")}</span>
      </button>;
    })}</div>
    {wrong.length > 0 && playing && <Feedback tone="warn" title="That one belongs." text={`It matches the group: see its label. ${2 - wrong.length} cut left.`} />}
    {status === "won" && <Feedback tone="good" title="Clean cut." text={`Three are ${puzzle.commonLabel}. ${odd.title} is ${odd.medium || puzzle.oddLabel}.`} />}
    {status === "lost" && <Feedback tone="bad" title="Wrong cut." text={`The odd one was ${odd.title} (${odd.medium || puzzle.oddLabel}).`} />}
    <div className="actions">
      {playing ? <button className={`btn ghost ${labels ? "active" : ""}`} onClick={() => setLabels(true)} disabled={labels}><Eye size={16} /> {labels ? "Labels open" : "Read the object labels · −30 pts"}</button> : <span className="hint">Labels open</span>}
      {playing && <button className="btn primary" disabled={!sel} onClick={cut}>Deaccession <Scissors size={16} /></button>}
    </div>
  </div>;
}

/* ───────────────────────── game 4: Condition Report ───────────────────────── */

const SCALES = [4.5, 2.8, 1.7, 1];
const VIEW_LABELS = ["Detail A · highest magnification", "Detail B", "Wider view", "Full view"];

function Focus({ puzzle, onRetry, onFinish }) {
  const [stage, setStage] = useState(0);
  const [sel, setSel] = useState("");
  const [wrong, setWrong] = useState([]);
  const [status, setStatus] = useState("playing");
  const [ratio, setRatio] = useState(1.33);
  const [origin, setOrigin] = useState(null);
  if (!puzzle) return <div className="panel loader"><p>Today's painting isn't in the published puzzle set.</p><button className="btn primary" onClick={onRetry}><RefreshCw size={16} /> Try again</button></div>;
  const { target } = puzzle;
  const playing = status === "playing";
  const view = playing ? stage : 3;
  const ox = origin?.x ?? puzzle.fx; const oy = origin?.y ?? puzzle.fy;
  const info = headline => ({ headline, text: `${target.title}${target.artist ? ` by ${target.artist}` : ""}, ${target.date}.`, objects: [brief(target)] });
  const move = e => {
    if (!playing || stage >= 3) return;
    const r = e.currentTarget.getBoundingClientRect();
    setOrigin({ x: clamp(puzzle.fx + ((e.clientX - r.left) / r.width - 0.5) * 36, 8, 92), y: clamp(puzzle.fy + ((e.clientY - r.top) / r.height - 0.5) * 36, 8, 92) });
  };
  const submit = () => {
    if (!sel) return;
    if (sel === target.title) { setStatus("won"); onFinish(Math.max(10, 100 - 22 * stage - 15 * wrong.length), info("Beautifully observed.")); return; }
    const w = [...wrong, sel]; setWrong(w); setSel("");
    if (w.length >= 3) { setStatus("lost"); onFinish(10, info("Not this time.")); }
  };

  return <div className="panel rise" style={{ "--i": 1 }}>
    <div className="clues-head"><strong>Can you recognize the whole?</strong><span>{playing ? `Zoom ${stage + 1}/4` : "Full view"}</span></div>
    <p className="sub">Move your cursor over the detail to scan it. Widen the view only when you need to.</p>
    <div className="loupe" onPointerMove={move} onPointerLeave={() => setOrigin(null)} style={{ width: `min(100%, ${Math.round(500 * ratio)}px)`, aspectRatio: String(ratio) }}>
      <Artwork src={target.imageLarge || target.image} alt={playing ? "A magnified detail of a painting" : target.title} className="loupe-img" style={{ transform: `scale(${SCALES[view]})`, transformOrigin: `${ox}% ${oy}%` }} onLoad={e => setRatio(clamp(e.target.naturalWidth / e.target.naturalHeight, 0.6, 1.9))} />
      <i className="c tl" /><i className="c tr" /><i className="c bl" /><i className="c br" />
      {playing && <span className="loupe-cross" />}
      <span className="loupe-label">{VIEW_LABELS[view]}</span>
    </div>
    <div className="actions tight">
      {playing ? <button className="btn ghost" disabled={stage >= 3} onClick={() => { setStage(s => Math.min(3, s + 1)); setOrigin(null); }}><ZoomOut size={16} /> Widen the view <em>−22 pts</em></button> : <span />}
      <span className="hint">{playing ? `${3 - stage} wider views left` : ""}</span>
    </div>
    <div className="answers two">{puzzle.options.map(o => <button key={o} disabled={!playing || wrong.includes(o)} className={`choice ${sel === o ? "sel" : ""} ${wrong.includes(o) ? "struck" : ""} ${!playing && o === target.title ? "right" : ""}`} onClick={() => setSel(o)}>{o}</button>)}</div>
    {wrong.length > 0 && playing && <Feedback tone="warn" title="Not that one." text={`${3 - wrong.length} ${3 - wrong.length === 1 ? "guess" : "guesses"} left (−15 pts each miss).`} />}
    {status === "won" && <Feedback tone="good" title="Beautifully observed." text={`${target.title}${target.artist ? `, ${target.artist}` : ""}.`} />}
    {status === "lost" && <Feedback tone="bad" title="Not this time." text={`It was ${target.title}${target.artist ? ` by ${target.artist}` : ""}.`} />}
    <div className="actions"><span className="hint">{sel ? "One selected" : "Identify the painting"}</span>{playing && <button className="btn primary" disabled={!sel} onClick={submit}>Identify <ArrowRight size={16} /></button>}</div>
  </div>;
}


/* ───────────────────────── game 5: Fix the Label ───────────────────────── */
function LabelGame({ puzzle, onFinish }) {
  const [selected, setSelected] = useState("");
  const [status, setStatus] = useState("playing");
  const [wrong, setWrong] = useState([]);
  const playing = status === "playing";
  const submit = () => {
    if (!selected) return;
    if (selected === puzzle.correct) {
      setStatus("won");
      onFinish(Math.max(10, 100 - wrong.length * 25), { headline: "Record verified.", text: puzzle.explanation, objects: [brief(puzzle.target)] });
    } else {
      const next = [...wrong, selected]; setWrong(next); setSelected("");
      if (next.length >= 3) { setStatus("lost"); onFinish(10, { headline: "The record remains unresolved.", text: puzzle.explanation, objects: [brief(puzzle.target)] }); }
    }
  };
  return <div className="panel rise" style={{ "--i": 1 }}>
    <div className="label-record">
      <div className="label-record-head"><span className="eyebrow">Collection record · {puzzle.field === "department" ? "Department to verify" : puzzle.target.department || "Department not listed"}</span><strong>{puzzle.target.title}</strong></div>
      <div className="label-record-grid">
        <span>Date</span><b>{puzzle.field === "date" ? "Needs verification" : puzzle.target.date || "Not recorded"}</b>
        <span>Medium</span><b>{puzzle.field === "medium" ? "Needs verification" : puzzle.target.medium || "Not recorded"}</b>
        <span>Department</span><b>{puzzle.field === "department" ? "Needs verification" : puzzle.target.department || "Not recorded"}</b>
        <span>Artist / maker</span><b>{puzzle.field === "artist" ? "Needs verification" : puzzle.target.artist || "Not recorded"}</b>
        <span>Accession no.</span><b>{puzzle.target.accessionNumber || "Not supplied"}</b>
      </div>
    </div>
    <div className="clues-head"><strong>{puzzle.prompt}</strong><span>{wrong.length}/3 errors</span></div>
    <div className="answers two">{puzzle.options.map(option => <button key={option} disabled={!playing || wrong.includes(option)} className={`choice ${selected === option ? "sel" : ""} ${wrong.includes(option) ? "struck" : ""} ${!playing && option === puzzle.correct ? "right" : ""}`} onClick={() => setSelected(option)}>{option}</button>)}</div>
    {wrong.length > 0 && playing && <Feedback tone="warn" title="That value doesn't match." text={`${3 - wrong.length} attempts remain.`} />}
    {status === "won" && <Feedback tone="good" title="Correct catalogue value." text={puzzle.explanation} />}
    {status === "lost" && <Feedback tone="bad" title="The record says otherwise." text={puzzle.explanation} />}
    <div className="actions"><span className="hint">Choose the value documented by the museum.</span>{playing && <button className="btn primary" disabled={!selected} onClick={submit}>Verify record <ArrowRight size={16} /></button>}</div>
  </div>;
}

/* ───────────────────────── results ───────────────────────── */

function Finished({ result, nextGame, allDone, onNext, onHome, onShare }) {
  const { score, info } = result;
  return <div className="panel finished rise" style={{ "--i": 1 }}>
    <div className="ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle className="ring-bg" cx="60" cy="60" r="52" /><circle className="ring-fg" cx="60" cy="60" r="52" pathLength="100" style={{ "--p": score }} /></svg><b>{score}</b><span>/ 100</span></div>
    <div className="finished-copy">
      <h2>{info?.headline || "Entry accessioned."}</h2>
      {info?.text && <p>{info.text}</p>}
      {info?.objects?.length > 0 && <ul className="obj-list">{info.objects.map((o, i) => <li key={i}>
        <span className="obj-thumb"><Artwork src={o.image} alt="" /></span>
        <span className="obj-copy"><strong>{o.title}</strong><em>{[o.artist, o.date, o.note, o.department, o.accessionNumber ? `Acc. ${o.accessionNumber}` : ""].filter(Boolean).join(" · ")}</em></span>
        {o.url && <a href={o.url} target="_blank" rel="noreferrer" aria-label={`Open ${o.title} on The Met`}><ExternalLink size={15} /></a>}
        {(o.credit || o.dimensions) && <details className="obj-metadata"><summary>Record details</summary><span>{[o.dimensions, o.credit].filter(Boolean).join(" · ")}</span></details>}
      </li>)}</ul>}
      <div className="finished-actions">
        {nextGame ? <button className="btn primary" onClick={onNext}>Next: {nextGame.name} <ArrowRight size={16} /></button> : <button className="btn primary" onClick={onShare}><Share2 size={16} /> Share result</button>}
        <button className="btn ghost" onClick={onHome}>Back to collection</button>
        {allDone && nextGame && <button className="btn ghost" onClick={onShare}><Share2 size={16} /> Share</button>}
      </div>
    </div>
  </div>;
}

function Congrats({ game, score, nextGame, onClose, onNext }) {
  const [shown, setShown] = useState(0);
  useEffect(() => { let raf; const t0 = performance.now(); const tick = t => { const p = Math.min(1, (t - t0) / 900); setShown(Math.round(score * (1 - Math.pow(1 - p, 3)))); if (p < 1) raf = requestAnimationFrame(tick); }; raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf); }, [score]);
  const confetti = useMemo(() => Array.from({ length: 28 }, (_, i) => ({ i, x: Math.random() * 100 - 50, y: -(60 + Math.random() * 120), r: Math.random() * 720 - 360, d: Math.random() * 0.25, c: i % 3 })), []);
  const title = score >= 90 ? "Curatorial instinct." : score >= 60 ? "Sharp eye." : "Every collection has gaps.";
  return <div className="modal-back" role="dialog" aria-modal="true" aria-labelledby="cg-title" onClick={onClose}>
    <div className="modal" onClick={e => e.stopPropagation()}>
      <div className="confetti" aria-hidden="true">{confetti.map(p => <i key={p.i} className={`c${p.c}`} style={{ "--x": `${p.x}px`, "--y": `${p.y}px`, "--r": `${p.r}deg`, animationDelay: `${p.d}s` }} />)}</div>
      <button className="modal-x" onClick={onClose} aria-label="Close"><X size={18} /></button>
      <span className="spark"><Sparkles size={26} /></span>
      <span className="eyebrow">{game.name} · complete</span>
      <h2 id="cg-title">{title}</h2>
      <div className="big-score"><b>{shown}</b><span>/ 100</span></div>
      <div className="modal-actions">
        <button className="btn primary" onClick={nextGame ? onNext : onClose}>{nextGame ? `Next: ${nextGame.name}` : "See results"} <ArrowRight size={16} /></button>
        <button className="btn ghost" onClick={onClose}>Review this round</button>
      </div>
    </div>
  </div>;
}

/* ───────────────────────── app ───────────────────────── */

export default function App() {
  const today = useMemo(() => todayKey(), []);
  const { state, record, streakNow } = useProgress(today);
  const { results, history = {} } = state;
  const playedDays = Object.keys(history).length;
  const allScores = Object.values(history).flatMap(day => Object.values(day).map(r => r.score));
  const averageScore = allScores.length ? Math.round(allScores.reduce((a, b) => a + b, 0) / allScores.length) : 0;
  const recentDays = Array.from({ length: 14 }, (_, index) => {
    const date = new Date(); date.setHours(12, 0, 0, 0); date.setDate(date.getDate() - (13 - index));
    const key = todayKey(date); const dayResults = history[key] || {};
    return { key, label: date.toLocaleDateString(undefined, { weekday: "short", day: "numeric" }), count: Object.keys(dayResults).length, score: Object.values(dayResults).reduce((sum, result) => sum + result.score, 0) };
  });
  const [active, setActive] = useState(null);
  const [art, setArt] = useState({});
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState([]);
  const [just, setJust] = useState(null);
  const [congrats, setCongrats] = useState(null);
  const [toast, setToast] = useState("");
  const [showIntro, setShowIntro] = useState(() => { try { return !localStorage.getItem("dc:intro:v1"); } catch { return false; } });
  const activeRef = useRef(active);
  const loadId = useRef(0);
  const timers = useRef([]);
  useEffect(() => { activeRef.current = active; window.scrollTo({ top: 0 }); }, [active]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  // Page-wide spotlight: follows the cursor across the whole viewport, so it never clips at a section edge.
  useEffect(() => {
    const root = document.documentElement;
    const move = e => { if (e.pointerType === "touch") return; root.style.setProperty("--mx", `${e.clientX}px`); root.style.setProperty("--my", `${e.clientY}px`); };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, []);

  const load = useCallback((force = false) => {
    const id = ++loadId.current;
    setLoading(true); setFailed([]);
    if (force) setArt({});
    loadDaily((name, value) => {
      if (id !== loadId.current) return;
      if (value) setArt(prev => ({ ...prev, [name]: value })); else setFailed(prev => [...prev, name]);
    }, { force }).finally(() => { if (id === loadId.current) setLoading(false); });
  }, []);
  useEffect(() => { load(false); }, [load]);

  const flash = msg => { setToast(msg); timers.current.push(setTimeout(() => setToast(""), 2200)); };
  const total = Object.values(results).reduce((s, r) => s + r.score, 0);
  const doneCount = games.filter(g => results[g.id]).length;

  const share = async () => {
    const tiles = games.map(g => { const r = results[g.id]; return !r ? "⬛" : r.score >= 80 ? "🟩" : r.score >= 50 ? "🟨" : "🟧"; }).join("");
    const shareText = `The Daily Collection · ${today}\n${tiles}  ${total}/${games.length * 100}${streakNow > 1 ? `  🔥${streakNow}` : ""}\n${window.location.origin}/museumGame`;
    try {
      const canvas = document.createElement("canvas"); canvas.width = 1200; canvas.height = 630;
      const ctx = canvas.getContext("2d");
      const gradient = ctx.createLinearGradient(0, 0, 1200, 630); gradient.addColorStop(0, "#17171f"); gradient.addColorStop(1, "#29212a");
      ctx.fillStyle = gradient; ctx.fillRect(0, 0, 1200, 630);
      ctx.fillStyle = "#ffb84d"; ctx.fillRect(72, 78, 6, 90);
      ctx.fillStyle = "#f2eee7"; ctx.font = "56px Georgia"; ctx.fillText("The Daily Collection", 104, 126);
      ctx.fillStyle = "#aaa5a0"; ctx.font = "24px Arial"; ctx.fillText(new Date(`${today}T12:00:00`).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" }), 106, 174);
      ctx.font = "62px Arial"; ctx.fillText(tiles, 100, 330);
      ctx.fillStyle = "#f2eee7"; ctx.font = "bold 66px Georgia"; ctx.fillText(`${total} / ${games.length * 100}`, 100, 440);
      ctx.fillStyle = "#ffb84d"; ctx.font = "24px Arial"; ctx.fillText(`${doneCount} of ${games.length} rounds complete${streakNow > 1 ? `  ·  ${streakNow} day streak` : ""}`, 104, 492);
      ctx.fillStyle = "#aaa5a0"; ctx.font = "20px Arial"; ctx.fillText("livingarchivelabs.com", 104, 566);
      const brandLogo = document.querySelector(".lab-link img");
      if (brandLogo?.complete && brandLogo.naturalWidth) ctx.drawImage(brandLogo, 850, 520, 270, 78);
      const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
      if (blob && navigator.share && typeof File !== "undefined") {
        await navigator.share({ title: "The Daily Collection", text: shareText, files: [new File([blob], `daily-collection-${today}.png`, { type: "image/png" })] });
        flash("Share card ready"); return;
      }
      if (blob) { const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = `daily-collection-${today}.png`; a.click(); URL.revokeObjectURL(url); flash("Share card saved"); return; }
    } catch (error) { if (error?.name === "AbortError") return; }
    try { await navigator.clipboard.writeText(shareText); flash("Result copied to clipboard"); } catch { flash("Sharing isn't available in this browser."); }
  };

  const play = id => { setJust(null); setCongrats(null); setActive(id); };
  const finish = (id, score, info) => {
    record(id, score, info); setJust(id);
    timers.current.push(setTimeout(() => { if (activeRef.current === id) setCongrats({ id, score }); }, 1300));
  };
  const nextAfter = id => games.find(g => !results[g.id] && g.id !== id) || null;
  const retry = () => load(true);

  const game = games.find(g => g.id === active);
  const sequenceData = art.sequence?.length ? padSequence(art.sequence) : loading ? undefined : sequenceFallback;
  const fallbackMystery = () => { const m = MYSTERIES[dayNumber(today) % MYSTERIES.length]; return { answer: m.answer, clues: m.clues, detail: m.detail, choices: m.choices, item: null }; };
  const dataFor = { sequence: sequenceData, provenance: art.mystery || (loading ? undefined : fallbackMystery()), oddity: art.oddity || (loading ? undefined : oddityFallback), focus: art.focus || (loading ? undefined : null), label: art.label || (loading ? undefined : null) };
  const result = game && results[game.id];
  const showFinished = result && just !== active;
  const nextGame = game && nextAfter(game.id);

  let body = null;
  if (game) {
    const data = dataFor[game.id];
    const onFinish = (score, info) => finish(game.id, score, info);
    if (showFinished) body = <Finished result={result} nextGame={nextGame} allDone={doneCount === games.length} onNext={() => play(nextGame.id)} onHome={() => setActive(null)} onShare={share} />;
    else if (data === undefined) body = <Loader />;
    else if (game.id === "sequence") body = <Sequence key={data.map(d => d.id).join()} objects={data} seed={today} onFinish={onFinish} />;
    else if (game.id === "provenance") body = <Provenance puzzle={data} onFinish={onFinish} />;
    else if (game.id === "oddity") body = <Oddity key={data.oddId} puzzle={data} onFinish={onFinish} />;
    else if (game.id === "focus") body = <Focus key={data?.target?.id || "none"} puzzle={data} onRetry={retry} onFinish={onFinish} />;
    else body = data ? <LabelGame key={data.target.id} puzzle={data} onFinish={onFinish} /> : <div className="panel loader"><p>Today's catalogue challenge is not available in the published puzzle set.</p></div>;
  }

  return <div className="site">
    <div className="spotlight" aria-hidden="true" />
    <Header onHome={() => setActive(null)} streak={streakNow} />
    {game
      ? <GameShell game={game} results={results} onBack={() => setActive(null)} onJump={play}>{body}</GameShell>
      : <Home onPlay={play} results={results} art={{ ...art, sequence: art.sequence?.length ? padSequence(art.sequence) : undefined }} loading={loading} failed={failed} onRetry={retry} stats={{ playedDays, rounds: allScores.length, averageScore, best: state.best, recentDays }} />}
    {showIntro && <div className="modal-back" role="dialog" aria-modal="true" aria-labelledby="intro-title"><div className="modal intro-modal"><span className="spark"><Sparkles size={26} /></span><span className="eyebrow">A small daily practice</span><h2 id="intro-title">Welcome to the collection.</h2><p>Five short challenges invite you to look closely, read object records and think like a museum professional. Your progress stays in this browser.</p><div className="modal-actions"><button className="btn primary" onClick={() => { try { localStorage.setItem("dc:intro:v1", "seen"); } catch { } setShowIntro(false); }}>Explore today's collection <ArrowRight size={16} /></button></div></div></div>}
    {congrats && game && <Congrats game={game} score={congrats.score} nextGame={nextGame} onClose={() => { setCongrats(null); setJust(null); }} onNext={() => play(nextGame.id)} />}
    <div className={`toast ${toast ? "show" : ""}`} role="status">{toast}</div>
  </div>;
}
