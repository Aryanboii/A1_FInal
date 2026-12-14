#!/usr/bin/env python3
"""Generates the static, Rabhupura-focused pages into A1_FInal-main/public."""
import json, re, os, html

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public")
BASE = "https://www.a1infratech.in"
LASTMOD = "2026-12-11"
CSS = "/assets/css/a1-v5.css"
FONT = "https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..800&display=swap"
OG = BASE + "/assets/img/og-home-a33da394.jpg"

HERO_JPG = "/assets/img/rabhupura-hero-new-cba34b0f.jpg"
HERO_WEBP = "/assets/img/rabhupura-hero-new-cba34b0f.webp"
HERO_WEBP_S = "/assets/img/rabhupura-hero-720.webp"
PLAN_JPG = "/assets/img/rabhupura-layout-plan-4646ba6a.jpg"
PLAN_WEBP = "/assets/img/rabhupura-layout-plan-4646ba6a.webp"

P_PROJECT = "/shri-ram-enclave-rabhupura"
P_JEWAR = "/plots-near-jewar-airport"
P_FAQ = "/rabhupura-plot-faqs"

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
    ("Green frontage &amp; plantation", "rabhupura-1-34a17091.mp4", "rabhupura-1-7b518b40.jpg"),
    ("Internal road &amp; site office", "rabhupura-2-334d3505.mp4", "rabhupura-2-181cf393.jpg"),
    ("Landscaped entrance with potted plants", "rabhupura-3-13d706be.mp4", "rabhupura-3-8f30218d.jpg"),
    ("Lawn &amp; site walk-through", "rabhupura-4-74756dbe.mp4", "rabhupura-4-50d7dd11.jpg"),
    ("Road development in progress", "rabhupura-5-04e13ec4.mp4", "rabhupura-5-d874bf6d.jpg"),
    ("Paved road lined with plants", "rabhupura-6-6e37fb0b.mp4", "rabhupura-6-39edf088.jpg"),
    ("Site office &amp; approach road", "rabhupura-7-ebe45a80.mp4", "rabhupura-7-52320531.jpg"),
]
DIST = [("Film City", "4 km", 1), ("Jhajhar Road", "5 km", 0), ("Bulandshahr Road", "5 km", 0), ("Yamuna Expressway", "5 km", 0),
        ("Yamuna Gaurcity", "8 km", 0), ("Galgotias University", "10 km", 0), ("Jewar Airport (Noida Intl.)", "10 km", 1)]

FAQS = {
 "Price &amp; plots": [
  ("What is the price of plots in Rabhupura?",
   "Plots at Shri Ram Enclave, Rabhupura start from ₹40,000 per sq. yd. PLC (preferential location charges) and other charges are extra. Our team shares the payment plan and current availability when you enquire."),
  ("What plot sizes are available at Shri Ram Enclave?",
   "Plot sizes range from about 58 to 508 sq. yd., and most plots are 100 sq. yd. The planned layout has 180+ plots in total."),
  ("What does a 100 sq. yd. plot cost?",
   "At the starting rate of ₹40,000 per sq. yd., a 100 sq. yd. plot works out to about ₹40 lakh before PLC and other charges. The final amount depends on the plot's location in the layout, so please confirm with our team."),
 ],
 "Location &amp; connectivity": [
  ("Where is Rabhupura?",
   "Rabhupura is in Gautam Buddha Nagar (Greater Noida), Uttar Pradesh, close to the Yamuna Expressway. Shri Ram Enclave is located at Rabhupura, about 10 km from the Jewar (Noida International) Airport site as per the layout plan."),
  ("How far is Rabhupura from Jewar Airport and the Yamuna Expressway?",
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
  ("Can I become a channel partner for Rabhupura plots?",
   "Yes. Agents and advisors can earn ₹1 Lakh+ commission per sale on Rabhupura plots. Terms and conditions apply, and commission is paid after the sale closes."),
 ],
}
HOME_FAQ = [FAQS["Price &amp; plots"][0], FAQS["Price &amp; plots"][1], FAQS["Location &amp; connectivity"][1], FAQS["Visiting &amp; buying"][0], FAQS["Documents &amp; approvals"][0]]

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
            '<iframe title="Map: Shri Ram Enclave, Rabhupura, Greater Noida" loading="lazy" referrerpolicy="no-referrer-when-downgrade" '
            'src="https://www.google.com/maps?q=28.2586583,77.61398&z=16&hl=en&output=embed"></iframe>'
            '<div class="mi"><p>Rabhupura (G.B. Nagar), Greater Noida, Uttar Pradesh, close to the Yamuna Expressway and the Jewar Airport belt.</p>'
            '<div class="btns"><a class="btn sm" href="https://www.google.com/maps?q=28.2586583,77.61398&z=17&hl=en" target="_blank" rel="noopener">Open in Google Maps <i>→</i></a>'
            '<a class="btn o sm" href="https://www.google.com/maps/dir/?api=1&destination=28.2586583,77.61398" target="_blank" rel="noopener">Get directions</a></div></div></div>')

