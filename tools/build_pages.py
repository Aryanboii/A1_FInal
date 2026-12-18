#!/usr/bin/env python3
"""Generates the static, Rabupura-focused pages into A1_FInal-main/public."""
import math
import json, re, os, html

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public")
BASE = "https://www.a1infratech.in"
LASTMOD = "2026-12-16"
CSS = "/assets/css/a1-v5.css"
FONT = "https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..800&display=swap"
OG = BASE + "/assets/img/og-home-a33da394.jpg"

HERO_JPG = "/assets/img/rabupura-hero-new-cba34b0f.jpg"
HERO_WEBP = "/assets/img/rabupura-hero-new-cba34b0f.webp"
HERO_WEBP_S = "/assets/img/rabupura-hero-720.webp"
PLAN_JPG = "/assets/img/rabupura-layout-plan-4646ba6a.jpg"
PLAN_WEBP = "/assets/img/rabupura-layout-plan-4646ba6a.webp"

P_PROJECT = "/shri-ram-enclave-rabupura"
P_JEWAR = "/plots-near-jewar-airport"
P_FAQ = "/rabupura-plot-faqs"
P_DEV = "/development"

def esc(s): return html.escape(s, quote=True)

def picture(jpg, webp, alt, w, h, cls="", lazy=True, small=None, prio=False):
    attrs = f'alt="{esc(alt)}" width="{w}" height="{h}"'
    if lazy and not prio: attrs += ' loading="lazy" decoding="async"'
    if prio: attrs += ' fetchpriority="high" decoding="async"'
    src = ""
    if small: src += f'<source type="image/webp" media="(max-width:620px)" srcset="{small}">'
    src += f'<source type="image/webp" srcset="{webp}">'
    return f'<picture>{src}<img src="{jpg}" {attrs}></picture>'

# ---------------------------------------------------------------- shared content
VIDEOS = [
    ("Green frontage &amp; plantation", "rabupura-1-34a17091.mp4", "rabupura-1-7b518b40.jpg"),
    ("Internal road &amp; site office", "rabupura-2-334d3505.mp4", "rabupura-2-181cf393.jpg"),
    ("Landscaped entrance with potted plants", "rabupura-3-13d706be.mp4", "rabupura-3-8f30218d.jpg"),
    ("Lawn &amp; site walk-through", "rabupura-4-74756dbe.mp4", "rabupura-4-50d7dd11.jpg"),
    ("Road development in progress", "rabupura-5-04e13ec4.mp4", "rabupura-5-d874bf6d.jpg"),
    ("Paved road lined with plants", "rabupura-6-6e37fb0b.mp4", "rabupura-6-39edf088.jpg"),
    ("Site office &amp; approach road", "rabupura-7-ebe45a80.mp4", "rabupura-7-52320531.jpg"),
]
DIST = [("Film City", "4 km", 1), ("Jhajhar Road", "5 km", 0), ("Bulandshahr Road", "5 km", 0), ("Yamuna Expressway", "5 km", 0),
        ("Yamuna Gaurcity", "8 km", 0), ("Galgotias University", "10 km", 0), ("Jewar Airport (Noida Intl.)", "10 km", 1)]

FAQS = {
 "Plots &amp; best deals": [
  ("How do I get the best deal on a plot in Rabupura?",
   "Share your budget and requirement once through our enquiry form. Our team will call you with the plots that match your budget, the current payment plan and availability at Shri Ram Enclave, Rabupura, and can arrange a free site visit."),
  ("What plot sizes are available at Shri Ram Enclave?",
   "Plot sizes range from about 58 to 508 sq. yd., and most plots are 100 sq. yd. The planned layout has 180+ plots in total."),
  ("Which plot size suits my budget?",
   "Most plots at Shri Ram Enclave are 100 sq. yd., with smaller and larger plots also available. Tell us your budget and requirement and our team will suggest the plots that fit, along with current availability."),
 ],
 "Location &amp; connectivity": [
  ("Where is Rabupura?",
   "Rabupura is in Gautam Buddha Nagar (Greater Noida), Uttar Pradesh, close to the Yamuna Expressway. Shri Ram Enclave is located at Rabupura, about 10 km from the Jewar (Noida International) Airport site as per the layout plan."),
  ("How far is Rabupura from Jewar Airport and the Yamuna Expressway?",
   "As per the layout plan, Jewar Airport (Noida Intl.) is about 10 km away and the Yamuna Expressway is about 5 km away. Film City is about 4 km, Jhajhar Road and Bulandshahr Road about 5 km each. Distances are approximate."),
  ("What is near Shri Ram Enclave?",
   "Nearby landmarks include Film City, Yamuna Gaurcity, Galgotias University and the Buddh International (F1) Circuit, along with several colleges and universities."),
 ],
 "Visiting &amp; buying": [
  ("Can I visit the site before booking?",
   "Yes. There is an on-site sales office at the project, and we arrange free site visits. Use the enquiry form to book a visit and our team will call you to fix a time."),
  ("Is Shri Ram Enclave ready for possession?",
   "Shri Ram Enclave is an upcoming plotted project, and development work such as roads and plantation is visible in our site videos. Please ask our team for the latest development status before you decide."),
  ("What is the booking and payment process?",
   "Enquire online, visit the site, pick a plot from the layout, and our team will explain the payment plan and paperwork. Please read all documents carefully and verify them before paying any amount."),
  ("Can I get a home loan for a plot here?",
   "Loan eligibility for plots depends on the lender and on the project's approvals. Please check with your bank or lender, and our team can share the project documents they ask for."),
 ],
 "Documents &amp; approvals": [
  ("Which documents should I check before buying a plot?",
   "Ask to see the ownership (title) documents, the approved layout plan, the proposed sale deed or registry draft, any RERA or authority registration that applies, and an encumbrance or no-dues certificate. Verify them independently, ideally with a property lawyer."),
  ("Will I get a registry for my plot?",
   "Registration of the sale deed is part of a standard plot purchase. Our team explains the registry process, timelines and charges for Shri Ram Enclave when you enquire. Please confirm these in writing before booking."),
 ],
 "About the developer": [
  ("Who is selling Shri Ram Enclave?",
   "The project is marketed by A1 Infratech and HVR Infratech Pvt. Ltd. from the corporate office at G-19, 3rd floor, Sector 16, Noida (near metro station, gate no. 3)."),
  ("Can I become a channel partner for Rabupura plots?",
   "Yes. Agents and advisors can earn ₹1 Lakh+ commission per sale on Rabupura plots. Terms and conditions apply, and commission is paid after the sale closes."),
 ],
}
HOME_FAQ = [FAQS["Plots &amp; best deals"][0], FAQS["Plots &amp; best deals"][1], FAQS["Location &amp; connectivity"][1], FAQS["Visiting &amp; buying"][0], FAQS["Documents &amp; approvals"][0]]

def plain(s): return html.unescape(re.sub(r"<[^>]+>", "", s))

def faq_html(items):
    return '<div class="hr-faq">' + "".join(f'<details class="hr-q"><summary>{q}</summary><p>{a}</p></details>' for q, a in items) + '</div>'

def vids_html(cls=''):
    out = ""
    for t, mp4, jpg in VIDEOS:
        out += (f'<button class="vt rv" aria-label="Play video: {t}" data-v="/assets/vid/{mp4}">'
                f'<img src="/assets/vid/{jpg}" alt="" loading="lazy" decoding="async" width="360" height="480"><span class="ply">▶</span><b>{t}</b></button>')
    return f'<div class="vs {cls}">{out}</div>'

