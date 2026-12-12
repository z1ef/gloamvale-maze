// Painting the vale: stone corridors lit by a breathing lantern, a survey map
// that fills in as you walk, and small celebrations when the gate opens.
import { BOARD_W, BOARD_H } from "./config.js";
import { chartPct } from "./world.js";

const PALETTE = {
  floorA: "#2b2350", floorB: "#251d47", wallTop: "#5a4a8f", wallFace: "#3d3168",
  wallEdge: "#7766b8", gold: "#ffc95e", teal: "#4fe3c1", rose: "#ff7d9c",
  thorn: "#7dd069", ink: "#f3e9d2",
};

function cellSize(world) {
  return Math.min(BOARD_W / world.spec.cols, BOARD_H / world.spec.rows);
}
function origin(world) {
  const s = cellSize(world);
  return { s, ox: (BOARD_W - s * world.spec.cols) / 2, oy: (BOARD_H - s * world.spec.rows) / 2 };
}

export function drawBoard(ctx, world, now) {
  const { s, ox, oy } = origin(world);
  const grad = ctx.createLinearGradient(0, 0, 0, BOARD_H);
  grad.addColorStop(0, "#191233"); grad.addColorStop(1, "#100b22");
  ctx.fillStyle = grad; ctx.fillRect(0, 0, BOARD_W, BOARD_H);
  drawFloors(ctx, world, s, ox, oy);
  drawTrail(ctx, world, s, ox, oy);
  drawPulse(ctx, world, s, ox, oy, now);
  drawItems(ctx, world, s, ox, oy, now);
  drawExit(ctx, world, s, ox, oy, now);
  drawWalls(ctx, world, s, ox, oy);
  drawPlayer(ctx, world, s, ox, oy, now);
  drawLanternLight(ctx, world, s, ox, oy, now);
  if (world.finished) drawDawn(ctx, now);
}

function drawFloors(ctx, world, s, ox, oy) {
  for (const c of world.maze.cells) {
    ctx.fillStyle = (c.x + c.y) % 2 ? PALETTE.floorA : PALETTE.floorB;
    ctx.fillRect(ox + c.x * s, oy + c.y * s, s, s);
    if ((c.x * 7 + c.y * 13) % 11 === 0) {
      ctx.fillStyle = "rgba(255,233,176,.06)";
      ctx.fillRect(ox + c.x * s + s * 0.2, oy + c.y * s + s * 0.62, s * 0.34, 2);
    }
  }
}

function drawWalls(ctx, world, s, ox, oy) {
  const t = Math.max(3, s * 0.16);
  ctx.lineCap = "round";
  for (const c of world.maze.cells) {
    const x = ox + c.x * s, y = oy + c.y * s;
    ctx.strokeStyle = PALETTE.wallFace; ctx.lineWidth = t + 2;
    ctx.beginPath();
    if (c.walls.up) { ctx.moveTo(x, y); ctx.lineTo(x + s, y); }
    if (c.walls.left) { ctx.moveTo(x, y); ctx.lineTo(x, y + s); }
    if (c.y === world.spec.rows - 1 && c.walls.down) { ctx.moveTo(x, y + s); ctx.lineTo(x + s, y + s); }
    if (c.x === world.spec.cols - 1 && c.walls.right) { ctx.moveTo(x + s, y); ctx.lineTo(x + s, y + s); }
    ctx.stroke();
    ctx.strokeStyle = PALETTE.wallEdge; ctx.lineWidth = Math.max(1, t * 0.4);
    ctx.beginPath();
    if (c.walls.up) { ctx.moveTo(x, y - 1); ctx.lineTo(x + s, y - 1); }
    if (c.walls.left) { ctx.moveTo(x - 1, y); ctx.lineTo(x - 1, y + s); }
    ctx.stroke();
  }
  for (const gate of world.gates.values()) {
    if (gate.open) continue;
    const x = ox + gate.x * s, y = oy + gate.y * s;
    ctx.fillStyle = "#23263a"; ctx.fillRect(x + 1, y + 1, s - 2, s - 2);
    ctx.fillStyle = "#9aa3c0";
    for (let i = 0; i < 4; i++) ctx.fillRect(x + s * (0.16 + i * 0.2), y + s * 0.12, Math.max(2, s * 0.07), s * 0.76);
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath(); ctx.arc(x + s / 2, y + s / 2, Math.max(2.5, s * 0.11), 0, Math.PI * 2); ctx.fill();
  }
}