def plan_card():
    return ('<div class="mcard rv"><h3>Layout plan</h3><button class="dt" aria-label="View layout plan: Shri Ram Enclave">'
            + picture(PLAN_JPG, PLAN_WEBP, "Layout plan of Shri Ram Enclave residential plots, Rabhupura, Greater Noida", 1500, 1800)
            + '<b>Tap to enlarge</b></button></div>')

def dist_list():
    return '<ul class="dist">' + "".join(f'<li class="{"hl" if h else ""}"><span>{n}</span><b>{d}</b></li>' for n, d, h in DIST) + '</ul>'

def cta_band(title='Come see it <em>before others do.</em>', text='Tell us your budget and requirement. Our team will call you and arrange a free site visit at Rabhupura.'):
    sw = ('<svg class="sw" viewBox="0 0 1200 500" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d="M-40 380C120 520 260 240 140 200C20 160 60 380 260 360C460 340 520 60 700 120C880 180 700 360 820 380C960 404 1000 120 1240 160" fill="none" stroke="rgba(255,255,255,.16)" stroke-width="46" stroke-linecap="round" stroke-linejoin="round"/></svg>')
    return (f'<section class="sec" style="padding-bottom:0"><div class="cta rv">{sw}<div><h2>{title}</h2><p>{text}</p></div>'
            '<div class="btns"><button class="btn" data-open="customer">Book a free site visit <i>→</i></button></div></div></section>')

def partner_strip():
    return ('<section class="sec" style="padding-bottom:0"><div class="wrap"><div class="strip rv"><div><span class="eyebrow">Channel partners</span>'
            '<h3 style="margin-top:10px">Sell Rabhupura plots. Earn ₹1 Lakh+ per sale.</h3>'
            '<p>Agents and advisors bring the buyers; we handle the project, paperwork and site visits. Commission is paid after the sale closes. Terms &amp; conditions apply.</p></div>'
            '<button class="btn o" data-open="partner">Become a channel partner</button></div></div></section>')