def map_card():
    return ('<div class="mcard rv" id="map"><h3>Shri Ram Enclave on the map</h3>'
            '<iframe title="Map: Shri Ram Enclave, Rabupura, Greater Noida" loading="lazy" referrerpolicy="no-referrer-when-downgrade" '
            'src="https://www.google.com/maps?q=28.2586583,77.61398&z=16&hl=en&output=embed"></iframe>'
            '<div class="mi"><p>Rabupura (G.B. Nagar), Greater Noida, Uttar Pradesh, close to the Yamuna Expressway and the Jewar Airport belt.</p>'
            '<div class="btns"><a class="btn sm" href="https://www.google.com/maps?q=28.2586583,77.61398&z=17&hl=en" target="_blank" rel="noopener">Open in Google Maps <i>→</i></a>'
            '<a class="btn o sm" href="https://www.google.com/maps/dir/?api=1&destination=28.2586583,77.61398" target="_blank" rel="noopener">Get directions</a></div></div></div>')

def plan_card():
    return ('<div class="mcard rv"><h3>Layout plan</h3><button class="dt" aria-label="View layout plan: Shri Ram Enclave">'
            + picture(PLAN_JPG, PLAN_WEBP, "Layout plan of Shri Ram Enclave residential plots, Rabupura, Greater Noida", 1500, 1800)
            + '<b>Tap to enlarge</b></button></div>')

def dist_list():
    return '<ul class="dist">' + "".join(f'<li class="{"hl" if h else ""}"><span>{n}</span><b>{d}</b></li>' for n, d, h in DIST) + '</ul>'

def cta_band(title='Come see it <em>before others do.</em>', text='Tell us your budget and requirement. Our team will call you and arrange a free site visit at Rabupura.'):
    sw = ('<svg class="sw" viewBox="0 0 1200 500" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d="M-40 380C120 520 260 240 140 200C20 160 60 380 260 360C460 340 520 60 700 120C880 180 700 360 820 380C960 404 1000 120 1240 160" fill="none" stroke="rgba(255,255,255,.16)" stroke-width="46" stroke-linecap="round" stroke-linejoin="round"/></svg>')
    return (f'<section class="sec" style="padding-bottom:0"><div class="cta rv">{sw}<div><h2>{title}</h2><p>{text}</p></div>'
            '<div class="btns"><button class="btn" data-open="customer">Book a free site visit <i>→</i></button></div></div></section>')

def partner_strip():
    return ('<section class="sec" style="padding-bottom:0"><div class="wrap"><div class="strip rv"><div><span class="eyebrow">Channel partners</span>'
            '<h3 style="margin-top:10px">Sell Rabupura plots. Earn ₹1 Lakh+ per sale.</h3>'
            '<p>Agents and advisors bring the buyers; we handle the project, paperwork and site visits. Commission is paid after the sale closes. Terms &amp; conditions apply.</p></div>'
            '<button class="btn o" data-open="partner">Become a channel partner</button></div></div></section>')

NAV = [(P_PROJECT, "The Project"), (P_DEV, "Development"), (P_JEWAR, "Location"), (P_PROJECT + "#gallery", "Gallery"), (P_FAQ, "FAQs"), ("/#about", "About")]

def header(cur):
    links = "".join(f'<a href="{h}"{" aria-current=\"page\"" if h == cur else ""}>{t}</a>' for h, t in NAV)
    menu = "".join(f'<a href="{h}">{t}</a>' for h, t in NAV)
    return f'''<header id="hd">
  <div class="wrap hd">
    <a class="brand-l" href="/" aria-label="A1 Infratech - home"><img src="/assets/img/a1-logo-v3.png" alt="A1 Infratech" width="83" height="54"></a>
    <nav class="main" aria-label="Primary">{links}<button class="btn sm" data-open="customer">Enquire <i>→</i></button></nav>
    <a class="brand-r" href="/" aria-label="HVR Infratech Pvt. Ltd. - home"><img src="/assets/img/hvr-logo-v3.png" alt="HVR Infratech Pvt. Ltd." width="121" height="44"></a>
    <button id="mb" aria-expanded="false" aria-controls="mn">Menu</button>
  </div>
</header>
<div id="mn" aria-label="Menu">{menu}<div class="btns"><button class="btn" data-open="customer">Enquire now <i>→</i></button><button class="btn o" data-open="partner">Become a partner</button></div></div>
'''

FOOTER = f'''<footer>
  <div class="wrap">
    <div class="fg">
      <div><div class="logos"><img src="/assets/img/a1-logo-v3.png" alt="A1 Infratech" width="83" height="54" loading="lazy"><img src="/assets/img/hvr-logo-v3.png" alt="HVR Infratech Pvt. Ltd." width="121" height="44" loading="lazy"></div><p>Plots at Shri Ram Enclave, Rabupura, near Jewar Airport. Land. Legacy. Lifestyle.</p></div>
      <div><b>Rabupura</b><ul><li><a href="{P_PROJECT}">Shri Ram Enclave plots</a></li><li><a href="{P_DEV}">Development updates</a></li><li><a href="{P_JEWAR}">Plots near Jewar Airport</a></li><li><a href="{P_FAQ}">Buyer FAQs</a></li><li><a href="{P_PROJECT}#gallery">Site videos</a></li></ul></div>
      <div><b>Company</b><ul><li><a href="/#about">About us</a></li><li><a href="/hiring">Careers</a></li><li><a href="#" data-open="partner">Channel partners</a></li></ul>
        <b style="margin-top:22px">Corporate office</b><p style="margin-top:0">G-19, 3rd floor, Sector 16, Noida, near metro station gate no. 3</p><b style="margin-top:20px">Udyam Registration No.</b><p style="margin-top:0">UDYAM-DL-07-0023561</p></div>
    </div>
    <p class="dis">Photos and videos are site and developer-brochure material; brochure renders are conceptual. Prices, distances, travel times, amenities and benefits are indicative, per developer information, and subject to change without notice. Rental, appreciation and return potential are not guaranteed. Not an offer or contract. Please verify RERA registration and approvals before purchase. T&amp;Cs apply. © A1 Infratech · HVR Infratech Pvt. Ltd.</p>
    <p class="cr">Created by <a href="">Aryan</a></p>
  </div>
  <div class="wm" aria-hidden="true">HVR</div>
</footer>

<div class="sb" id="sb"><button class="a" data-open="customer">Enquire now</button><button class="b" data-open="partner">Become a partner</button></div>
<a class="wa" id="wa" href="#" aria-label="Chat on WhatsApp" hidden><span>WhatsApp us</span></a>

<dialog id="eq" aria-label="Enquiry">
  <aside class="eq-side"><img class="bg" src="{HERO_JPG}" alt="" loading="lazy"><div class="lgw"><img class="lg" src="/assets/img/hvr-logo-v3.png" alt="HVR Infratech Pvt. Ltd." width="105" height="38"></div><div><h3>Your plot in <em>Rabupura</em> awaits.</h3><ul><li>Free site visit assistance</li><li>Best deal matched to your budget</li><li>A personal call from our team</li></ul></div></aside>
  <div class="eq-main">
    <button class="x" type="button" aria-label="Close">×</button>
    <form novalidate>
      <div class="fl">
        <h3></h3><p></p>
        <label for="f-name">Full name *</label><input id="f-name" name="name" autocomplete="name">
        <label for="f-phone">Phone number *</label><input id="f-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel">
        <div class="cu"><label for="f-budget">Budget</label><select id="f-budget" name="budget"><option value="">Select your budget</option><option>Under ₹25 Lakh</option><option>₹25 – 50 Lakh</option><option>₹50 Lakh – ₹1 Crore</option><option>Above ₹1 Crore</option></select>
          <label for="f-req">Requirement</label><select id="f-req" name="requirement"><option value="">Select plot requirement</option><option>Around 100 sq. yd.</option><option>Below 100 sq. yd.</option><option>Above 100 sq. yd.</option><option>Not sure yet, need guidance</option></select></div>
        <div class="pa"><label for="f-exp">Experience in real estate / sales</label><select id="f-exp" name="experience"><option value="">Select</option><option>No experience (fresher)</option><option>Less than 1 year</option><option>1–3 years</option><option>3–5 years</option><option>5+ years</option></select><label for="f-prof">Profession</label><input id="f-prof" name="profession" placeholder="e.g. Property dealer, Insurance agent, Business owner"></div>
        <input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
        <div class="er" role="alert"></div>
        <button type="submit">Submit</button>
        <button type="button" class="skip">Skip, let me browse</button>
      </div>
      <div class="ok" hidden><h3>Thank you!</h3><p>We have received your details. Our team will contact you shortly.</p></div>
    </form>
  </div>
</dialog>
<dialog id="vw" aria-label="Media viewer"><button class="x" type="button" aria-label="Close">×</button><div id="vc"></div><p id="vt"></p></dialog>
<script src="/assets/js/ui-30b1b9d2.js" defer></script>
<script src="/assets/js/app-v6.js" defer></script>
'''

