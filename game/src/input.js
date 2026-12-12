// Keyboard and mouse: arrows and WASD walk, Space pulses, the on-screen pad
// mirrors both for mouse players.
import { DIR_BY_NAME } from "./maze.js";

const KEYMAP = {
  ArrowUp: "up", KeyW: "up", ArrowRight: "right", KeyD: "right",
  ArrowDown: "down", KeyS: "down", ArrowLeft: "left", KeyA: "left",
};

export function bindInput(handlers) {
  const held = new Set();
  window.addEventListener("keydown", (event) => {
    if (event.code === "Space") { event.preventDefault(); handlers.onPulse(); return; }
    if (event.code === "KeyR") { handlers.onRestart(); return; }
    if (event.code === "Enter") { handlers.onConfirm(); return; }
    const name = KEYMAP[event.code];
    if (name) { event.preventDefault(); held.add(name); handlers.onDirection(DIR_BY_NAME[name]); }
  });
  window.addEventListener("keyup", (event) => { const name = KEYMAP[event.code]; if (name) held.delete(name); });
  for (const btn of document.querySelectorAll(".padBtn")) {
    const name = btn.dataset.dir;
    btn.addEventListener("pointerdown", (event) => { event.preventDefault(); held.add(name); handlers.onDirection(DIR_BY_NAME[name]); });
    btn.addEventListener("pointerup", () => held.delete(name));
    btn.addEventListener("pointerleave", () => held.delete(name));
  }
  document.getElementById("pulseBtn").addEventListener("click", handlers.onPulse);
  document.getElementById("restartBtn").addEventListener("click", handlers.onRestart);
  document.getElementById("newRunBtn").addEventListener("click", handlers.onNewRun);
  document.getElementById("bannerButton").addEventListener("click", handlers.onConfirm);
  return { heldDirection() { const last = [...held].pop(); return last ? DIR_BY_NAME[last] : null; } };
}
