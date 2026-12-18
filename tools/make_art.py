"""Generates the animated Rabupura aerial illustration (SVG) used on the home and project pages.
Run:  python3 tools/make_art.py   -> prints the written file name (hashed). Then update ART in tools/build_pages.py."""
import hashlib, math, os, random

W, H = 1600, 760
HX, HY = 800, 318                      # horizon centre
random.seed(7)

def P(u, v):                           # u in [-1,1] lateral, v in [0,1] far -> near
    s = 0.36 + 0.95 * v
    return (HX + u * 560 * s, HY + 20 + 430 * (v ** 1.12))
def pts(ps): return " ".join(f"{x:.1f},{y:.1f}" for x, y in ps)
def poly(ps, fill, extra=""): return f'<polygon points="{pts(ps)}" fill="{fill}" {extra}/>'

o = []
a = o.append
a(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" role="img" aria-label="Illustration of Shri Ram Enclave at Rabupura with Film City, Jewar Airport, university, F1 circuit and Yamuna Expressway around it">')
a('''<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd9bd"/><stop offset=".55" stop-color="#ffecd8"/><stop offset="1" stop-color="#fff7ec"/></linearGradient>
<linearGradient id="gr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9e8bd"/><stop offset="1" stop-color="#9cc47a"/></linearGradient>
<radialGradient id="sun" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff3d6"/><stop offset=".35" stop-color="#ffb066" stop-opacity=".95"/><stop offset="1" stop-color="#ff7a1a" stop-opacity="0"/></radialGradient>
<linearGradient id="hill1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8c9ad"/><stop offset="1" stop-color="#f0dcc4"/></linearGradient>
<linearGradient id="beam" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff6bd" stop-opacity=".85"/><stop offset="1" stop-color="#fff6bd" stop-opacity="0"/></linearGradient>
<filter id="sh" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="5" stdDeviation="5" flood-color="#5a3a1a" flood-opacity=".25"/></filter>
<path id="plane" d="M0 0 L24 -3 L30 -2 L36 0 L30 2 L24 3 Z M10 -1 L2 -20 L7 -20 L19 -2 Z M10 1 L2 20 L7 20 L19 2 Z M-2 0 L-8 -8 L-4 -8 L3 -1 Z M-2 0 L-8 8 L-4 8 L3 1 Z" fill="#fff" stroke="#c9b9a6" stroke-width=".8"/>
<style>
.cl{animation:dr 60s linear infinite}.cl.b{animation-duration:85s;animation-delay:-30s}.cl.c{animation-duration:110s;animation-delay:-70s}
@keyframes dr{from{transform:translateX(-260px)}to{transform:translateX(1900px)}}
.glow{animation:gl 2.4s ease-in-out infinite alternate}.glow:nth-child(2n){animation-delay:-1.2s}
@keyframes gl{from{opacity:.35}to{opacity:1}}
.rays{transform-origin:150px 128px;animation:rt 70s linear infinite}@keyframes rt{to{transform:rotate(360deg)}}
.bm{transform-box:fill-box;transform-origin:50% 100%;animation:sw 4.2s ease-in-out infinite alternate}.bm.r{animation-delay:-2.1s}
@keyframes sw{from{transform:rotate(-24deg)}to{transform:rotate(24deg)}}
.pill{animation:fl 5s ease-in-out infinite alternate}.pill:nth-of-type(2n){animation-delay:-2.5s}
@keyframes fl{from{transform:translateY(0)}to{transform:translateY(-6px)}}
.dash{stroke-dasharray:14 12;animation:ds 1.2s linear infinite}@keyframes ds{to{stroke-dashoffset:-26}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
</defs>''')
# sky, sun
a(f'<rect width="{W}" height="{HY + 30}" fill="url(#sky)"/>')
a('<g class="rays" opacity=".55">' + "".join(f'<path d="M150 128 L{150 + 520 * math.cos(math.radians(i * 15)):.0f} {128 + 520 * math.sin(math.radians(i * 15)):.0f} L{150 + 520 * math.cos(math.radians(i * 15 + 5)):.0f} {128 + 520 * math.sin(math.radians(i * 15 + 5)):.0f}Z" fill="#fff3d6" opacity=".5"/>' for i in range(24)) + '</g>')
a('<circle cx="150" cy="128" r="150" fill="url(#sun)"/><circle cx="150" cy="128" r="46" fill="#fff3d6"/>')
# clouds
def cloud(x, y, s, cls):
    return f'<g class="cl {cls}" opacity=".9"><g transform="translate({x} {y}) scale({s})"><ellipse cx="0" cy="0" rx="70" ry="22" fill="#fff"/><ellipse cx="-34" cy="-14" rx="34" ry="22" fill="#fff"/><ellipse cx="14" cy="-22" rx="40" ry="26" fill="#fff"/></g></g>'
a(cloud(0, 90, 1.0, "") + cloud(0, 170, .7, "b") + cloud(0, 60, .55, "c"))
# far hills
a(f'<path d="M0 {HY - 20} C200 {HY - 70} 380 {HY - 30} 560 {HY - 52} S 980 {HY - 76} 1200 {HY - 40} S 1500 {HY - 62} 1600 {HY - 30} V{HY + 40} H0Z" fill="url(#hill1)" opacity=".8"/>')
# ground
a(f'<rect y="{HY}" width="{W}" height="{H - HY}" fill="url(#gr)"/>')
# faint field stripes
for i in range(12):
    v0, v1 = i / 12, (i + 1) / 12
    if i % 2 == 0: a(poly([P(-1.8, v0), P(1.8, v0), P(1.8, v1), P(-1.8, v1)], "#ffffff", 'opacity=".05"'))

# ---- expressway (left) ----
cx = [(430, HY + 6), (330, HY + 120), (190, HY + 260), (20, HY + 430), (-130, HY + 600)]
def band(wfar, wnear):
    left, right = [], []
    for i, (x, y) in enumerate(cx):
        t = i / (len(cx) - 1); w = wfar + (wnear - wfar) * t ** 1.4
        left.append((x - w, y)); right.append((x + w, y))
    return left + right[::-1]
a(poly(band(14, 120), "#4a4d55", 'filter="url(#sh)"'))
a(poly(band(11, 108), "#565a63"))
a("<polyline points=\"" + pts(cx) + "\" fill=\"none\" stroke=\"#f3c942\" stroke-width=\"3\" class=\"dash\"/>")
mp = "M" + " L".join(f"{x:.0f} {y:.0f}" for x, y in cx)
a(f'<path id="exr" d="{mp}" fill="none"/>')
cols = ["#ff5a00", "#ffffff", "#2b6cb0", "#d83a3a", "#f2c230", "#1d1612"]
for i in range(7):
    c = cols[i % len(cols)]; d = 7 + (i % 3); off = -(i * 1.7)
    a(f'<g><rect x="-9" y="-5" width="18" height="10" rx="3" fill="{c}"/><rect x="-3" y="-4" width="8" height="8" rx="2" fill="#2a2d33" opacity=".55"/><animateMotion dur="{d}s" begin="{off:.1f}s" repeatCount="indefinite" rotate="auto" keyPoints="0;1" keyTimes="0;1" calcMode="linear"><mpath href="#exr"/></animateMotion></g>')
a('<g transform="translate(110 520) rotate(-47)"><g class="pill"><rect x="-95" y="-17" width="190" height="34" rx="17" fill="#0b6b3a" stroke="#fff" stroke-width="2"/><text x="0" y="6" text-anchor="middle" font-family="system-ui,Segoe UI,Roboto,sans-serif" font-weight="800" font-size="15" fill="#fff">YAMUNA EXPRESSWAY</text></g></g>')

# ---- far landmarks on the horizon ----
# Airport (left-centre)
a('<g transform="translate(560 0)"><rect x="-180" y="%d" width="360" height="6" fill="#5a5d66"/><rect x="-170" y="%d" width="340" height="1.6" fill="#fff" class="dash"/>' % (HY + 22, HY + 24) +
  f'<rect x="-60" y="{HY - 10}" width="110" height="22" fill="#eef1f5" stroke="#cfd5dd"/><rect x="-66" y="{HY - 16}" width="122" height="8" fill="#2f6f9f"/><rect x="82" y="{HY - 46}" width="9" height="58" fill="#e8e8ee"/><rect x="76" y="{HY - 56}" width="21" height="12" rx="3" fill="#9fc7d8"/></g>')
a('<g><use href="#plane" transform="scale(.9)"/><animateMotion dur="16s" repeatCount="indefinite" rotate="auto" path="M-100 250 C 220 90 520 150 640 262 S 880 250 1000 150"/></g>')
# University (centre-right)
a(f'<g transform="translate(1080 {HY - 4})" filter="url(#sh)"><rect x="-90" y="-26" width="180" height="30" fill="#f3e9dc"/><rect x="-34" y="-46" width="68" height="50" fill="#efe2d0"/>' +
  "".join(f'<rect x="{-30 + i * 12}" y="-30" width="4" height="34" fill="#fff"/>' for i in range(6)) +
  '<path d="M-26 -46 A26 26 0 0 1 26 -46 Z" fill="#ff8a3d"/><rect x="-1" y="-84" width="2" height="16" fill="#fff"/><rect x="-60" y="-34" width="22" height="38" fill="#efe2d0"/><rect x="38" y="-34" width="22" height="38" fill="#efe2d0"/>'
  '<rect x="100" y="-60" width="2.4" height="64" fill="#fff"/><path d="M102 -60 h20 l-4 7 l4 7 h-20z" fill="#ff5a00"><animateTransform attributeName="transform" type="skewY" values="-4;4;-4" dur="1.6s" repeatCount="indefinite"/></path></g>')
# Film City (right)
a(f'<g transform="translate(1330 {HY - 2})" filter="url(#sh)"><rect x="-80" y="-36" width="160" height="40" fill="#2b2d33"/><rect x="-84" y="-42" width="168" height="8" fill="#ff6a1a"/><rect x="-14" y="-24" width="28" height="28" fill="#14151a"/><rect x="-104" y="-58" width="16" height="62" fill="#e8dccb"/>'
  '<g transform="translate(60 -8)"><rect x="0" y="-26" width="38" height="26" fill="#17181c"/><g transform="rotate(-16 0 -26)"><rect x="0" y="-38" width="38" height="11" fill="#17181c"/>' + "".join(f'<rect x="{3 + i * 8}" y="-38" width="4" height="11" fill="#fff"/>' for i in range(4)) + '<animateTransform attributeName="transform" type="rotate" values="-22 0 -26;0 0 -26;-22 0 -26" dur="2.6s" repeatCount="indefinite"/></g></g>'
  '<path class="bm" d="M-60 0 L-86 -160 L-34 -160Z" fill="url(#beam)"/><path class="bm r" d="M60 0 L34 -160 L86 -160Z" fill="url(#beam)"/></g>')
# F1 circuit (far right)
trk = "M1440 318 C1520 300 1560 326 1520 346 C1490 360 1450 340 1420 352 C1380 366 1370 332 1440 318Z"
a(f'<path d="{trk}" fill="none" stroke="#4a4d56" stroke-width="12" stroke-linejoin="round"/><path d="{trk}" fill="none" stroke="#fff" stroke-width="2" class="dash"/><rect x="1400" y="368" width="70" height="12" fill="#e8e4dc"/><rect x="1396" y="364" width="78" height="5" fill="#ff6a1a"/>')
a(f'<path id="f1p" d="{trk}" fill="none"/>')
a('<g><rect x="-7" y="-3" width="14" height="6" rx="2" fill="#e23a2e"/><animateMotion dur="3.4s" repeatCount="indefinite" rotate="auto"><mpath href="#f1p"/></animateMotion></g>')

# ---- project layout ----
a(poly([P(-.92, .17), P(.92, .17), P(1.0, .98), P(-1.0, .98)], "#e8f1d4", 'filter="url(#sh)"'))
cols_n, rows_n = 8, 6
plot_cols = ["#fff4e6", "#ffe0c2", "#ffd0a6", "#f2f7de", "#e1efc6", "#ffe9d4"]
road_u = 0.0
for r in range(rows_n):
    v0 = 0.22 + r * 0.118; v1 = v0 + 0.088
    for c in range(cols_n):
        u0 = -0.88 + c * 0.22; u1 = u0 + 0.19
        if u0 < road_u < u1 + 0.03 or abs((u0 + u1) / 2 - road_u) < 0.12: continue
        a(poly([P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)], plot_cols[(r * 3 + c) % len(plot_cols)], 'stroke="#ffffff" stroke-width="1.2"'))