def ld(obj): return '<script type="application/ld+json">' + json.dumps(obj, ensure_ascii=False) + '</script>'

ORG = {
 "@context": "https://schema.org", "@type": "RealEstateAgent", "@id": BASE + "/#org",
 "name": "A1 Infratech", "alternateName": "HVR Infratech Pvt. Ltd.", "url": BASE + "/",
 "logo": BASE + "/assets/img/d14cbaad73.png", "image": OG,
 "description": "Residential plots at Shri Ram Enclave, Rabupura (Greater Noida), near Jewar Airport and the Yamuna Expressway.",
 "address": {"@type": "PostalAddress", "streetAddress": "G-19, 3rd Floor, Sector 16", "addressLocality": "Noida", "addressRegion": "Uttar Pradesh", "postalCode": "201301", "addressCountry": "IN"},
 "areaServed": ["Rabupura", "Greater Noida", "Gautam Buddha Nagar", "Jewar", "Noida"],
}
WEBSITE = {"@context": "https://schema.org", "@type": "WebSite", "@id": BASE + "/#website", "url": BASE + "/", "name": "A1 Infratech · Shri Ram Enclave, Rabupura", "inLanguage": "en-IN", "publisher": {"@id": BASE + "/#org"}}

def crumbs(items):
    """items: list of (name, path). Returns (html, jsonld)"""
    h = '<nav class="crumbs" aria-label="Breadcrumb">' + ' <span aria-hidden="true">/</span> '.join(
        (f'<a href="{p}">{n}</a>' if i < len(items) - 1 else f'<span aria-current="page">{n}</span>') for i, (n, p) in enumerate(items)) + '</nav>'
    j = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": i + 1, "name": n, "item": BASE + p} for i, (n, p) in enumerate(items)]}
    return h, j

def page(path, title, desc, body, schemas, cur="", pop="session", preload="", extra=""):
    url = BASE + path
    head = f'''<!DOCTYPE html>
<html lang="en-IN">
<head>
<!-- Google Tag -->
    <script async src="https://www.googletagmanager.com/gtm.js?id=GTM-5NLRK2QL"></script>
    <script>
        window.dataLayer = window.dataLayer || [];
        function gtag(){{dataLayer.push(arguments);}}
        gtag('js', new Date());
    </script>
<meta charset="utf-8">
<script>document.documentElement.className+=" js"</script>
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
<meta name="theme-color" content="#f7f0e8">
<link rel="canonical" href="{url}">
<meta name="robots" content="index,follow,max-image-preview:large">
<meta property="og:type" content="website"><meta property="og:site_name" content="A1 Infratech"><meta property="og:locale" content="en_IN">
<meta property="og:title" content="{esc(title)}"><meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{url}"><meta property="og:image" content="{OG}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="{esc(title)}"><meta name="twitter:description" content="{esc(desc)}"><meta name="twitter:image" content="{OG}">
{chr(10).join(ld(s) for s in schemas)}
<meta name="google-site-verification" content="rPzolstUT6GM4QvFprVXz3bd4ysgFq9_OYL9umG_3es" />
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="preload" as="style" href="{FONT}" onload="this.onload=null;this.rel='stylesheet'"><noscript><link rel="stylesheet" href="{FONT}"></noscript>
{preload}<link rel="stylesheet" href="{CSS}">
<link rel="icon" type="image/png" href="/assets/img/favicon-0fbfbc2c.png">
</head>
<body data-wa="" data-pop="{pop}">
'''
    out = head + header(cur) + '\n<main id="top">\n' + body + '\n</main>\n\n' + FOOTER + extra + '</body>\n</html>\n'
    fn = "index.html" if path == "/" else path.strip("/") + ".html"
    open(os.path.join(ROOT, fn), "w").write(out)
    print("wrote", fn, len(out))

# ================================================================= HOME
# ================================================================= LANDMARKS (nearby)
ART = "/assets/img/rabupura-aerial-10ce357f.svg"
NB_CSS = '<link rel="stylesheet" href="/assets/css/nearby-v1.css">'
NB_JS = '<script src="/assets/js/nearby-v1.js" defer></script>\n'
IC = {
 "film": '<rect x="3" y="9" width="18" height="11" rx="1.5"/><path d="M3 9l2.4-4.6 4.2 1-2.4 4.6M10.2 9.2l2.4-4.6 4.2 1-2.4 4.6M17.4 9.2l2-3.7 1.6.4V9"/>',
 "air": '<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>',
 "uni": '<path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>',
 "f1": '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><path d="M4 22v-7"/>',
 "exp": '<path d="M4 21 8 3M20 21 16 3M12 5v2.5M12 11v2.5M12 17v2.5"/>',
}
# key, name, distance (km), blurb, bearing (map), radius (map, illustrative)
LM = [
 ("film", "Film City", "4", "Film and media hub just minutes from the project.", 75, 205),
 ("exp", "Yamuna Expressway", "5", "Fast access to Greater Noida, Noida, Delhi NCR and Agra.", 250, 190),
 ("uni", "Galgotias University", "10", "Higher education and student life close by.", 352, 225),
 ("air", "Jewar Airport", "10", "Noida International Airport at Jewar.", 172, 232),
 ("f1", "Buddh Circuit (F1)", "~15", "India's Formula 1 race circuit in Greater Noida.", 324, 252),
]
def icon(k, cls=""): return f'<svg viewBox="0 0 24 24" aria-hidden="true" {cls}>{IC[k]}</svg>'

def marquee():
    items = "".join(f'<li>{icon(k)}<span>{n}</span><b>{d} km</b></li>' for k, n, d, _, _, _ in LM)
    return f'<div class="mq" aria-label="Landmarks near Shri Ram Enclave"><div class="mq-t"><ul>{items}</ul><ul aria-hidden="true">{items}</ul></div></div>'

