// Gloamvale main loop: five descents of growing mazes, a lantern that burns
// down, a survey map that fills as you walk, and a gate worth finding.
import { DESCENTS, MOVE_MS } from "./config.js";
import { buildDescent, tryStep, firePulse, tickWorld, chartPct, parText } from "./world.js";
import { drawBoard, drawMinimap } from "./render.js";
import { bindInput } from "./input.js";
import { sfx } from "./audio.js";
import { shotMode, stageShot, shotLevel } from "./shots.js";
import { hashSeed } from "./random.js";

const board = document.getElementById("board");
const bctx = board.getContext("2d");
const minimap = document.getElementById("minimap");
const mctx = minimap.getContext("2d");
const el = (id) => document.getElementById(id);
const { shot, seed } = shotMode();

let runSeed = shot ? seed : hashSeed(String(Date.now()));
let level = shot ? shotLevel(shot) : 0;
let totalScore = 0;
let world = buildDescent(level, runSeed);
let mode = shot === "title" ? "title" : shot ? "playing" : "title";
let moveFrom = null, moveTo = null, moveT = 1, queuedDir = null;
let lastNow = performance.now();

if (shot) { stageShot(world, shot); if (shot === "win") mode = "won"; }

const input = bindInput({
  onDirection(dir) { queueStep(dir); },
  onPulse() { if (mode === "playing" && firePulse(world)) sfx.pulse(); refreshHud(); },
  onRestart() { if (mode === "playing" || mode === "failed") startDescent(level); },
  onNewRun() { newRun(); },
  onConfirm() { confirmBanner(); },
});

function newRun() {
  runSeed = hashSeed(String(Date.now()) + Math.random());
  level = 0; totalScore = 0;
  startDescent(0);
}

function startDescent(index) {
  level = index;
  world = buildDescent(level, runSeed);
  moveFrom = null; moveT = 1; queuedDir = null;
  mode = "playing";
  hideBanner();
  el("statusText").textContent = DESCENTS[level].name + " — find the Vale Gate.";
  refreshHud();
}

function queueStep(dir) {
  if (mode !== "playing") return;
  if (moveT < 1) { queuedDir = dir; return; }
  beginStep(dir);
}

function beginStep(dir) {
  const result = tryStep(world, dir);
  if (result === "wall") { sfx.wall(); refreshHud(); return; }
  if (result === "locked") { sfx.locked(); refreshHud(); return; }
  if (result === "gate") { sfx.gate(); refreshHud(); return; }
  moveFrom = { x: world.player.px, y: world.player.py };
  moveTo = { x: world.player.x, y: world.player.y };
  moveT = 0;
  if (result === "gem") sfx.gem();
  else if (result === "key") sfx.key();
  else if (result === "oil") sfx.oil();
  else if (result === "thorn") sfx.thorn();
  else if (result === "exit") { sfx.win(); onDescentWon(); }
  else sfx.step();
  refreshHud();
}

function onDescentWon() {
  totalScore += world.score;
  mode = level >= DESCENTS.length - 1 ? "won" : "between";
  const next = level + 1;
  showBanner(
    mode === "won" ? "DAWN, AT LAST" : DESCENTS[level].name.toUpperCase() + " CLEARED",
    mode === "won"
      ? "Five descents charted, every gate found. The vale lets you go — this time."
      : "The gate closes behind you. Deeper down, the walls remember more turns.",
    "Descent score " + world.score + " · Time " + formatTime(world.time) + " · Steps " + world.steps +
      "<br>Gems " + world.gemsGot + " · Charted " + chartPct(world) + "% · Run total " + totalScore,
    mode === "won" ? "Walk the vale again" : "Descend to " + DESCENTS[next].name,
  );
}

function onDescentFailed() {
  mode = "failed"; sfx.fail();
  showBanner(
    "THE LANTERN DIES",
    "Darkness takes the corridor. The survey map keeps what you charted — the vale is patient.",
    "Time " + formatTime(world.time) + " · Steps " + world.steps + " · Charted " + chartPct(world) + "%",
    "Relight and retry " + DESCENTS[level].name,
  );
}

