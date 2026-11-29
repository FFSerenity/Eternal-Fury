# Where the camp's things stand (Nov 28, for the repaint that draws the joins itself): every placed prop in the clearing read out of
# the game — its name, place, turn, scale and its model's footprint (bounds in x / z) — as JSON, for layoutmap2.py.
# python3 footprints.py out.json   (the game served on :8765)
import asyncio, sys, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        pg = await b.new_page(viewport={'width': 800, 'height': 600})
        await pg.add_init_script("if (!sessionStorage.getItem('seeded')) { localStorage.clear(); localStorage.setItem('graveTamerLang', 'zh'); sessionStorage.setItem('seeded', '1'); }")
        await pg.add_init_script("window.__BS = new Set(); let _g; Object.defineProperty(window, '__gt', { configurable: true, get() { return _g; }, set(v) { _g = v; const P = v.PropBatch.prototype, add = P.add; P.add = function (...a) { __BS.add(this); return add.apply(this, a); }; } });")
        await pg.goto('http://localhost:8765/index.html?mode=pact&rs=1'); await pg.wait_for_function('window.__gt && __gt.A.ready && __gt.G.floor', timeout=90000)
        await pg.click('#bStart'); await pg.wait_for_timeout(1500)
        d = await pg.evaluate("""(() => { const out = [];
          for (const B of __BS) for (const [n, L] of Object.entries(B.items)) { const g = __gt.propGeo(n); if (!g) continue; const bx = g.box;
            for (const it of L) { const [x, y, z, r, sx, sy, sz] = it; if (x < 6.5 || x > 33.5 || z < 6.5 || z > 33.5) continue;
              out.push({ n, x, z, r, sx, sz, h: (bx.max.y - bx.min.y) * sy, box: [bx.min.x, bx.min.z, bx.max.x, bx.max.z] }); } }
          // each model's real foot: its triangles cut at a little above its lowest point (6% of its height, at least 4 cm) and laid
          // flat — the pieces that are left, as polygons in its own x / z (a lantern's post, not its arm; a gate's pillars)
          const feet = {}; for (const o of out) { if (feet[o.n]) continue; const g = __gt.propGeo(o.n), G = g.geo; if (!G) continue;
            const P = G.attributes.position, I = G.index, y0 = g.box.min.y, H = g.box.max.y - y0, lim = y0 + Math.max(0.06 * H, 0.04 * H / o.h), polys = [];
            const nt = I ? I.count / 3 : P.count / 3, vi = k => I ? I.getX(k) : k;
            for (let t = 0; t < nt; t++) { const V = [0, 1, 2].map(j => { const i = vi(t * 3 + j); return [P.getX(i), P.getY(i), P.getZ(i)]; });
              if (Math.min(V[0][1], V[1][1], V[2][1]) > lim) continue; const C = [];
              for (let j = 0; j < 3; j++) { const A = V[j], B = V[(j + 1) % 3], ia = A[1] <= lim, ib = B[1] <= lim; if (ia) C.push([A[0], A[2]]);
                if (ia !== ib) { const f = (lim - A[1]) / (B[1] - A[1]); C.push([A[0] + (B[0] - A[0]) * f, A[2] + (B[2] - A[2]) * f]); } }
              let ar = 0; for (let j = 0; j < C.length; j++) { const p = C[j], q = C[(j + 1) % C.length]; ar += p[0] * q[1] - q[0] * p[1]; }
              if (Math.abs(ar) > 1e-7) polys.push(C.map(p => [+p[0].toFixed(4), +p[1].toFixed(4)])); }
            feet[o.n] = polys; }
          const C = __gt.G.floor.crypt; return { props: out, feet, crypt: C, gates: (__gt.G.floor.gates || []).map(g => ({ x: g.x, z: g.z, rot: g.rot })) }; })()""")
        json.dump(d, open(sys.argv[1], 'w'), indent=0); print(len(d['props']), 'props'); await b.close()
asyncio.run(main())