def nb_map():
    cx, cy = 320, 300
    def at(b, r): a = math.radians(b); return cx + r * math.sin(a), cy - r * math.cos(a)
    o = ['<svg viewBox="0 -26 640 626" role="img" aria-label="Map showing Film City, Yamuna Expressway, Galgotias University, Jewar Airport and the Buddh F1 Circuit around Shri Ram Enclave, Rabupura (illustrative, not to scale)">']
    o.append('<defs><linearGradient id="nbr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff7ee"/><stop offset="1" stop-color="#ffe3c4"/></linearGradient></defs>')
    for r in (95, 165, 235): o.append(f'<circle class="nb-ring" cx="{cx}" cy="{cy}" r="{r}"/>')
    # expressway band (west)
    road = "M54 -10 C96 190 74 380 18 590"
    o.append(f'<path d="{road}" fill="none" stroke="#4a4d55" stroke-width="30" stroke-linecap="round"/><path d="{road}" fill="none" stroke="#f3c942" stroke-width="2.4" stroke-dasharray="10 9"/><path id="nbx" d="{road}" fill="none"/>')
    for i, c in enumerate(("#ff5a00", "#fff", "#2b6cb0", "#d83a3a", "#f2c230")):
        o.append(f'<rect x="-6" y="-3.5" width="12" height="7" rx="2" fill="{c}"><animateMotion dur="{6 + i}s" begin="-{i * 1.6}s" repeatCount="indefinite" rotate="auto"><mpath href="#nbx"/></animateMotion></rect>')
    pos = {}
    for k, n, d, _, b, r in LM:
        x, y = at(b, r)
        if k == "exp": x, y = 74, 300
        pos[k] = (x, y)
    for k, (x, y) in pos.items():
        o.append(f'<path class="nb-route" pathLength="1" d="M{cx} {cy} L{x:.0f} {y:.0f}"/><path class="nb-flow" d="M{cx} {cy} L{x:.0f} {y:.0f}"/>')
    # airport extras: runway + circling plane
    ax, ay = pos["air"]
    o.append(f'<g transform="translate({ax:.0f} {ay:.0f})"><rect x="-62" y="26" width="124" height="7" rx="3" fill="#4a4d55"/><rect x="-54" y="29" width="108" height="1.4" fill="#fff"/><path id="nbp" d="M-70 -6 a70 26 0 1 0 140 0 a70 26 0 1 0 -140 0" fill="none"/><g><path d="M0 0 L12 -2 L15 0 L12 2Z M5 -.5 L1 -10 L3.4 -10 L9 -1Z M5 .5 L1 10 L3.4 10 L9 1Z" fill="#1d1612"/><animateMotion dur="7s" repeatCount="indefinite" rotate="auto"><mpath href="#nbp"/></animateMotion></g></g>')
    # f1 mini track
    fx, fy = pos["f1"]
    ft = f"M{fx - 36:.0f} {fy + 36:.0f} c8 -14 26 -4 34 -12 s24 -4 36 -14 s0 22 -22 24 s-30 10 -48 2z"
    o.append(f'<path d="{ft}" fill="none" stroke="#4a4d55" stroke-width="7" stroke-linejoin="round"/><path d="{ft}" fill="none" stroke="#fff" stroke-width="1.4" stroke-dasharray="4 4"/><path id="nbf" d="{ft}" fill="none"/><circle r="3.6" fill="#e23a2e"><animateMotion dur="2.6s" repeatCount="indefinite"><mpath href="#nbf"/></animateMotion></circle>')
    # film beams
    mx, my = pos["film"]
    o.append(f'<g transform="translate({mx + 34:.0f} {my + 34:.0f})"><rect x="-22" y="-8" width="44" height="14" rx="2" fill="#2b2d33"/><rect x="-24" y="-12" width="48" height="5" fill="#ff6a1a"/><path class="nb-beam" d="M-14 -12 L-40 -78 L-6 -78Z"/><path class="nb-beam r" d="M14 -12 L6 -78 L40 -78Z"/></g>')
    # pins
    for k, n, d, _, b, r in LM:
        x, y = pos[k]; w = 24 + len(n) * 8.4
        ly = 46 if k in ("air", "f1", "exp") else -64
        o.append(f'<g class="nb-pin" data-k="{k}" tabindex="0" role="button" aria-label="{n}, {d} km from the project" transform="translate({x:.0f} {y:.0f})"><g class="pi"><circle class="nb-pulse" r="22"/><circle class="nb-pulse p2" r="22"/><circle r="24" fill="#fff" stroke="#ff5a00" stroke-width="3"/><g transform="translate(-12 -12)" fill="none" stroke="#ff5a00" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">{IC[k]}</g></g>'
                 f'<g class="lab" transform="translate(0 {ly})"><rect x="{-w / 2:.0f}" y="-19" width="{w:.0f}" height="38" rx="19"/><text x="0" y="-2" text-anchor="middle" font-size="13.5" fill="#fff">{n}</text><text x="0" y="13" text-anchor="middle" font-size="11.5" fill="#ffb27c">{d} km</text></g></g>')
    # centre marker
    o.append(f'<g transform="translate({cx} {cy})"><circle class="nb-pulse" r="30"/><circle class="nb-pulse p2" r="30"/><circle r="30" fill="#ff5a00"/><circle r="12" fill="#fff"/><g transform="translate(0 56)"><rect x="-86" y="-19" width="172" height="38" rx="19" fill="#ff5a00"/><text x="0" y="-2" text-anchor="middle" font-size="14" fill="#fff" font-family="system-ui,sans-serif" font-weight="800">Shri Ram Enclave</text><text x="0" y="13" text-anchor="middle" font-size="11.5" fill="#fff3e6" font-family="system-ui,sans-serif" font-weight="700">Rabupura · you are here</text></g></g>')
    o.append('</svg>')
    return "".join(o)

def nearby_section(heading='Everything you need, <em>around your plot.</em>', sub='Film City, Jewar Airport, a university, the F1 circuit and the Yamuna Expressway are all within reach of Shri Ram Enclave.'):
    cards = "".join(f'<article class="nb-card rv" data-k="{k}" tabindex="0"><span class="nb-ic">{icon(k)}</span><div><h3>{n}</h3><p>{t}</p></div><div class="nb-km">{d} km<small>from project</small></div></article>' for k, n, d, t, _, _ in LM)
    return f"""<section class="sec nb" id="nearby"><div class="wrap">
  <div class="sec-h rv"><span class="eyebrow">Nearby · Connectivity · Lifestyle</span><h2>{heading}</h2><p>{sub}</p></div>
  <div class="nb-g"><div class="nb-map rv">{nb_map()}</div><div class="nb-list">{cards}</div></div>
  <p class="note nb-note">Distances are approximate. The map is illustrative and not to scale. See them in 3D: open the explorer above and tap <b>Around</b>.</p>
  <div class="btns" style="margin-top:22px"><a class="btn" href="#explore-3d">See it in 3D <i>→</i></a><button class="btn o" data-open="customer">Book a free site visit</button></div>
</div></section>"""

def art_figure(cap="Illustration of Shri Ram Enclave and its surroundings: Film City, Jewar Airport, university, F1 circuit and Yamuna Expressway. Not to scale."):
    return f'<figure class="nb-fig rv"><img src="{ART}" alt="Illustration of Shri Ram Enclave at Rabupura with Film City, Jewar Airport, a university, the F1 circuit and the Yamuna Expressway around it" width="1600" height="760" loading="lazy" decoding="async"><figcaption>{cap}</figcaption></figure>'

