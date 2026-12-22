// Fetching art in the background. A load that fails is tried again, so one
// dropped request never leaves a hole in the town for the rest of the visit.

const WAITS = [1000, 3000, 8000, 20000, 60000]; // ms; the last repeats

/** How long to wait before try number `n` + 1, after `n` failures. */
export const retryWait = (n: number) => WAITS[Math.min(n, WAITS.length) - 1] ?? 0;

export function loadImage(src: string, done: (img: HTMLImageElement) => void, failures = 0) {
  const img = new Image();
  img.onload = () => done(img);
  img.onerror = () => setTimeout(() => loadImage(src, done, failures + 1), retryWait(failures + 1));
  img.src = src;
}

export function loadJson<T>(src: string, done: (data: T) => void, failures = 0) {
  fetch(src)
    .then((r) => {
      if (!r.ok) throw new Error(`${src}: ${r.status}`);
      return r.json() as Promise<T>;
    })
    .then(done)
    .catch(() => setTimeout(() => loadJson(src, done, failures + 1), retryWait(failures + 1)));
}