function drawTrail(ctx, world, s, ox, oy) {
  ctx.fillStyle = "rgba(255,201,94,.35)";
  const seen = new Set();
  for (const step of world.trail) {
    const k = step.y * world.spec.cols + step.x;
    if (seen.has(k)) continue; seen.add(k);
    ctx.beginPath();
    ctx.arc(ox + (step.x + 0.5) * s, oy + (step.y + 0.5) * s, Math.max(1.4, s * 0.07), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPulse(ctx, world, s, ox, oy, now) {
  if (world.pulseLeft <= 0 || world.pulsePath.length < 2) return;
  const alpha = Math.min(1, world.pulseLeft / 0.8) * (0.65 + 0.35 * Math.sin(now / 90));
  ctx.strokeStyle = "rgba(79,227,193," + alpha.toFixed(3) + ")";
  ctx.lineWidth = Math.max(2, s * 0.14); ctx.lineCap = "round"; ctx.lineJoin = "round";
  ctx.beginPath();
  world.pulsePath.forEach((p, i) => {
    const x = ox + (p.x + 0.5) * s, y = oy + (p.y + 0.5) * s;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.stroke();
}

function drawItems(ctx, world, s, ox, oy, now) {
  for (const item of world.items.values()) {
    const x = ox + (item.x + 0.5) * s, y = oy + (item.y + 0.5) * s;
    const bob = Math.sin(now / 320 + item.x * 1.7 + item.y) * s * 0.05;
    if (item.kind === "gem") {
      ctx.save(); ctx.translate(x, y + bob); ctx.rotate(Math.PI / 4);
      ctx.fillStyle = PALETTE.rose; ctx.shadowColor = PALETTE.rose; ctx.shadowBlur = 8;
      const r = s * 0.17; ctx.fillRect(-r, -r, r * 2, r * 2); ctx.restore();
    } else if (item.kind === "key") {
      ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = Math.max(2, s * 0.09); ctx.shadowColor = PALETTE.gold; ctx.shadowBlur = 7;
      ctx.beginPath(); ctx.arc(x - s * 0.1, y + bob, s * 0.13, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x, y + bob); ctx.lineTo(x + s * 0.24, y + bob); ctx.lineTo(x + s * 0.24, y + bob + s * 0.13); ctx.stroke();
      ctx.shadowBlur = 0;
    } else if (item.kind === "oil") {
      ctx.fillStyle = "#ff9d3c"; ctx.shadowColor = "#ff9d3c"; ctx.shadowBlur = 7;
      ctx.beginPath();
      ctx.moveTo(x, y - s * 0.24 + bob);
      ctx.quadraticCurveTo(x + s * 0.2, y + bob, x + s * 0.13, y + s * 0.2 + bob);
      ctx.quadraticCurveTo(x, y + s * 0.3 + bob, x - s * 0.13, y + s * 0.2 + bob);
      ctx.quadraticCurveTo(x - s * 0.2, y + bob, x, y - s * 0.24 + bob);
      ctx.fill(); ctx.shadowBlur = 0;
    } else if (item.kind === "thorn") {
      ctx.strokeStyle = PALETTE.thorn; ctx.lineWidth = Math.max(1.6, s * 0.07);
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(x + i * s * 0.14, y + s * 0.22);
        ctx.quadraticCurveTo(x + i * s * 0.2, y, x + i * s * 0.1, y - s * 0.22);
        ctx.stroke();
      }
    }
  }
}

function drawExit(ctx, world, s, ox, oy, now) {
  const x = ox + world.exit.x * s, y = oy + world.exit.y * s;
  const glow = 0.6 + 0.4 * Math.sin(now / 240);
  ctx.fillStyle = "rgba(79,227,193," + (0.25 * glow).toFixed(3) + ")";
  ctx.fillRect(x, y, s, s);
  ctx.strokeStyle = PALETTE.teal; ctx.lineWidth = Math.max(2, s * 0.09);
  ctx.shadowColor = PALETTE.teal; ctx.shadowBlur = 12 * glow;
  ctx.strokeRect(x + s * 0.14, y + s * 0.1, s * 0.72, s * 0.8);
  ctx.beginPath();
  ctx.moveTo(x + s * 0.5, y + s * 0.24); ctx.lineTo(x + s * 0.68, y + s * 0.5); ctx.lineTo(x + s * 0.5, y + s * 0.76); ctx.lineTo(x + s * 0.32, y + s * 0.5);
  ctx.closePath(); ctx.stroke();
  ctx.shadowBlur = 0;
}

function drawPlayer(ctx, world, s, ox, oy, now) {
  const p = world.player;
  const x = ox + (p.px + 0.5) * s, y = oy + (p.py + 0.5) * s;
  const r = s * 0.3;
  ctx.fillStyle = "rgba(0,0,0,.35)";
  ctx.beginPath(); ctx.ellipse(x, y + r * 0.75, r * 0.85, r * 0.3, 0, 0, Math.PI * 2); ctx.fill();
  const body = ctx.createRadialGradient(x - r * 0.3, y - r * 0.4, r * 0.2, x, y, r * 1.2);
  body.addColorStop(0, "#ffe9b0"); body.addColorStop(0.55, PALETTE.gold); body.addColorStop(1, "#b96a1e");
  ctx.fillStyle = body; ctx.shadowColor = PALETTE.gold; ctx.shadowBlur = 14;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
  const look = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[p.facing];
  ctx.fillStyle = "#3a2410";
  ctx.beginPath(); ctx.arc(x + look[0] * r * 0.42, y + look[1] * r * 0.42, r * 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#7a4a16"; ctx.lineWidth = Math.max(1.5, s * 0.05);
  ctx.beginPath(); ctx.arc(x, y - r * 1.05, r * 0.34, Math.PI, 0); ctx.stroke();
}

function drawLanternLight(ctx, world, s, ox, oy, now) {
  const p = world.player;
  const x = ox + (p.px + 0.5) * s, y = oy + (p.py + 0.5) * s;
  const flicker = 1 + Math.sin(now / 130) * 0.03 + Math.sin(now / 47) * 0.02;
  const radius = s * (3.0 + (world.oil / 100) * 6.2) * flicker;
  const dark = ctx.createRadialGradient(x, y, radius * 0.3, x, y, radius * 1.9);
  dark.addColorStop(0, "rgba(6,4,14,0)");
  dark.addColorStop(0.6, "rgba(6,4,14,.18)");
  dark.addColorStop(1, "rgba(6,4,14,.52)");
  ctx.fillStyle = dark; ctx.fillRect(0, 0, BOARD_W, BOARD_H);
  const warm = ctx.createRadialGradient(x, y, 0, x, y, radius);
  warm.addColorStop(0, "rgba(255,214,120,.20)"); warm.addColorStop(1, "rgba(255,214,120,0)");
  ctx.fillStyle = warm; ctx.fillRect(0, 0, BOARD_W, BOARD_H);
}

function drawDawn(ctx, now) {
  const wash = ctx.createLinearGradient(0, 0, 0, BOARD_H);
  wash.addColorStop(0, "rgba(255,233,176,.20)"); wash.addColorStop(1, "rgba(79,227,193,.08)");
  ctx.fillStyle = wash; ctx.fillRect(0, 0, BOARD_W, BOARD_H);
  ctx.fillStyle = "rgba(255,243,196,.8)";
  for (let i = 0; i < 26; i++) {
    const x = (i * 173 + now / 14) % BOARD_W, y = (i * 97 + now / 30) % BOARD_H;
    ctx.fillRect(x, y, 2, 2);
  }
}

export function drawMinimap(ctx, world, now) {
  const W = ctx.canvas.width, H = ctx.canvas.height;
  ctx.fillStyle = "#0d0a18"; ctx.fillRect(0, 0, W, H);
  const s = Math.min(W / world.spec.cols, H / world.spec.rows);
  const ox = (W - s * world.spec.cols) / 2, oy = (H - s * world.spec.rows) / 2;
  for (const c of world.maze.cells) {
    const k = c.y * world.spec.cols + c.x;
    if (!world.charted.has(k)) continue;
    ctx.fillStyle = (c.x + c.y) % 2 ? "#372c63" : "#2e2560";
    ctx.fillRect(ox + c.x * s, oy + c.y * s, s, s);
    ctx.fillStyle = "#171129";
    if (c.walls.up) ctx.fillRect(ox + c.x * s, oy + c.y * s, s, Math.max(1, s * 0.18));
    if (c.walls.left) ctx.fillRect(ox + c.x * s, oy + c.y * s, Math.max(1, s * 0.18), s);
  }
  if (world.pulseLeft > 0) {
    ctx.fillStyle = "rgba(79,227,193,.85)";
    for (const step of world.pulsePath) ctx.fillRect(ox + (step.x + 0.3) * s, oy + (step.y + 0.3) * s, s * 0.4, s * 0.4);
  }
  const exitKnown = world.charted.has(world.exit.y * world.spec.cols + world.exit.x) || world.pulseLeft > 0;
  if (exitKnown) {
    ctx.fillStyle = PALETTE.teal;
    ctx.fillRect(ox + world.exit.x * s + 1, oy + world.exit.y * s + 1, s - 2, s - 2);
  }
  for (const item of world.items.values()) {
    if (!world.charted.has(item.y * world.spec.cols + item.x)) continue;
    ctx.fillStyle = item.kind === "gem" ? PALETTE.rose : item.kind === "key" ? PALETTE.gold : item.kind === "oil" ? "#ff9d3c" : PALETTE.thorn;
    ctx.fillRect(ox + (item.x + 0.32) * s, oy + (item.y + 0.32) * s, Math.max(2, s * 0.36), Math.max(2, s * 0.36));
  }
  const blink = Math.sin(now / 200) > -0.3;
  if (blink) {
    ctx.fillStyle = "#fff3c4";
    ctx.beginPath();
    ctx.arc(ox + (world.player.px + 0.5) * s, oy + (world.player.py + 0.5) * s, Math.max(2, s * 0.3), 0, Math.PI * 2);
    ctx.fill();
  }
}