NAV = [(P_PROJECT, "The Project"), (P_JEWAR, "Location"), (P_PROJECT + "#gallery", "Gallery"), (P_FAQ, "FAQs"), ("/#about", "About")]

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
      <div><div class="logos"><img src="/assets/img/a1-logo-v3.png" alt="A1 Infratech" width="83" height="54" loading="lazy"><img src="/assets/img/hvr-logo-v3.png" alt="HVR Infratech Pvt. Ltd." width="121" height="44" loading="lazy"></div><p>Plots at Shri Ram Enclave, Rabhupura, near Jewar Airport. Land. Legacy. Lifestyle.</p></div>
      <div><b>Rabhupura</b><ul><li><a href="{P_PROJECT}">Shri Ram Enclave plots</a></li><li><a href="{P_JEWAR}">Plots near Jewar Airport</a></li><li><a href="{P_FAQ}">Buyer FAQs</a></li><li><a href="{P_PROJECT}#gallery">Site videos</a></li></ul></div>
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
  <aside class="eq-side"><img class="bg" src="{HERO_JPG}" alt="" loading="lazy"><div class="lgw"><img class="lg" src="/assets/img/hvr-logo-v3.png" alt="HVR Infratech Pvt. Ltd." width="105" height="38"></div><div><h3>Your plot in <em>Rabhupura</em> awaits.</h3><ul><li>Free site visit assistance</li><li>Plots from ₹40,000 per sq. yd.</li><li>A personal call from our team</li></ul></div></aside>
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
<script src="/assets/js/app-v5.js" defer></script>
'''

def ld(obj): return '<script type="application/ld+json">' + json.dumps(obj, ensure_ascii=False) + '</script>'

ORG = {
 "@context": "https://schema.org", "@type": "RealEstateAgent", "@id": BASE + "/#org",
 "name": "A1 Infratech", "alternateName": "HVR Infratech Pvt. Ltd.", "url": BASE + "/",
 "logo": BASE + "/assets/img/d14cbaad73.png", "image": OG,
 "description": "Residential plots at Shri Ram Enclave, Rabhupura (Greater Noida), near Jewar Airport and the Yamuna Expressway.",
 "address": {"@type": "PostalAddress", "streetAddress": "G-19, 3rd Floor, Sector 16", "addressLocality": "Noida", "addressRegion": "Uttar Pradesh", "postalCode": "201301", "addressCountry": "IN"},
 "areaServed": ["Rabhupura", "Greater Noida", "Gautam Buddha Nagar", "Jewar", "Noida"],
}
WEBSITE = {"@context": "https://schema.org", "@type": "WebSite", "@id": BASE + "/#website", "url": BASE + "/", "name": "A1 Infratech · Shri Ram Enclave, Rabhupura", "inLanguage": "en-IN", "publisher": {"@id": BASE + "/#org"}}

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
def home():
    hero_img = picture(HERO_JPG, HERO_WEBP, "Entrance gate of Shri Ram Enclave residential plots at Rabhupura near Jewar Airport, artist's impression", 1200, 1500, small=HERO_WEBP_S, prio=True)
    body = f'''<section class="hero">
  <div class="wrap hero-g">
    <div>
      <span class="eyebrow">Shri Ram Enclave · Rabhupura, Greater Noida</span>
      <h1>Plots in Rabhupura, <em>near Jewar Airport.</em></h1>
      <p class="lead">Planned residential plots at Shri Ram Enclave, Rabhupura (G.B. Nagar), close to the Yamuna Expressway. Starting from ₹40,000 per sq. yd., with a free site visit from our team.</p>
      <div class="btns"><button class="btn" data-open="customer">Book a free site visit <i>→</i></button><a class="btn o" href="#explore-3d">Explore plots in 3D</a><a class="btn o" href="{P_PROJECT}">View project details</a></div>
      <ul class="facts">
        <li><b>₹40,000</b><span>per sq. yd. onwards</span></li>
        <li><b>180+ plots</b><span>on a planned layout</span></li>
        <li><b>10 km</b><span>to Jewar Airport (Noida Intl.)</span></li>
      </ul>
    </div>
    <div class="hero-art">
      <figure class="hero-main">{hero_img}</figure>
      <span class="tag a">Shri Ram Enclave · Rabhupura</span>
      <span class="tag b">Near Jewar Airport</span>
    </div>
  </div>
</section>

<section class="sec" id="explore-3d" aria-labelledby="pe-h">
  <div class="wrap"><div class="sec-h rv"><span class="eyebrow">Interactive layout</span><h2 id="pe-h">Explore Shri Ram Enclave <em>in 3D</em></h2><p>Explore every plot, compare plot sizes, check availability and discover your ideal property.</p></div></div>
  <div class="pe-wrap"><div class="pe" id="pe">
    <div class="pe-ph">{picture(PLAN_JPG, PLAN_WEBP, "Layout plan of Shri Ram Enclave, Rabhupura: the interactive 3D plot explorer is built from this plan", 1500, 1800)}
      <div class="pe-phc"><button class="btn" type="button" data-pe-launch>Launch 3D explorer <i>→</i></button><p class="pe-err" role="alert">The interactive explorer could not load. You can still study the layout plan below or ask our team for plot details.</p></div></div>
  </div></div>
</section>

