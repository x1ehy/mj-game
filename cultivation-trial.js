"use strict";

const CultivationTrial = (() => {
  const techniques = {
    gather: { name: "聚气", change: 2 },
    steady: { name: "平息", change: 0 },
    release: { name: "散气", change: -2 },
  };
  const routes = {
    middle: {
      initial: 4,
      gates: [
        { name: "气海", wave: 1, low: 3, high: 6 },
        { name: "膻中", wave: -2, low: 4, high: 6 },
        { name: "百会", wave: 2, low: 4, high: 5 },
        { name: "归元", wave: 1, low: 4, high: 5 },
      ],
    },
    late: {
      initial: 5,
      limited: true,
      gates: [
        { name: "气海", wave: 2, low: 5, high: 7 },
        { name: "膻中", wave: -2, low: 5, high: 6 },
        { name: "百会", wave: 3, low: 4, high: 6 },
        { name: "归元", wave: -3, low: 5, high: 6 },
      ],
    },
  };

  function start(target) {
    const route = routes[target];
    return {
      route,
      qi: route.initial,
      index: 0,
      remaining: route.limited ? { gather: 1, release: 1 } : {},
      outcome: null,
    };
  }

  function step(trial, id) {
    if (trial.outcome || !Object.hasOwn(techniques, id) || trial.remaining[id] === 0) return false;
    const gate = trial.route.gates[trial.index];
    if (Object.hasOwn(trial.remaining, id)) trial.remaining[id]--;
    trial.qi += gate.wave + techniques[id].change;
    if (trial.qi < gate.low || trial.qi > gate.high) trial.outcome = "failed";
    else if (++trial.index === trial.route.gates.length) trial.outcome = "passed";
    return true;
  }

  return { techniques, start, step };
})();

if (typeof module !== "undefined" && module.exports) module.exports = CultivationTrial;
