// Beat-synced actions -> pose objects. gb = global beat (float), lb = beats since the line began.
const S = Math.sin, PI = Math.PI, ab = Math.abs;
const beatBounce = (gb, k = 1) => ab(S(PI * gb)) * k;

export const ACTIONS = {
  idle: (gb, lb, c) => ({ bounce: beatBounce(gb, .015 * c.H), sway: .03 * S(PI * gb / 2), tilt: .04 * S(PI * gb / 2), lraise: .14, rraise: .14 }),
  sway: (gb, lb, c) => ({ bounce: beatBounce(gb, .02 * c.H), sway: .1 * S(PI * gb / 2), tilt: -.08 * S(PI * gb / 2), lraise: .3 + .1 * S(PI * gb), rraise: .3 - .1 * S(PI * gb), lbend: .4, rbend: .4 }),
  dance: (gb, lb, c) => { const a = S(PI * gb); return { bounce: beatBounce(gb, .05 * c.H), tsway: .12 * S(PI * gb / 2), lraise: .9 + .6 * a, rraise: .9 - .6 * a, lbend: 1.1, rbend: 1.1, lleg: .25 * Math.max(0, a), rleg: .25 * Math.max(0, -a), tilt: .1 * S(PI * gb / 2), yaw: .15 * S(PI * gb / 4) }; },
  clap: (gb, lb, c) => { const o = ab(S(PI * gb)); return { bounce: beatBounce(gb, .025 * c.H), lfwd: 1.2, rfwd: 1.2, lraise: -.18 + .5 * o, rraise: -.18 + .5 * o, lbend: .5, rbend: .5, nod: .06 * (1 - o) }; },
  wave: (gb, lb, c) => ({ bounce: beatBounce(gb, .02 * c.H), rraise: 2.55, rbend: .3 + .35 * S(PI * gb * 2), lraise: .2, tilt: .08 * S(PI * gb), sway: .04 * S(PI * gb / 2) }),
  wave2: (gb, lb, c) => ({ bounce: beatBounce(gb, .03 * c.H), rraise: 2.5, lraise: 2.5, rbend: .3 + .35 * S(PI * gb * 2), lbend: .3 - .35 * S(PI * gb * 2), sway: .06 * S(PI * gb) }),
  point_up: (gb, lb, c) => ({ bounce: beatBounce(gb, .02 * c.H), rraise: 2.8, rbend: .05, lraise: .2, nod: -.28, brow: 1 }),
  point: (gb, lb, c) => ({ bounce: beatBounce(gb, .02 * c.H), rfwd: 1.45, rraise: .1, rbend: .05, lraise: .15, nod: -.05 }),
  wonder: (gb, lb, c) => ({ bounce: beatBounce(gb, .015 * c.H), lfwd: .7, rfwd: .7, lraise: .35, rraise: .35, lbend: 2.3, rbend: 2.3, tilt: .16 * S(PI * gb / 2), brow: 1.2, nod: -.08 }),
  hug: (gb, lb, c) => ({ lfwd: 1.25, rfwd: 1.25, lraise: .25, rraise: .25, lbend: .7, rbend: .7, tlean: .12, tilt: .1, sway: .06 * S(PI * gb / 2) }),
  jump: (gb, lb, c) => { const j = ab(S(PI * gb)); return { lift: j * .22 * c.H, lraise: 1.6 + j, rraise: 1.6 + j, lleg: .3 * j, rleg: .3 * j, brow: 1 }; },
  spin: (gb, lb, c) => ({ yaw: PI * lb, bounce: beatBounce(gb, .03 * c.H), lraise: 1.3, rraise: 1.3 }),
  fly: (gb, lb, c) => ({ lift: .25 + .08 * S(PI * gb / 2), lean: .25, lraise: 1.45 + .15 * S(PI * gb), rraise: 1.45 - .15 * S(PI * gb), lleg: -.3, rleg: -.1, tsway: .08 * S(PI * gb / 2) }),
  sleep: (gb, lb, c) => ({ tilt: .35, nod: .2, blink: .05, sway: .03 * S(PI * gb / 4), lraise: .1, rraise: .1, mouthClosed: true }),
  march: (gb, lb, c) => { const a = S(PI * gb); return { bounce: beatBounce(gb, .03 * c.H), lleg: .5 * Math.max(0, a), rleg: .5 * Math.max(0, -a), lfwd: .6 * -a, rfwd: .6 * a, lbend: .6, rbend: .6 }; },
  nod: (gb, lb, c) => ({ nod: .22 * ab(S(PI * gb)), bounce: beatBounce(gb, .02 * c.H), lraise: .2, rraise: .2 }),
  shake: (gb, lb, c) => ({ turn: .4 * S(PI * gb * 2), lraise: .3, rraise: .3, lbend: .4, rbend: .4 }),
  peekaboo: (gb, lb, c) => { const ph = (lb % 4) / 4; const cover = ph < .55; return cover ? { lfwd: 1.0, rfwd: 1.0, lraise: .05, rraise: .05, lbend: 2.45, rbend: 2.45, nod: .1 } : { lraise: 1.9, rraise: 1.9, lbend: .2, rbend: .2, lift: .05 * c.H, brow: 1.4 }; },
  brush: (gb, lb, c) => ({ rfwd: .9, rraise: .15, rbend: 2.25 + .12 * S(PI * gb * 4), lraise: .2, turn: .05 * S(PI * gb * 4), bounce: beatBounce(gb, .015 * c.H) }),
  wash: (gb, lb, c) => ({ lfwd: 1.1, rfwd: 1.1, lraise: -.1 + .12 * S(PI * gb * 4), rraise: -.1 - .12 * S(PI * gb * 4), lbend: 1.0, rbend: 1.0, bounce: beatBounce(gb, .015 * c.H) }),
  eat: (gb, lb, c) => { const u = ab(S(PI * gb / 2)); return { rfwd: .7 + .3 * u, rbend: 1.2 + 1.1 * u, lraise: .2, nod: -.05 }; },
  row: (gb, lb, c) => { const a = S(PI * gb); return { lfwd: .9 + .5 * a, rfwd: .9 + .5 * a, lbend: .9 - .6 * a, rbend: .9 - .6 * a, tlean: .12 * a }; },
  swim: (gb, lb, c) => ({ lraise: PI * ((gb / 2) % 1) * 2, rraise: PI * (((gb / 2) + .5) % 1) * 2, lean: .2, bounce: beatBounce(gb, .02 * c.H) }),
  stomp: (gb, lb, c) => { const a = S(PI * gb); return { lleg: .7 * Math.max(0, a), rleg: .7 * Math.max(0, -a), bounce: beatBounce(gb, .04 * c.H), lraise: .5, rraise: .5, lbend: 1.4, rbend: 1.4, brow: -.5 }; },
  tiptoe: (gb, lb, c) => ({ lift: .04 * c.H + .02 * c.H * S(PI * gb), lfwd: .3, rfwd: .3, lbend: 1.6, rbend: 1.6, lraise: .3, rraise: .3, sway: .06 * S(PI * gb) }),
  cheer: (gb, lb, c) => ({ lift: ab(S(PI * gb)) * .08 * c.H, lraise: 2.7, rraise: 2.7, lbend: .1, rbend: .1, brow: 1.4 }),
  // non-human specials
  sparkle: (gb) => ({ pulse: .08 * ab(S(PI * gb)), glow: 3, glowAmt: .8, sway: .15 * S(PI * gb / 2) }),
  glow: (gb) => ({ pulse: .05 + .05 * S(PI * gb), glow: 5, glowAmt: 1 }),
  twinkle: (gb) => ({ pulse: .1 * ab(S(PI * gb * 2)), glow: 2.5, glowAmt: .6, yaw2: .3 * S(PI * gb) }),
  wag: (gb, lb, c) => ({ bounce: beatBounce(gb, .03 * c.H), wag: 1.5, tilt: .2 * S(PI * gb / 2), step: .3 * S(PI * gb), ear: .3 * S(PI * gb) }),
};
ACTIONS.default = ACTIONS.idle;
ACTIONS.spin_star = (gb, lb) => ({ yaw2: PI * lb, glow: 2.5, glowAmt: .6 });