# roads
a(poly([P(-.92, .2), P(.92, .2), P(.92, .22), P(-.92, .22)], "#5a5d66"))
for r in range(rows_n + 1):
    v = 0.205 + r * 0.118 - 0.018
    a(poly([P(-.92, v), P(.92, v), P(.92, v + .02), P(-.92, v + .02)], "#5f636c"))
a(poly([P(-.09, .17), P(.09, .17), P(.12, .98), P(-.12, .98)], "#50535b"))
a(f'<polyline points="{pts([P(0, .17), P(0, .98)])}" stroke="#f3c942" stroke-width="2.4" fill="none" class="dash"/>')
# park + temple (centre pockets)
pk = [P(-.40, .62), P(-.14, .62), P(-.14, .8), P(-.40, .8)]
a(poly(pk, "#7fbf6a", 'stroke="#fff" stroke-width="1.4"'))
pc = P(-.27, .71); a(f'<ellipse cx="{pc[0]:.0f}" cy="{pc[1]:.0f}" rx="40" ry="13" fill="none" stroke="#f1e2c6" stroke-width="3.4"/>')
for k in range(7):
    ang = k / 7 * 6.283; a(f'<circle cx="{pc[0] + 52 * math.cos(ang):.0f}" cy="{pc[1] + 19 * math.sin(ang):.0f}" r="7" fill="#3f8a55"/>')