def home():
    hero_img = picture(HERO_JPG, HERO_WEBP, "Entrance gate of Shri Ram Enclave residential plots at Rabupura near Jewar Airport, artist's impression", 1200, 1500, small=HERO_WEBP_S, prio=True)
    body = f'''<section class="hero">
  <div class="wrap hero-g">
    <div>
      <span class="eyebrow">Shri Ram Enclave · Rabupura, Greater Noida</span>
      <h1>Find your ideal plots in <em>Rabupura.</em></h1>
      <p class="lead">Get the best property deal for your budget. Planned residential plots at Shri Ram Enclave, Rabupura (G.B. Nagar), near Film City. Share your requirement once and our team will call you with the best-matching plots and arrange a free site visit.</p>
      <div class="btns"><button class="btn" data-open="customer">Get the best deal for your budget <i>→</i></button><a class="btn o" href="#explore-3d">Explore plots in 3D</a><a class="btn o" href="{P_PROJECT}">View project details</a></div>
      <ul class="facts">
        <li><b>Free</b><span>site visit, on request</span></li>
        <li><b>180+ plots</b><span>on a planned layout</span></li>
        <li><b>4 km</b><span>to Film City</span></li>
      </ul>
    </div>
    <div class="hero-art">
      <figure class="hero-main">{hero_img}</figure>
      <span class="tag a">Shri Ram Enclave · Rabupura</span>
      <span class="tag b">Near Film City</span>
    </div>
  </div>
</section>

{marquee()}

<section class="sec" id="explore-3d" aria-labelledby="pe-h">
  <div class="wrap"><div class="sec-h rv"><span class="eyebrow">Interactive layout</span><h2 id="pe-h">Explore Shri Ram Enclave <em>in 3D</em></h2><p>Explore every plot, compare plot sizes, check availability and discover your ideal property. Tap <b>Around</b> in the 3D view to see Film City, Jewar Airport, the university, the F1 circuit and the Yamuna Expressway.</p></div></div>
  <div class="pe-wrap"><div class="pe" id="pe">
    <div class="pe-ph">{picture(PLAN_JPG, PLAN_WEBP, "Layout plan of Shri Ram Enclave, Rabupura: the interactive 3D plot explorer is built from this plan", 1500, 1800)}
      <div class="pe-phc"><button class="btn" type="button" data-pe-launch>Launch 3D explorer <i>→</i></button><p class="pe-err" role="alert">The interactive explorer could not load. You can still study the layout plan below or ask our team for plot details.</p></div></div>
  </div></div>
</section>

<section class="sec alt" id="glance">
  <div class="wrap">
    <div class="sec-h rv"><span class="eyebrow">Project at a glance</span><h2>Shri Ram Enclave, <em>Rabupura.</em></h2><p>An upcoming plotted project with wide roads, plantation and an on-site sales office, a short drive from the Yamuna Expressway.</p></div>
    {art_figure()}
    <div class="glance" style="margin-top:clamp(20px,3vw,34px)">
      <div class="rv"><small>Location</small><b>Rabupura, G.B. Nagar</b><span>Greater Noida, Uttar Pradesh, near the Yamuna Expressway</span></div>
      <div class="rv"><small>Your budget</small><b>Best deal for you</b><span>Tell us your budget and we will match you with the right plot and payment plan.</span></div>
      <div class="rv"><small>Plot sizes</small><b>58 – 508 sq. yd.</b><span>Most plots are 100 sq. yd.</span></div>
      <div class="rv"><small>Layout</small><b>180+ plots</b><span>Planned layout with green lawns and tree plantation</span></div>
      <div class="rv"><small>Roads</small><b>30 ft main road</b><span>24 ft and 22 ft internal roads, paved internal road</span></div>
      <div class="rv"><small>Site visits</small><b>Free, on request</b><span>On-site sales office at the project</span></div>
    </div>
    <div class="btns" style="margin-top:30px"><a class="btn" href="{P_PROJECT}">See full project details <i>→</i></a></div>
  </div>
</section>

{nearby_section()}

<section class="sec alt" id="location">
  <div class="wrap">
    <div class="split">
      <div class="rv"><span class="eyebrow">Location advantages</span><h2 style="margin:16px 0 20px">Distances from <em>Shri Ram Enclave.</em></h2>
        {dist_list()}
        <p class="note">Distances are as per the layout plan and are approximate.</p>
        <div class="btns" style="margin-top:22px"><a class="btn o" href="{P_JEWAR}">Explore the location</a></div></div>
      {map_card()}
    </div>
  </div>
</section>

<section class="sec" id="layout">
  <div class="wrap">
    <div class="sec-h rv"><span class="eyebrow">Layout &amp; site</span><h2>See the plan. <em>See the site.</em></h2><p>Study the layout plan, then watch walk-throughs of the frontage, lawns and roads at the project.</p></div>
    <div class="media-2 lp">
      {plan_card()}
      <div class="rv"><h3 class="sub" id="gallery" style="margin-top:0">Site videos</h3>{vids_html('two')}</div>
    </div>
  </div>
</section>

<section class="sec alt" id="process">
  <div class="wrap">
    <div class="sec-h rv"><span class="eyebrow">How it works</span><h2>Three steps to <em>your plot.</em></h2></div>
    <ol class="steps">
      <li class="rv"><h3>Enquire</h3><p>Share your name, phone, budget and requirement. Our team calls you with current plot availability.</p></li>
      <li class="rv"><h3>Visit the site</h3><p>Book a free site visit, walk the layout and choose a plot with our team at the on-site sales office.</p></li>
      <li class="rv"><h3>Documents &amp; booking</h3><p>Review the documents and payment plan, verify everything, and then book your plot.</p></li>
    </ol>
  </div>
</section>

<section class="sec" id="faq">
  <div class="wrap">
    <div class="sec-h rv"><span class="eyebrow">Buyer FAQs</span><h2>Questions we <em>hear most.</em></h2></div>
    {faq_html(HOME_FAQ)}
    <div class="btns" style="margin-top:26px"><a class="btn o" href="{P_FAQ}">Read all FAQs</a></div>
  </div>
</section>

<section class="sec alt" id="about">
  <div class="wrap">
    <div class="about-g">
      <div class="rv"><span class="eyebrow">About us</span><h2 style="margin-top:16px">The people behind <em>the project.</em></h2></div>
      <p class="rv">A1 Infratech and HVR Infratech Pvt. Ltd. focus on locations where airports and expressways are taking shape. Shri Ram Enclave at Rabupura is our current project, backed by site visits, honest guidance and clear paperwork.</p>
    </div>
    <div class="leaders" style="margin-top:clamp(32px,4vw,52px)">
      <article class="leader rv"><img src="/assets/img/team-founder-ddc44ed1.jpg" alt="Manoj Jain, Founder and CEO" loading="lazy" decoding="async" width="840" height="837"><span class="eyebrow">Founder &amp; CEO</span><h3>Manoj Jain</h3><blockquote>Let’s Grow Together.<b>Let’s Build a Better Tomorrow.</b></blockquote></article>
      <article class="leader rv"><img src="/assets/img/team-vikram-8ab14a6d.jpg" alt="Vikram Rajput, Founder and CEO" loading="lazy" decoding="async" width="480" height="600"><span class="eyebrow">Founder &amp; CEO</span><h3>Vikram Rajput</h3><p>Guiding projects, partnerships and on-ground delivery with a focus on transparency.</p></article>
    </div>
    <div class="team-grid"><article class="team-card rv"><img src="/assets/img/team-sanjay-b4e25c72.jpg" alt="Sanjay Kumar Singh, Sales Team" loading="lazy" decoding="async" width="480" height="600"><b>Sanjay Kumar Singh</b><span>Sales Team</span></article><article class="team-card rv"><img src="/assets/img/team-hari-om-17dcf1fd.jpg" alt="Hari Om, HR Head and Channel Partner Coordinator" loading="lazy" decoding="async" width="480" height="600"><b>Hari Om</b><span>HR Head &amp; Channel Partner Coordinator</span></article><article class="team-card rv"><img src="/assets/img/team-pallavi-befd5df6.jpg" alt="Pallavi Dwivedi, HR Team" loading="lazy" decoding="async" width="480" height="600"><b>Pallavi Dwivedi</b><span>HR Team</span></article><article class="team-card rv"><img src="/assets/img/team-aryan-c022b892.jpg" alt="Aryan, IT and Marketing Head" loading="lazy" decoding="async" width="480" height="600"><b>Aryan</b><span>IT &amp; Marketing Head</span></article></div>
    <div class="co rv">
      <div><small>Company</small><b>A1 Infratech · HVR Infratech Pvt. Ltd.</b></div>
      <div><small>Udyam Registration No.</small><b>UDYAM-DL-07-0023561</b></div>
      <div><small>Corporate office</small><b>G-19, 3rd floor, Sector 16, Noida, near metro station gate no. 3</b></div>
      <div><small>Current project</small><b>Shri Ram Enclave, Rabupura</b></div>
    </div>
  </div>
</section>

{partner_strip()}
{cta_band()}'''
    sch = [ORG, WEBSITE]
    page("/", "Plots in Rabupura near Film City | Shri Ram Enclave, Greater Noida | A1 Infratech",
         "Find your ideal plots in Rabupura near Film City, Greater Noida. Get the best property deal for your budget at Shri Ram Enclave. Book a free site visit.",
         body, sch, pop="always",
         preload=f'<link rel="preload" as="image" href="{HERO_WEBP_S}" type="image/webp" media="(max-width:620px)" fetchpriority="high"><link rel="preload" as="image" href="{HERO_WEBP}" type="image/webp" media="(min-width:621px)" fetchpriority="high"><link rel="stylesheet" href="/assets/css/plot-explorer-v2.css">{NB_CSS}\n',
         extra='<script src="/assets/js/plot-loader-v3.js" defer></script>\n' + NB_JS)