<section class="sec alt" id="glance">
  <div class="wrap">
    <div class="sec-h rv"><span class="eyebrow">Project at a glance</span><h2>Shri Ram Enclave, <em>Rabhupura.</em></h2><p>An upcoming plotted project with wide roads, plantation and an on-site sales office, a short drive from the Yamuna Expressway.</p></div>
    <div class="glance">
      <div class="rv"><small>Location</small><b>Rabhupura, G.B. Nagar</b><span>Greater Noida, Uttar Pradesh, near the Yamuna Expressway</span></div>
      <div class="rv"><small>Starting price</small><b>₹40,000 / sq. yd.</b><span>PLC and other charges extra. Payment plan from our team.</span></div>
      <div class="rv"><small>Plot sizes</small><b>58 – 508 sq. yd.</b><span>Most plots are 100 sq. yd.</span></div>
      <div class="rv"><small>Layout</small><b>180+ plots</b><span>Planned layout with green lawns and tree plantation</span></div>
      <div class="rv"><small>Roads</small><b>30 ft main road</b><span>24 ft and 22 ft internal roads, paved internal road</span></div>
      <div class="rv"><small>Site visits</small><b>Free, on request</b><span>On-site sales office at the project</span></div>
    </div>
    <div class="btns" style="margin-top:30px"><a class="btn" href="{P_PROJECT}">See full project details <i>→</i></a></div>
  </div>
</section>

<section class="sec" id="why">
  <div class="wrap">
    <div class="sec-h rv"><span class="eyebrow">Why Rabhupura</span><h2>Where the growth is <em>heading.</em></h2><p>Rabhupura sits where the Yamuna Expressway, the upcoming Jewar Airport and Greater Noida's institutions come together.</p></div>
    <div class="why-g">
      <article class="rv"><h3>Connected</h3><p>The Yamuna Expressway is about 5 km away, with Jhajhar Road and Bulandshahr Road also about 5 km from the project.</p></article>
      <article class="rv"><h3>Next to the airport belt</h3><p>Jewar Airport (Noida International) is about 10 km from Shri Ram Enclave, in the region where infrastructure growth is concentrated.</p></article>
      <article class="rv"><h3>Education &amp; entertainment nearby</h3><p>Galgotias University, Film City and the Buddh International (F1) Circuit are all close, along with several colleges and universities.</p></article>
    </div>
  </div>
</section>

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
      <p class="rv">A1 Infratech and HVR Infratech Pvt. Ltd. focus on locations where airports and expressways are taking shape. Shri Ram Enclave at Rabhupura is our current project, backed by site visits, honest guidance and clear paperwork.</p>
    </div>
    <div class="leaders" style="margin-top:clamp(32px,4vw,52px)">
      <article class="leader rv"><img src="/assets/img/team-founder-ddc44ed1.jpg" alt="Manoj Jain, Founder and CEO" loading="lazy" decoding="async" width="840" height="837"><span class="eyebrow">Founder &amp; CEO</span><h3>Manoj Jain</h3><blockquote>Let’s Grow Together.<b>Let’s Build a Better Tomorrow.</b></blockquote></article>
      <article class="leader rv"><img src="/assets/img/team-vikram-8ab14a6d.jpg" alt="Vikram Rajput, Founder and CEO" loading="lazy" decoding="async" width="480" height="600"><span class="eyebrow">Founder &amp; CEO</span><h3>Vikram Rajput</h3><p>Guiding projects, partnerships and on-ground delivery with a focus on transparency.</p></article>
    </div>
    <div class="team-grid"><article class="team-card rv"><img src="/assets/img/team-sanjay-b4e25c72.jpg" alt="Sanjay Kumar Singh, Sales Team" loading="lazy" decoding="async" width="480" height="600"><b>Sanjay Kumar Singh</b><span>Sales Team</span></article><article class="team-card rv"><img src="/assets/img/team-hari-om-17dcf1fd.jpg" alt="Hari Om, HR Head and Channel Partner Coordinator" loading="lazy" decoding="async" width="480" height="600"><b>Hari Om</b><span>HR Head &amp; Channel Partner Coordinator</span></article><article class="team-card rv"><img src="/assets/img/team-pallavi-844c93bb.jpg" alt="Pallavi Dwivedi, HR Team" loading="lazy" decoding="async" width="480" height="600"><b>Pallavi Dwivedi</b><span>HR Team</span></article><article class="team-card rv"><img src="/assets/img/team-aryan-c022b892.jpg" alt="Aryan, IT and Marketing Head" loading="lazy" decoding="async" width="480" height="600"><b>Aryan</b><span>IT &amp; Marketing Head</span></article></div>
    <div class="co rv">
      <div><small>Company</small><b>A1 Infratech · HVR Infratech Pvt. Ltd.</b></div>
      <div><small>Udyam Registration No.</small><b>UDYAM-DL-07-0023561</b></div>
      <div><small>Corporate office</small><b>G-19, 3rd floor, Sector 16, Noida, near metro station gate no. 3</b></div>
      <div><small>Current project</small><b>Shri Ram Enclave, Rabhupura</b></div>
    </div>
  </div>
