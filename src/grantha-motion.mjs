/** Bounded resolution keeps the manuscript sharp without unbounded GPU memory. */
export function pixelRatio(width, height, dpr = 1, budget = 3600000) {
  return Math.min(2, Math.max(.25,dpr), Math.sqrt(budget / Math.max(1, width * height)));
}

export const yieldTask = () => new Promise(resolve => setTimeout(resolve, 0));

/** Cancellation keeps the current pose. Only a completed animation reaches 1. */
export function animate(duration, update, signal, sample = () => {}) {
  return new Promise(resolve => {
    if (signal?.aborted) { resolve(false); return; }
    let frame = 0, start, previous;
    const finish = completed => {
      cancelAnimationFrame(frame);
      signal?.removeEventListener('abort', abort);
      resolve(completed);
    };
    const abort = () => finish(false);
    const tick = now => {
      start ??= now;
      if (previous !== undefined) sample(now - previous);
      previous = now;
      const t = Math.min(1, (now - start) / duration);
      update(t * t * (3 - 2 * t));
      if (t < 1) frame = requestAnimationFrame(tick);
      else finish(true);
    };
    signal?.addEventListener('abort', abort, { once: true });
    frame = requestAnimationFrame(tick);
  });
}

/** Quality changes only at transition boundaries; a slow device settles on fades. */
export function adaptiveDetail() {
  let level = 0, samples = [];
  return {
    get level() { return level; },
    sample(ms) { samples.push(ms); },
    finish() {
      if (samples.length >= 8 && samples.filter(ms => ms > 25).length / samples.length > .2) level = Math.min(2, level + 1);
      samples = [];
      return level;
    }
  };
}