# ================================================================= PROJECT
def project():
    ch, cj = crumbs([("Home", "/"), ("Shri Ram Enclave, Rabupura", P_PROJECT)])
    body = f'''<section class="pgh"><div class="wrap">{ch}
  <span class="eyebrow">Upcoming plotted project · Rabupura</span>
  <h1>Shri Ram Enclave, <em>Rabupura</em></h1>
  <p class="lead">Residential plots from about 58 to 508 sq. yd. on a planned 180+ plot layout at Rabupura (G.B. Nagar, Greater Noida), near the Yamuna Expressway and Jewar Airport.</p>
  <div class="btns"><button class="btn" data-open="customer">Get the best deal &amp; availability <i>→</i></button><a class="btn o" href="#explore-3d">Explore in 3D</a><a class="btn o" href="#gallery">Watch site videos</a></div>
</div></section>

<section class="nb-art"><div class="wrap">{art_figure()}</div></section>

<section class="sec alt"><div class="wrap"><div class="split">
  <div class="rv">
    <div class="price"><span>Best deal for your budget</span><b>Plots from 58 to 508 sq. yd.</b><small>Most plots are 100 sq. yd. Share your budget and our team will call you with the best-matching plots, payment plan and availability.</small></div>
    <h3 class="sub">Project details</h3>
    <dl class="spec">
      <div><dt>Project</dt><dd>Shri Ram Enclave</dd></div>
      <div><dt>Location</dt><dd>Rabupura, G.B. Nagar (Greater Noida), Uttar Pradesh</dd></div>
      <div><dt>Type</dt><dd>Residential plotted development (upcoming)</dd></div>
      <div><dt>Total plots</dt><dd>180+ on a planned layout</dd></div>
      <div><dt>Plot sizes</dt><dd>About 58 to 508 sq. yd. (most 100 sq. yd.)</dd></div>
      <div><dt>Roads</dt><dd>30 ft main road, 24 ft &amp; 22 ft internal roads</dd></div>
      <div><dt>On site</dt><dd>Paved internal road, tree plantation, green lawns, sales office</dd></div>
      <div><dt>Nearest airport</dt><dd>Jewar (Noida Intl.), about 10 km</dd></div>
    </dl>
    <p class="note">Distances and details are as per the layout plan and are approximate. Rates, availability and approvals may change. Please confirm with our team and verify approvals before booking.</p>
  </div>
  <div class="rv prose">
    <span class="eyebrow">Overview</span><h2 style="margin:16px 0 20px;font-size:clamp(2rem,3.6vw,3rem)">A planned layout, <em>wide roads.</em></h2>
    <p>Shri Ram Enclave is a planned plotted project at Rabupura, in Gautam Buddha Nagar near Greater Noida. The layout has more than 180 residential plots, with most plots at 100 sq. yd. and sizes ranging up to 508 sq. yd.</p>
    <p>The project is planned around a 30 ft main road with 24 ft and 22 ft internal roads. Tree plantation and green lawns are already visible at the frontage in our site videos, and there is an on-site sales office where you can walk through the layout with our team.</p>
    <p>Rabupura is about 5 km from the Yamuna Expressway and about 10 km from the Jewar (Noida International) Airport site, with Film City, Galgotias University and the Buddh International (F1) Circuit in the surrounding area. <a href="{P_JEWAR}" style="color:var(--ot);text-decoration:underline">See the full location guide</a>.</p>
  </div>
</div></div></section>

{nearby_section("Amenities &amp; landmarks <em>around the project.</em>", "Film City, Jewar Airport, a university, the F1 circuit and the Yamuna Expressway: everything that makes Rabupura a location to watch.")}

<section class="sec" id="explore-3d" aria-labelledby="pe-h" style="padding-bottom:clamp(24px,3vw,40px)">
  <div class="wrap"><div class="sec-h rv"><span class="eyebrow">Interactive layout</span><h2 id="pe-h">Explore Shri Ram Enclave <em>in 3D</em></h2><p>Explore every plot, compare plot sizes, check availability and discover your ideal property.</p></div></div>
  <div class="pe-wrap"><div class="pe" id="pe">
    <div class="pe-ph">{picture(PLAN_JPG, PLAN_WEBP, "Layout plan of Shri Ram Enclave, Rabupura: the interactive 3D plot explorer is built from this plan", 1500, 1800)}
      <div class="pe-phc"><button class="btn" type="button" data-pe-launch>Launch 3D explorer <i>→</i></button><p class="pe-err" role="alert">The interactive explorer could not load. You can still study the layout plan below or ask our team for plot details.</p></div></div>
  </div></div>
</section>

<section class="sec"><div class="wrap">
  <div class="sec-h rv"><span class="eyebrow">Layout &amp; location</span><h2>Plan, map &amp; <em>distances.</em></h2></div>
  <div class="media-2">{plan_card()}{map_card()}</div>
  <h3 class="sub" style="margin-top:44px">Location advantages</h3>
  <div class="rv">{dist_list()}</div>
</div></section>

<section class="sec alt" id="gallery"><div class="wrap">
  <div class="sec-h rv"><span class="eyebrow">Gallery</span><h2>Walk the site, <em>on video.</em></h2><p>Seven short videos from the project: frontage, internal roads, lawns and the site office.</p></div>
  {vids_html()}
</div></section>

<section class="sec" id="documents"><div class="wrap"><div class="split">
  <div class="rv"><span class="eyebrow">Documents &amp; approvals</span><h2 style="margin:16px 0 18px;font-size:clamp(2rem,3.6vw,3rem)">Check before <em>you buy.</em></h2>
    <p style="max-width:52ch">Buying land is a big decision. Our team shares the project documents, payment plan and approval details on request. Please verify all of them independently, ideally with a property lawyer, before you book.</p>
    <div class="btns" style="margin-top:26px"><button class="btn" data-open="customer">Ask for project documents <i>→</i></button></div></div>
  <ul class="check rv">
    <li>Ownership (title) documents for the land</li>
    <li>Approved layout plan and plot numbers</li>
    <li>Draft sale deed / registry terms and charges</li>
    <li>RERA or authority registration, where applicable</li>
    <li>Encumbrance or no-dues certificate</li>
    <li>Written payment plan, PLC and other charges</li>
  </ul>
</div></div></section>

<section class="sec alt"><div class="wrap">
  <div class="sec-h rv"><span class="eyebrow">FAQs</span><h2>About the <em>project.</em></h2></div>
  {faq_html([FAQS["Plots &amp; best deals"][0], FAQS["Plots &amp; best deals"][1], FAQS["Visiting &amp; buying"][1], FAQS["Documents &amp; approvals"][1]])}
  <div class="links-r"><a href="{P_FAQ}">All buyer FAQs →</a><a href="{P_JEWAR}">Plots near Jewar Airport →</a></div>
</div></section>

{cta_band()}'''
    listing = {
        "@context": "https://schema.org", "@type": "RealEstateListing", "@id": BASE + P_PROJECT + "#listing",
        "url": BASE + P_PROJECT, "name": "Shri Ram Enclave, Rabupura - residential plots",
        "description": "Residential plots from about 58 to 508 sq. yd. on a planned 180+ plot layout at Rabupura, G.B. Nagar (Greater Noida), near the Yamuna Expressway and Jewar Airport.",
        "image": [BASE + HERO_JPG], "datePosted": "2026-11-29",
        "about": {"@type": "Place", "name": "Shri Ram Enclave, Rabupura",
                  "address": {"@type": "PostalAddress", "addressLocality": "Rabupura, Greater Noida", "addressRegion": "Uttar Pradesh", "addressCountry": "IN"},
                  "geo": {"@type": "GeoCoordinates", "latitude": 28.2586583, "longitude": 77.61398}},
        "offers": {"@type": "Offer", "availability": "https://schema.org/InStock", "seller": {"@id": BASE + "/#org"}},
    }
    page(P_PROJECT, "Shri Ram Enclave, Rabupura | Residential Plots for Every Budget | A1 Infratech",
         "Shri Ram Enclave, Rabupura: 180+ residential plots (58–508 sq. yd.) near Film City & Yamuna Expressway. Get the best deal for your budget. Layout plan, map, videos and site visit.",
         body, [ORG, listing, cj], cur=P_PROJECT,
         preload='<link rel="stylesheet" href="/assets/css/plot-explorer-v2.css">' + NB_CSS,
         extra='<script src="/assets/js/plot-loader-v3.js" defer></script>\n' + NB_JS)

