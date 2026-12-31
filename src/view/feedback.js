// Keep playback and transient effects outside the board's render lifecycle.
const track = (name, volume) => {
  const clip = new Audio("src/assets/audio/" + name + ".mp3");
  clip.volume = volume;
  return clip;
};
const music = track("arena", 0.39);
music.loop = true;
const dice = track("dice", 0.85),
  impact = track("strike", 0.72);
let context;
function toggle(id, label, change) {
  const control = document.getElementById(id);
  let on = true;
  try {
    on = localStorage.getItem(id) !== "off";
  } catch {}
  function update() {
    control.textContent = label + (on ? " On" : " Off");
    control.setAttribute("aria-pressed", String(on));
  }
  update();
  control.onclick = () => {
    on = !on;
    update();
    change?.(on);
    try {
      localStorage.setItem(id, on ? "on" : "off");
    } catch {}
  };
  return () => on;
}
const score = toggle("music", "Music", (on) => {
  if (!on) music.pause();
});
const effects = toggle("sound", "Effects", (on) => {
  if (!on) {
    dice.pause();
    impact.pause();
  }
});
function play(clip) {
  clip.play().catch(() => {});
}
function chime(hz) {
  if (!effects() || !context) return;
  const osc = context.createOscillator(),
    gain = context.createGain(),
    now = context.currentTime;
  osc.frequency.value = hz;
  osc.frequency.exponentialRampToValueAtTime(hz * 0.68, now + 0.09);
  gain.gain.setValueAtTime(0.06, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
  osc.connect(gain).connect(context.destination);
  osc.start();
  osc.stop(now + 0.17);
}
document.addEventListener("click", (e) => {
  if (score() && music.paused) play(music);
  if (!effects() || !e.target.closest("button")) return;
  if (window.AudioContext) context ??= new AudioContext();
  chime(e.target.closest(".die") ? 970 : 510);
});
function burst(target, message, color) {
  const rect = target.getBoundingClientRect();
  const fx = document.createElement("div");
  fx.className = "burst";
  fx.style.cssText = `left:${rect.left + rect.width / 2}px;top:${rect.top + rect.height / 2}px;color:${color}`;
  for (let i = 0; i < 28; i++) {
    const spark = document.createElement("i");
    spark.style.setProperty("--angle", i * 137 + "deg");
    spark.style.setProperty("--range", 65 + Math.random() * 150 + "px");
    fx.append(spark);
  }
  const label = document.createElement("b");
  label.textContent = message;
  fx.append(label);
  document.body.append(fx);
  setTimeout(() => fx.remove(), 1100);
}
module.exports = function feedback(action, before, after) {
  const hit = after.players.some(
    (p) => p.health !== before.players.find((q) => q.name === p.name).health,
  );
  if (action.type === "Roll") {
    const indices = action.value ? action.value.split(",").map(Number) : null;
    document.querySelectorAll(".die").forEach((el, i) => {
      if (!indices || indices.includes(i)) el.classList.add("toss");
    });
  }
  const cast = ["PlayCard", "PlayAbility"].includes(action.type);
  if (cast || after.result)
    burst(
      document.querySelector(".board"),
      after.result || action.value,
      "#ffdc75",
    );
  if (hit)
    for (const p of after.players) {
      const delta =
        p.health - before.players.find((q) => q.name === p.name).health;
      if (!delta) continue;
      const el = document.querySelector(".stats." + p.art);
      el.classList.add(delta < 0 ? "wound" : "heal");
      burst(
        el,
        (delta > 0 ? "+" : "") + delta,
        delta > 0 ? "#73ffc0" : "#ff7655",
      );
    }
  if (!effects()) return;
  const clip = action.type === "Roll" ? dice : hit || cast ? impact : null;
  if (clip) {
    clip.currentTime = 0;
    play(clip);
  } else chime(action.type === "Sell" ? 1280 : 740);
};