tp = P(.27, .71)
a(f'<g transform="translate({tp[0]:.0f} {tp[1]:.0f})" filter="url(#sh)"><rect x="-26" y="-16" width="52" height="20" fill="#ffe3c4"/><path d="M-20 -16 L0 -52 L20 -16Z" fill="#ff7a1a"/><rect x="-1.4" y="-66" width="2.8" height="16" fill="#c0392b"/><path d="M1.4 -66 l12 4 l-12 4z" fill="#ff5a00"/><rect x="-6" y="-8" width="12" height="12" fill="#8a4a1d"/></g>')
# trees around
for _ in range(54):
    u = random.uniform(-1.12, 1.12); v = random.uniform(.16, .99)
    if abs(u) < .94 and v > .2 and v < .96: continue
    x, y = P(u, v); r = 5 + 8 * v
    a(f'<circle cx="{x:.0f}" cy="{y + r:.0f}" r="{r * .9:.0f}" fill="#000" opacity=".1"/><circle cx="{x:.0f}" cy="{y:.0f}" r="{r:.0f}" fill="{random.choice(["#4f9a5b", "#5fae6b", "#3f8a55", "#76b872"])}"/>')
# solar pole lights along main road
for k in range(7):
    v = .26 + k * .11
    for s in (-1, 1):
        x, y = P(s * .115, v); a(f'<rect x="{x - 1:.0f}" y="{y - 20:.0f}" width="2" height="20" fill="#3b3d42"/><circle class="glow" cx="{x:.0f}" cy="{y - 22:.0f}" r="5.5" fill="#ffe9a8"/>')
