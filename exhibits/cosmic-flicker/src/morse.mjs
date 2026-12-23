// The flicker spells the ghost countdown in Morse code, the way Wang Miao read
// it off the printed curve: hours, minutes and seconds of 1108:21:37.
const CODE = {
  0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-',
  5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.'
};
export const MESSAGE = ['1108', '21', '37'];

const UNIT = 0.16;
const RAMP = 0.05;
export const LOW = 0.28;
export const STEADY = 0.62;

// [start, end] seconds of every lit mark in one cycle, plus the cycle length.
function schedule() {
  const marks = [];
  let t = 0.6;
  MESSAGE.forEach((word, w) => {
    [...word].forEach((digit, d) => {
      [...CODE[digit]].forEach((symbol, s) => {
        const length = symbol === '.' ? UNIT : UNIT * 3;
        marks.push([t, t + length]);
        t += length + (s < 4 ? UNIT : 0);
      });
      if (d < word.length - 1) t += UNIT * 3;
    });
    if (w < MESSAGE.length - 1) t += UNIT * 7;
  });
  return { marks, period: t + 1.6 };
}
export const PATTERN = schedule();

// Sky brightness 0–1 at a moment: LOW between marks, 1 during a mark, with
// short ramps so the sky breathes rather than strobes. Reduced motion holds a
// constant mid level.
export function pulseAt(time, steady = false) {
  if (steady) return STEADY;
  const t = ((time % PATTERN.period) + PATTERN.period) % PATTERN.period;
  let on = 0;
  for (const [a, b] of PATTERN.marks) {
    if (t < a - RAMP) break;
    if (t <= b + RAMP) {
      on = Math.min(1, (t - (a - RAMP)) / RAMP, ((b + RAMP) - t) / RAMP);
      break;
    }
  }
  return LOW + (1 - LOW) * Math.max(0, on);
}
