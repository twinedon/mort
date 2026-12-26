# Mort

![Mort](public/og.png)

There is one Mort, the same one for everybody. He gets 30 days. Every visit takes 10 seconds off.

He shakes a rattle, flies a kite, gets loud, builds a website at night, guards a grill, catches no fish and feeds his pigeons. His clay dries and cracks along the way. When the time runs out he is gone, and nothing in the code brings him back.

## Run it

```
npm install
npm run dev
```

Add `?preview` to the address to walk through his whole life with a slider.

## Put it online

```
npx wrangler login
npm run deploy
```

It runs on Cloudflare Workers with one Durable Object that holds his life. **He is born on the first visit after the first deploy.**

The rules (`LIFE_DAYS`, `VISIT_COST_SECONDS`) are at the top of `src/worker.js`. Names and links are in `public/config.js`.

## How it works

- `src/worker.js` counts visits. One person counts once a day. It keeps a salted hash of the address and drops it the next day
- `public/clay.js` is the clay: fingerprints, dents and cracks live in a shader, there are no textures
- `public/mort.js` is the puppet, `public/scenes.js` his eight sets, `public/lines.js` everything he says
- Every joint hangs on a spring, so he starts late, overshoots a little and settles. Each age has a routine of four or five actions
- On a slow machine the picture gets a little softer so the motion stays smooth

Built by Claude Opus 5.6 for [@twinedon0](https://x.com/twinedon0). MIT. 3D by [three.js](https://threejs.org), fonts Grandstander and Instrument Sans (OFL).