# gate
g = P(0, .985)
a(f'<g transform="translate({g[0]:.0f} {g[1] - 8:.0f})" filter="url(#sh)"><rect x="-96" y="-84" width="26" height="86" rx="4" fill="#ffe3c4"/><rect x="70" y="-84" width="26" height="86" rx="4" fill="#ffe3c4"/><rect x="-102" y="-96" width="38" height="14" rx="3" fill="#ff6a1a"/><rect x="64" y="-96" width="38" height="14" rx="3" fill="#ff6a1a"/><path d="M-70 -62 Q0 -118 70 -62 L70 -44 Q0 -98 -70 -44Z" fill="#ff6a1a"/><text x="0" y="-62" text-anchor="middle" font-family="system-ui,Segoe UI,Roboto,sans-serif" font-weight="800" font-size="15" fill="#fff" letter-spacing="1.5">SHRI RAM ENCLAVE</text></g>')

# ---- callout pills ----
def pill(x, y, name, dist, delay):
    w = 44 + max(len(name) * 9.4, 100)
    return (f'<g transform="translate({x} {y})"><g class="pill" style="animation-delay:{delay}s"><rect x="{-w / 2:.0f}" y="-23" width="{w:.0f}" height="46" rx="23" fill="#1d1612" opacity=".94"/><circle cx="{-w / 2 + 22:.0f}" cy="0" r="8" fill="#ff5a00"/><circle cx="{-w / 2 + 22:.0f}" cy="0" r="3" fill="#fff"/>'
            f'<text x="{-w / 2 + 38:.0f}" y="-2" font-family="system-ui,Segoe UI,Roboto,sans-serif" font-weight="800" font-size="14.5" fill="#fff">{name}</text><text x="{-w / 2 + 38:.0f}" y="14" font-family="system-ui,Segoe UI,Roboto,sans-serif" font-weight="700" font-size="12" fill="#ffb27c">{dist}</text><path d="M0 23 v16" stroke="#1d1612" stroke-width="2"/></g></g>')
a(pill(560, 220, "Jewar Airport", "10 km", 0) + pill(1080, 200, "Galgotias University", "10 km", -1.2) + pill(1290, 206, "Film City", "4 km", -2.4) + pill(1470, 274, "Buddh Circuit (F1)", "~15 km", -3.6))
a('</svg>')
svg = "\n".join(o)
h = hashlib.md5(svg.encode()).hexdigest()[:8]
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "assets", "img")
for f in os.listdir(out):
    if f.startswith("rabupura-aerial-") and f.endswith(".svg"): os.remove(os.path.join(out, f))
name = f"rabupura-aerial-{h}.svg"
open(os.path.join(out, name), "w", encoding="utf-8").write(svg)
print(name, len(svg))