# ================================================================= JEWAR / LOCATION
def jewar():
    ch, cj = crumbs([("Home", "/"), ("Plots near Jewar Airport", P_JEWAR)])
    rows = "".join(f'<tr class="{"hl" if h else ""}"><td>{n}</td><td>{d}</td></tr>' for n, d, h in DIST)
    body = f'''<section class="pgh"><div class="wrap">{ch}
  <span class="eyebrow">Location guide · Rabupura, Greater Noida</span>
  <h1>Plots near <em>Jewar Airport</em></h1>
  <p class="lead">Shri Ram Enclave at Rabupura is about 10 km from the Jewar (Noida International) Airport site and about 5 km from the Yamuna Expressway. Here is what is around the project.</p>
  <div class="btns"><button class="btn" data-open="customer">Book a free site visit <i>→</i></button><a class="btn o" href="{P_PROJECT}">Project details</a></div>
</div></section>

<section class="sec alt"><div class="wrap"><div class="split">
  <div class="rv">
    <span class="eyebrow">Distances</span><h2 style="margin:16px 0 22px;font-size:clamp(2rem,3.6vw,3rem)">From the project <em>gate.</em></h2>
    <table class="tbl"><thead><tr><th scope="col">Landmark</th><th scope="col">Distance</th></tr></thead><tbody>{rows}</tbody></table>
    <p class="note">Distances are as per the layout plan and are approximate. Please confirm travel times on the ground during your site visit.</p>
  </div>
  {map_card()}
</div></div></section>

<section class="sec"><div class="wrap">
  <div class="sec-h rv"><span class="eyebrow">Around Rabupura</span><h2>What is <em>nearby.</em></h2></div>
  <div class="why-g">
    <article class="rv"><h3>Roads &amp; expressway</h3><p>The Yamuna Expressway, Jhajhar Road and Bulandshahr Road are each about 5 km from the project, giving Rabupura road access in several directions.</p></article>
    <article class="rv"><h3>Airport belt</h3><p>Jewar Airport (Noida International) is about 10 km away. Rabupura lies in the region where infrastructure investment around the airport is concentrated.</p></article>
    <article class="rv"><h3>Education &amp; lifestyle</h3><p>Galgotias University (10 km), Film City (4 km), Yamuna Gaurcity (8 km) and the Buddh International (F1) Circuit are all in the surrounding area.</p></article>
  </div>
</div></section>

<section class="sec alt"><div class="wrap"><div class="split">
  <div class="rv prose">
    <span class="eyebrow">Buying near Jewar</span><h2 style="margin:16px 0 20px;font-size:clamp(2rem,3.6vw,3rem)">Why buyers look at <em>Rabupura.</em></h2>
    <p>Many buyers are looking at plots near the Jewar Airport belt because of the road network and institutions that are taking shape around it. Rabupura is one such location in Gautam Buddha Nagar, close to the Yamuna Expressway.</p>
    <p>Shri Ram Enclave offers a planned layout with 30 ft and 24 ft roads, plantation, and plot sizes that start at about 58 sq. yd. and go up to 508 sq. yd., with most plots at 100 sq. yd.</p>
    <p>Plot values depend on many factors, and returns are not guaranteed. We recommend visiting the site, checking the documents and comparing options before you decide.</p>
  </div>
  <div class="rv">
    <h3 class="sub" style="margin-top:0">Plan your visit</h3>
    <ol class="steps" style="grid-template-columns:minmax(0,1fr)">
      <li><h3>Book a slot</h3><p>Fill in the short enquiry form and our team will call you to fix a time.</p></li>
      <li><h3>Meet us on site</h3><p>Our on-site sales office is at the project. Walk the roads and the layout with our team.</p></li>
    </ol>
  </div>
</div></div></section>

<section class="sec"><div class="wrap">
  <div class="sec-h rv"><span class="eyebrow">Location FAQs</span><h2>Good to <em>know.</em></h2></div>
  {faq_html(FAQS["Location &amp; connectivity"])}
  <div class="links-r"><a href="{P_PROJECT}">Shri Ram Enclave details →</a><a href="{P_FAQ}">All buyer FAQs →</a></div>
</div></section>

{cta_band()}'''
    page(P_JEWAR, "Plots near Jewar Airport, Rabupura | Location & Distances | A1 Infratech",
         "Plots near Jewar Airport at Rabupura, Greater Noida: 10 km to Jewar Airport, 5 km to Yamuna Expressway, 4 km to Film City. See distances, map and book a site visit.",
         body, [ORG, cj], cur=P_JEWAR)