function confirmBanner() {
  if (mode === "title") startDescent(0);
  else if (mode === "between") startDescent(level + 1);
  else if (mode === "failed") startDescent(level);
  else if (mode === "won") newRun();
}

function showBanner(title, text, stats, button) {
  el("bannerTitle").textContent = title;
  el("bannerText").textContent = text;
  el("bannerStats").innerHTML = stats;
  el("bannerButton").textContent = button;
  el("banner").classList.remove("hidden");
}
function hideBanner() { el("banner").classList.add("hidden"); }

function formatTime(t) {
  const m = Math.floor(t / 60), s = t - m * 60;
  return m + ":" + s.toFixed(1).padStart(4, "0");
}

function refreshHud() {
  el("hudLevel").textContent = (level + 1) + " / " + DESCENTS.length;
  el("hudTime").textContent = formatTime(world.time);
  el("hudSteps").textContent = String(world.steps);
  el("hudScore").textContent = String(totalScore + world.score);
  el("hudKeys").textContent = world.keys + " · ◆" + world.gemsGot;
  el("hudPulses").textContent = String(world.pulses);
  el("oilFill").style.width = world.oil.toFixed(1) + "%";
  el("oilFill").style.background = world.oil < 22 ? "linear-gradient(90deg,#ff5d5d,#ff9d3c)" : "";
  el("mapPct").textContent = chartPct(world) + "% charted";
  el("statusText").textContent = world.message;
  el("parText").textContent = parText(world);
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastNow) / 1000);
  lastNow = now;
  if (mode === "playing") {
    tickWorld(world, dt);
    if (world.failed) onDescentFailed();
    if (moveT < 1) {
      moveT = Math.min(1, moveT + (dt * 1000) / MOVE_MS);
      const ease = 1 - Math.pow(1 - moveT, 2);
      world.player.px = moveFrom.x + (moveTo.x - moveFrom.x) * ease;
      world.player.py = moveFrom.y + (moveTo.y - moveFrom.y) * ease;
      if (moveT >= 1) {
        const next = queuedDir || input.heldDirection();
        queuedDir = null;
        if (next && mode === "playing") beginStep(next);
      }
    } else {
      const held = input.heldDirection();
      if (held) beginStep(held);
    }
    refreshHud();
  }
  drawBoard(bctx, world, now);
  drawMinimap(mctx, world, now);
  requestAnimationFrame(frame);
}

if (mode === "title" && !shot) {
  showBanner(
    "GLOAMVALE",
    "Five descents of shifting stone. Your lantern burns down as you walk — chart the survey map, "
      + "spend brass keys on iron gates, gamble dead ends for gloam gems, and reach the Vale Gate before the dark does.",
    "WASD / arrows walk · Space spends a compass pulse · thorns cost oil and time",
    "Begin the descent",
  );
} else if (shot === "title") {
  showBanner(
    "GLOAMVALE",
    "Five descents of shifting stone. Your lantern burns down as you walk — chart the survey map, "
      + "spend brass keys on iron gates, gamble dead ends for gloam gems, and reach the Vale Gate before the dark does.",
    "WASD / arrows walk · Space spends a compass pulse · thorns cost oil and time",
    "Begin the descent",
  );
} else if (shot === "win") {
  totalScore = 12480;
  showBanner(
    "DAWN, AT LAST",
    "Five descents charted, every gate found. The vale lets you go — this time.",
    "Descent score " + world.score + " · Time " + formatTime(world.time) + " · Steps " + world.steps +
      "<br>Gems " + world.gemsGot + " · Charted " + chartPct(world) + "% · Run total " + (totalScore + world.score),
    "Walk the vale again",
  );
}
refreshHud();
requestAnimationFrame(frame);