</section>

{partner_strip()}
{cta_band()}'''
    sch = [ORG, WEBSITE]
    page("/", "Plots in Rabhupura near Jewar Airport | Shri Ram Enclave, Greater Noida | A1 Infratech",
         "Residential plots at Shri Ram Enclave, Rabhupura near Jewar Airport & Yamuna Expressway, Greater Noida. From ₹40,000/sq. yd. Layout, location, FAQs. Book a free site visit.",
         body, sch, pop="always",
         preload=f'<link rel="preload" as="image" href="{HERO_WEBP_S}" type="image/webp" media="(max-width:620px)" fetchpriority="high"><link rel="preload" as="image" href="{HERO_WEBP}" type="image/webp" media="(min-width:621px)" fetchpriority="high"><link rel="stylesheet" href="/assets/css/plot-explorer-v1.css">\n',
         extra='<script src="/assets/js/plot-loader-v1.js" defer></script>\n')

# ================================================================= PROJECT
def project():
    ch, cj = crumbs([("Home", "/"), ("Shri Ram Enclave, Rabhupura", P_PROJECT)])
    body = f'''<section class="pgh"><div class="wrap">{ch}
  <span class="eyebrow">Upcoming plotted project · Rabhupura</span>
  <h1>Shri Ram Enclave, <em>Rabhupura</em></h1>
  <p class="lead">Residential plots from about 58 to 508 sq. yd. on a planned 180+ plot layout at Rabhupura (G.B. Nagar, Greater Noida), near the Yamuna Expressway and Jewar Airport.</p>
  <div class="btns"><button class="btn" data-open="customer">Get price &amp; availability <i>→</i></button><a class="btn o" href="#explore-3d">Explore in 3D</a><a class="btn o" href="#gallery">Watch site videos</a></div>
</div></section>

<section class="sec alt"><div class="wrap"><div class="split">
  <div class="rv">
    <div class="price"><span>Starting from</span><b>₹40,000 / sq. yd.</b><small>Plot sizes from about 58 to 508 sq. yd., most plots 100 sq. yd. PLC and other charges extra. Payment plan and availability from our team.</small></div>
    <h3 class="sub">Project details</h3>
    <dl class="spec">
      <div><dt>Project</dt><dd>Shri Ram Enclave</dd></div>
      <div><dt>Location</dt><dd>Rabhupura, G.B. Nagar (Greater Noida), Uttar Pradesh</dd></div>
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
    <p>Shri Ram Enclave is a planned plotted project at Rabhupura, in Gautam Buddha Nagar near Greater Noida. The layout has more than 180 residential plots, with most plots at 100 sq. yd. and sizes ranging up to 508 sq. yd.</p>
    <p>The project is planned around a 30 ft main road with 24 ft and 22 ft internal roads. Tree plantation and green lawns are already visible at the frontage in our site videos, and there is an on-site sales office where you can walk through the layout with our team.</p>
    <p>Rabhupura is about 5 km from the Yamuna Expressway and about 10 km from the Jewar (Noida International) Airport site, with Film City, Galgotias University and the Buddh International (F1) Circuit in the surrounding area. <a href="{P_JEWAR}" style="color:var(--ot);text-decoration:underline">See the full location guide</a>.</p>
  </div>