# ================================================================= FAQ
def faqpage():
    ch, cj = crumbs([("Home", "/"), ("Rabupura Plot FAQs", P_FAQ)])
    groups = ""
    allq = []
    for g, items in FAQS.items():
        groups += f'<h3>{g}</h3>' + faq_html(items)
        allq += items
    body = f'''<section class="pgh"><div class="wrap">{ch}
  <span class="eyebrow">Buyer guide</span>
  <h1>Rabupura plots: <em>your questions</em></h1>
  <p class="lead">Straight answers on plot sizes, best deals, location, site visits and documents for Shri Ram Enclave at Rabupura, Greater Noida.</p>
  <div class="btns"><button class="btn" data-open="customer">Ask our team <i>→</i></button></div>
</div></section>

<section class="sec alt"><div class="wrap faq-g">{groups}
  <div class="links-r"><a href="{P_PROJECT}">Project details →</a><a href="{P_JEWAR}">Location guide →</a></div>
</div></section>

{cta_band('Still have <em>a question?</em>', 'Share your budget and requirement and our team will call you with plot availability and arrange a free site visit.')}'''
    fq = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": plain(q), "acceptedAnswer": {"@type": "Answer", "text": plain(a)}} for q, a in allq]}
    page(P_FAQ, "Rabupura Plot FAQs: Plot Sizes, Location, Documents | Shri Ram Enclave | A1 Infratech",
         "Answers to common questions on Rabupura plots: how to get the best deal, plot sizes, distance to Jewar Airport, site visits, documents and registry at Shri Ram Enclave.",
         body, [ORG, fq, cj], cur=P_FAQ)


# ================================================================= DEVELOPMENT
# Add new entries at the TOP of UPDATES (date shown as-is) and re-run this script. Videos go in public/assets/vid/.
DEV_ITEMS = [
    ("Sewer line", "Sewer line work for the layout has started at site."),
    ("RCC road", "RCC (reinforced cement concrete) roads inside the project. Road base work is in progress."),
    ("Park with walking area", "A 2,500 sq. ft. park with a walking area for residents."),
    ("Temple", "A temple in the project for residents and visitors."),
    ("UPPCL light", "Street lighting and power through UPPCL (Uttar Pradesh Power Corporation Ltd.)."),
    ("Solar pole lights", "Solar-powered pole lights, so the project stays lit and saves power."),
    ("Gated society", "A gated society layout for a more secure, planned neighbourhood."),
    ("Nali (drainage)", "Drainage (nali) work for the layout has started."),
]
UPDATES = [
    ("12 Dec 2026", "Road base and levelling in progress",
     "Gravel base laid and levelled with machines on the internal road. Another site clip shows road levelling and saplings kept ready for plantation along the road."),
]
DEV_VIDEOS = [
    ("Road rolling &amp; compaction", "development-3-ef527f8e.mp4", "development-3-cf4d1f2e.jpg"),
    ("Road, drain &amp; plantation walk", "development-4-9c3e529b.mp4", "development-4-13c55875.jpg"),
    ("Road base work in progress", "development-1-1eba439e.mp4", "development-1-00608df0.jpg"),
    ("Road levelling &amp; plantation", "development-2-2d8b8b9a.mp4", "development-2-68af8821.jpg"),
]

def development():
    ch, cj = crumbs([("Home", "/"), ("Development updates", P_DEV)])
    cards = "".join(
        f'<article class="dv-c rv"><span class="dv-n">{i+1:02d}</span><h3>{t}</h3><p>{d}</p><span class="dv-chip"><i></i>Work started</span></article>'
        for i, (t, d) in enumerate(DEV_ITEMS))
    vids = "".join(
        f'<button class="vt rv" aria-label="Play video: {t}" data-v="/assets/vid/{mp4}"><img src="/assets/vid/{jpg}" alt="" loading="lazy" decoding="async" width="360" height="480"><span class="ply">▶</span><b>{t}</b></button>'
        for t, mp4, jpg in DEV_VIDEOS)
    log = "".join(f'<li class="rv"><time>{d}</time><h3>{t}</h3><p>{p}</p></li>' for d, t, p in UPDATES)
    chips = "".join(f'<span><i></i>{t}</span>' for t, _ in DEV_ITEMS)
    art = (f'<div class="dv-art"><figure class="dv-f1">' + picture("/assets/img/development-hero-1-29b34786.jpg", "/assets/img/development-hero-1-29b34786.webp", "Road base work in progress at Shri Ram Enclave, Rabupura", 600, 800, prio=True) + '</figure>'
           f'<figure class="dv-f2">' + picture("/assets/img/development-hero-2-2197c6cc.jpg", "/assets/img/development-hero-2-2197c6cc.webp", "Internal road with plantation at Shri Ram Enclave, Rabupura", 420, 560) + '</figure>'
           '<span class="dv-tag"><i></i>Live from site · 12 Dec 2026</span></div>')
    body = f"""<section class="pgh"><div class="wrap">{ch}
  <div class="dv-hg"><div>
  <span class="eyebrow">Live development updates · Rabupura</span>
  <h1>Development, <em>already underway.</em></h1>
  <p class="lead">Work has already started at Shri Ram Enclave, Rabupura. See what is being built, watch the latest videos from the site and come back for fresh updates.</p>
  <div class="btns"><button class="btn" data-open="customer">Book a free site visit <i>→</i></button><a class="btn o" href="#updates">Latest site updates</a></div>
  </div>{art}</div>
  <div class="dv-sum">{chips}</div>
</div></section>

<section class="sec alt" id="works"><div class="wrap">
  <div class="sec-h rv"><span class="eyebrow">Development &amp; amenities</span><h2>What is being built <em>at the project.</em></h2><p>Work on every item below has already started on site. Each one is also an amenity of Shri Ram Enclave.</p></div>
  <div class="dv-g">{cards}</div>
  <p class="note" style="margin-top:22px">Progress and timelines are indicative and may change. Please ask our team for the latest status, or see it yourself on a free site visit.</p>
</div></section>

<section class="sec" id="updates"><div class="wrap"><div class="split">
  <div>
    <div class="sec-h rv" style="margin-bottom:28px"><span class="eyebrow">Progress log</span><h2>Latest site <em>updates.</em></h2><p>We add new updates here as work moves ahead.</p></div>
    <ol class="dv-log">{log}</ol>
  </div>
  <div class="rv"><h3 class="sub" style="margin-top:0">Site videos</h3><div class="dv-vs">{vids}</div></div>
</div></div></section>

{cta_band('See the development <em>with your own eyes.</em>', 'Tell us your budget and requirement. Our team will call you with the best-matching plots and arrange a free site visit at Rabupura.')}"""
    page(P_DEV, "Development Updates | Shri Ram Enclave, Rabupura | A1 Infratech",
         "Live development at Shri Ram Enclave, Rabupura: sewer line, RCC road, park, temple, UPPCL and solar lights, gated society and drainage. Watch site updates.",
         body, [ORG, cj], cur=P_DEV, preload='<link rel="stylesheet" href="/assets/css/development-v2.css">')


home(); project(); development(); jewar(); faqpage()

# ================================================================= sitemap / robots
urls = [("/", "1.0", "weekly"), (P_PROJECT, "0.9", "weekly"), (P_DEV, "0.8", "weekly"), (P_JEWAR, "0.8", "monthly"), (P_FAQ, "0.8", "monthly"), ("/hiring", "0.5", "monthly")]
sm = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "".join(
    f'  <url>\n    <loc>{BASE}{u}</loc>\n    <lastmod>{LASTMOD}</lastmod>\n    <changefreq>{c}</changefreq>\n    <priority>{p}</priority>\n  </url>\n' for u, p, c in urls) + '</urlset>\n'
open(os.path.join(ROOT, "sitemap.xml"), "w").write(sm)
