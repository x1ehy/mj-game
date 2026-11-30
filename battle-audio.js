"use strict";

const BattleAudio = (() => {
  const key = "mj-game.battle-sound";
  const cues = {
    hit: ["triangle", 140, 55, .13, .32],
    blocked: ["triangle", 620, 210, .16, .22],
    charge: ["sine", 135, 435, .23, .22],
    thunder: ["sawtooth", 94, 36, .24, .23],
  };
  let enabled = true;
  let context = null;
  let volume = null;
  try { enabled = localStorage.getItem(key) !== "off"; } catch { /* Preference stays in this tab. */ }

  function unlock() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!enabled || !Audio) return;
    try {
      if (!context) {
        context = new Audio();
        volume = context.createGain();
        volume.gain.value = .34;
        volume.connect(context.destination);
      }
      if (context.state === "suspended") context.resume().catch(() => {});
    } catch { context = volume = null; }
  }
  function toggle() {
    enabled = !enabled;
    try { localStorage.setItem(key, enabled ? "on" : "off"); } catch { /* Preference stays in this tab. */ }
    if (volume) volume.gain.setValueAtTime(enabled ? .34 : 0, context.currentTime);
    if (enabled) unlock();
  }
  function cueOf({ cue, impact }) {
    if (cue === "blocked" || impact?.amount === 0) return "blocked";
    if (cue === "charge" || cue === "thunder") return cue;
    return impact ? "hit" : null;
  }
  function play(cue) {
    const preset = cues[cue];
    if (!enabled || !context || !preset) return;
    const [wave, start, end, length, strength] = preset;
    const now = context.currentTime;
    const note = context.createOscillator();
    const envelope = context.createGain();
    note.type = wave;
    note.frequency.setValueAtTime(start, now);
    note.frequency.exponentialRampToValueAtTime(end, now + length);
    envelope.gain.setValueAtTime(.001, now);
    envelope.gain.linearRampToValueAtTime(strength, now + .009);
    envelope.gain.exponentialRampToValueAtTime(.001, now + length);
    note.connect(envelope).connect(volume);
    note.addEventListener("ended", () => { note.disconnect(); envelope.disconnect(); }, { once: true });
    note.start(now);
    note.stop(now + length);
  }
  return { get enabled() { return enabled; }, unlock, toggle, cueOf, play };
})();