</div></div></section>

<section class="sec" id="explore-3d" aria-labelledby="pe-h" style="padding-bottom:clamp(24px,3vw,40px)">
  <div class="wrap"><div class="sec-h rv"><span class="eyebrow">Interactive layout</span><h2 id="pe-h">Explore Shri Ram Enclave <em>in 3D</em></h2><p>Explore every plot, compare plot sizes, check availability and discover your ideal property.</p></div></div>
  <div class="pe-wrap"><div class="pe" id="pe">
    <div class="pe-ph">{picture(PLAN_JPG, PLAN_WEBP, "Layout plan of Shri Ram Enclave, Rabhupura: the interactive 3D plot explorer is built from this plan", 1500, 1800)}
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
  {faq_html([FAQS["Price &amp; plots"][0], FAQS["Price &amp; plots"][1], FAQS["Visiting &amp; buying"][1], FAQS["Documents &amp; approvals"][1]])}
  <div class="links-r"><a href="{P_FAQ}">All buyer FAQs →</a><a href="{P_JEWAR}">Plots near Jewar Airport →</a></div>
</div></section>

{cta_band()}'''
    listing = {
        "@context": "https://schema.org", "@type": "RealEstateListing", "@id": BASE + P_PROJECT + "#listing",
        "url": BASE + P_PROJECT, "name": "Shri Ram Enclave, Rabhupura - residential plots",
        "description": "Residential plots from about 58 to 508 sq. yd. on a planned 180+ plot layout at Rabhupura, G.B. Nagar (Greater Noida), near the Yamuna Expressway and Jewar Airport.",
        "image": [BASE + HERO_JPG], "datePosted": "2026-11-29",
        "about": {"@type": "Place", "name": "Shri Ram Enclave, Rabhupura",
                  "address": {"@type": "PostalAddress", "addressLocality": "Rabhupura, Greater Noida", "addressRegion": "Uttar Pradesh", "addressCountry": "IN"},
                  "geo": {"@type": "GeoCoordinates", "latitude": 28.2586583, "longitude": 77.61398}},
        "offers": {"@type": "Offer", "priceCurrency": "INR", "priceSpecification": {"@type": "UnitPriceSpecification", "price": "40000", "priceCurrency": "INR", "unitText": "per sq. yd.", "valueAddedTaxIncluded": False},
                   "availability": "https://schema.org/InStock", "seller": {"@id": BASE + "/#org"}},
    }
    page(P_PROJECT, "Shri Ram Enclave, Rabhupura | Residential Plots from ₹40,000/sq. yd. | A1 Infratech",
         "Shri Ram Enclave, Rabhupura: 180+ residential plots (58–508 sq. yd.) from ₹40,000/sq. yd. near Jewar Airport & Yamuna Expressway. Layout plan, map, videos and site visit.",
         body, [ORG, listing, cj], cur=P_PROJECT,
         preload='<link rel="stylesheet" href="/assets/css/plot-explorer-v1.css">',
         extra='<script src="/assets/js/plot-loader-v1.js" defer></script>\n')

# ================================================================= JEWAR / LOCATION
def jewar():
    ch, cj = crumbs([("Home", "/"), ("Plots near Jewar Airport", P_JEWAR)])
    rows = "".join(f'<tr class="{"hl" if h else ""}"><td>{n}</td><td>{d}</td></tr>' for n, d, h in DIST)
    body = f'''<section class="pgh"><div class="wrap">{ch}
  <span class="eyebrow">Location guide · Rabhupura, Greater Noida</span>
  <h1>Plots near <em>Jewar Airport</em></h1>
  <p class="lead">Shri Ram Enclave at Rabhupura is about 10 km from the Jewar (Noida International) Airport site and about 5 km from the Yamuna Expressway. Here is what is around the project.</p>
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
  <div class="sec-h rv"><span class="eyebrow">Around Rabhupura</span><h2>What is <em>nearby.</em></h2></div>
  <div class="why-g">
    <article class="rv"><h3>Roads &amp; expressway</h3><p>The Yamuna Expressway, Jhajhar Road and Bulandshahr Road are each about 5 km from the project, giving Rabhupura road access in several directions.</p></article>
    <article class="rv"><h3>Airport belt</h3><p>Jewar Airport (Noida International) is about 10 km away. Rabhupura lies in the region where infrastructure investment around the airport is concentrated.</p></article>
    <article class="rv"><h3>Education &amp; lifestyle</h3><p>Galgotias University (10 km), Film City (4 km), Yamuna Gaurcity (8 km) and the Buddh International (F1) Circuit are all in the surrounding area.</p></article>
  </div>
</div></section>

<section class="sec alt"><div class="wrap"><div class="split">
  <div class="rv prose">
    <span class="eyebrow">Buying near Jewar</span><h2 style="margin:16px 0 20px;font-size:clamp(2rem,3.6vw,3rem)">Why buyers look at <em>Rabhupura.</em></h2>
    <p>Many buyers are looking at plots near the Jewar Airport belt because of the road network and institutions that are taking shape around it. Rabhupura is one such location in Gautam Buddha Nagar, close to the Yamuna Expressway.</p>
    <p>Shri Ram Enclave offers a planned layout with 30 ft and 24 ft roads, plantation, and plot sizes that start at about 58 sq. yd. and go up to 508 sq. yd., with most plots at 100 sq. yd. The starting rate is ₹40,000 per sq. yd.</p>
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
    page(P_JEWAR, "Plots near Jewar Airport, Rabhupura | Location & Distances | A1 Infratech",
         "Plots near Jewar Airport at Rabhupura, Greater Noida: 10 km to Jewar Airport, 5 km to Yamuna Expressway, 4 km to Film City. See distances, map and book a site visit.",
         body, [ORG, cj], cur=P_JEWAR)

# ================================================================= FAQ
def faqpage():
    ch, cj = crumbs([("Home", "/"), ("Rabhupura Plot FAQs", P_FAQ)])
    groups = ""
    allq = []
    for g, items in FAQS.items():
        groups += f'<h3>{g}</h3>' + faq_html(items)
        allq += items
    body = f'''<section class="pgh"><div class="wrap">{ch}
  <span class="eyebrow">Buyer guide</span>
  <h1>Rabhupura plots: <em>your questions</em></h1>
  <p class="lead">Straight answers on price, plot sizes, location, site visits and documents for Shri Ram Enclave at Rabhupura, Greater Noida.</p>
  <div class="btns"><button class="btn" data-open="customer">Ask our team <i>→</i></button></div>
</div></section>

<section class="sec alt"><div class="wrap faq-g">{groups}
  <div class="links-r"><a href="{P_PROJECT}">Project details →</a><a href="{P_JEWAR}">Location guide →</a></div>
</div></section>

{cta_band('Still have <em>a question?</em>', 'Share your budget and requirement and our team will call you with plot availability and arrange a free site visit.')}'''
    fq = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": plain(q), "acceptedAnswer": {"@type": "Answer", "text": plain(a)}} for q, a in allq]}
    page(P_FAQ, "Rabhupura Plot FAQs: Price, Location, Documents | Shri Ram Enclave | A1 Infratech",
         "Answers to common questions on Rabhupura plots: price from ₹40,000/sq. yd., plot sizes, distance to Jewar Airport, site visits, documents and registry at Shri Ram Enclave.",
         body, [ORG, fq, cj], cur=P_FAQ)

home(); project(); jewar(); faqpage()

# ================================================================= sitemap / robots
urls = [("/", "1.0", "weekly"), (P_PROJECT, "0.9", "weekly"), (P_JEWAR, "0.8", "monthly"), (P_FAQ, "0.8", "monthly"), ("/hiring", "0.5", "monthly")]
sm = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "".join(
    f'  <url>\n    <loc>{BASE}{u}</loc>\n    <lastmod>{LASTMOD}</lastmod>\n    <changefreq>{c}</changefreq>\n    <priority>{p}</priority>\n  </url>\n' for u, p, c in urls) + '</urlset>\n'
open(os.path.join(ROOT, "sitemap.xml"), "w").write(sm)
