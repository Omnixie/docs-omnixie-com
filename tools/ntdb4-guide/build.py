#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Build the NTDB4 x Omnixie X DIY Kit guide for docs.omnixie.com.

Page bodies live in tools/ntdb4-guide/pages/<lang>/<page>.html (written by Yan,
originally in yan-source-code/instruction_ntdb4/src/pages). This script wraps
them in the docs.omnixie.com site chrome (same top nav, hero, back link and
footer as every other product page) and writes ntdb4-diy-kit/<lang>/<page>.html.

Usage (from the repo root):  python3 tools/ntdb4-guide/build.py
"""
import os

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(HERE))
OUT = os.path.join(REPO, "ntdb4-diy-kit")
SITE = "https://docs.omnixie.com/ntdb4-diy-kit"

PAGES = ["index", "bom", "wiring", "flash", "setup", "faq"]

LANGS = {
    "en": {
        "html": "en", "switch_label": "中文", "switch_to": "zh",
        "menu": ["Overview", "Parts", "Wiring", "Flashing", "Web setup", "FAQ"],
        "title": ["Build a 4-tube nixie clock with NTDB4", "Bill of materials", "Wiring",
                  "Flashing the firmware", "Web setup", "FAQ"],
        "site": "NTDB4 × Omnixie X DIY Kit",
        "subtitle": "Step-by-step guide: NTDB4 + NCH6300HV + ESP32-S3 WiFi nixie clock",
        "desc": "Build a complete 4-tube nixie clock with the Omnixie NTDB4 nixie tube driver board, "
                "the NCH6300HV HV module and an ESP32-S3 board running the Omnixie_X_DIYkit firmware.",
        "back": "Back to NTDB4", "products": "Products", "sections": "Guide sections",
    },
    "zh": {
        "html": "zh-CN", "switch_label": "EN", "switch_to": "en",
        "menu": ["概述", "物料清单", "硬件连接", "烧录固件", "网页设置", "常见问题"],
        "title": ["用 NTDB4 做一台 4 管辉光钟", "物料清单", "硬件连接", "烧录固件", "网页设置", "常见问题"],
        "site": "NTDB4 × Omnixie X DIY 套件",
        "subtitle": "使用说明：NTDB4 + NCH6300HV + ESP32-S3 WiFi 辉光钟",
        "desc": "用 Omnixie NTDB4 辉光管驱动板、NCH6300HV 高压模块和 ESP32-S3 开发板，"
                "配合 Omnixie_X_DIYkit 固件，组装一台完整的 4 管辉光钟。",
        "back": "返回 NTDB4", "products": "Products", "sections": "说明目录",
    },
}

BACK_ICON = ('<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" '
             'stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>')

HEAD = """<!doctype html>
<html lang="{html}" data-bs-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{title} - {site} - Omnixie</title>
<meta name="description" content="{desc}">
<meta name="robots" content="index, follow">
<link rel="canonical" href="{site_url}/{lang}/{page}.html">
<link rel="alternate" hreflang="en" href="{site_url}/en/{page}.html">
<link rel="alternate" hreflang="zh-CN" href="{site_url}/zh/{page}.html">
<link rel="icon" href="../../logo-small.svg" type="image/svg+xml">
<link rel="apple-touch-icon" sizes="180x180" href="../../logo-small.png">
<link href="../assets/tabler.min.css" rel="stylesheet">
<link href="../assets/doc.css" rel="stylesheet">
<link href="../assets/site-theme.css" rel="stylesheet">
</head>
<body>

<!-- Navigation (same as the rest of docs.omnixie.com) -->
<nav class="top-nav" role="navigation" aria-label="Main navigation">
  <a href="../../index.html" class="top-nav__logo" aria-label="Omnixie home">
    <img src="../../assets/img/logo/Omnixie-logo-reverse.png" alt="Omnixie" width="126" height="34">
  </a>
  <div class="top-nav__links">
    <a href="../../index.html" class="top-nav__link">Products</a>
    <a href="https://github.com/omnixie/" target="_blank" rel="noopener noreferrer" class="top-nav__link">GitHub</a>
    <a href="https://www.omnixie.com" target="_blank" rel="noopener noreferrer" class="top-nav__link">Store</a>
  </div>
  <div class="top-nav__actions">
    <a href="../{switch_to}/{page}.html" class="top-nav__lang" data-lang="{switch_to}" hreflang="{switch_to}">{switch_label}</a>
    <a href="https://www.omnixie.com" target="_blank" rel="noopener noreferrer" class="top-nav__shop">Shop Now</a>
    <button class="mobile-nav-toggle" aria-label="Toggle menu" aria-expanded="false" onclick="document.getElementById('mobile-nav').classList.toggle('mobile-nav--open'); this.setAttribute('aria-expanded', this.getAttribute('aria-expanded')==='false')">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 12h18M3 6h18M3 18h18"/></svg>
    </button>
  </div>
</nav>
<div id="mobile-nav" class="mobile-nav" role="navigation" aria-label="Mobile navigation">
  <a href="../../index.html">Products</a>
  <a href="../../ntdb4.html">NTDB4</a>
  <a href="https://github.com/omnixie/" target="_blank" rel="noopener noreferrer">GitHub</a>
  <a href="https://www.omnixie.com" target="_blank" rel="noopener noreferrer">Store</a>
</div>

<main>
  <section class="product-hero product-hero--compact">
    <div class="page-shell">
      <p class="product-hero__eyebrow">{site}</p>
      <h1 class="product-hero__name">{title}</h1>
      <p class="product-hero__subtitle">{subtitle}</p>
    </div>
  </section>

  <div class="page-shell guide-shell">
    <div class="guide-crumbs">
      <a href="../../ntdb4.html" class="back-nav">{back_icon}{back}</a>
      <a href="../../index.html" class="back-nav">{products}</a>
    </div>
    <nav class="guide-tabs" aria-label="{sections}">
{tabs}
    </nav>
"""

FOOT = """
{pager}
  </div>
</main>

<footer class="site-footer" role="contentinfo">
  <div class="page-shell">
    <div class="site-footer__inner">
      <div class="site-footer__brand">
        <img src="../../assets/img/logo/Omnixie-logo-reverse.png" alt="Omnixie" width="90" height="24">
        <span class="site-footer__tagline">the Light Never Fades</span>
      </div>
      <div class="site-footer__links">
        <a href="https://www.omnixie.com" target="_blank" rel="noopener noreferrer" class="site-footer__link">Store</a>
        <a href="https://github.com/omnixie/" target="_blank" rel="noopener noreferrer" class="site-footer__link">GitHub</a>
      </div>
    </div>
    <div class="site-footer__copy">Copyright &copy; 2009-2026 <a href="https://omnixie.com" target="_blank" rel="noopener noreferrer">Omnixie</a>. All rights reserved.</div>
  </div>
</footer>

<script src="../assets/tabler.min.js"></script>
<script src="../assets/doc.js"></script>
</body>
</html>
"""


def tabs_html(lang, current):
    labels = LANGS[lang]["menu"]
    items = []
    for name, label in zip(PAGES, labels):
        active = ' class="guide-tab guide-tab--active" aria-current="page"' if name == current else ' class="guide-tab"'
        items.append('      <a href="%s.html"%s>%s</a>' % (name, active, label))
    return "\n".join(items)


def pager_html(lang, i):
    labels = LANGS[lang]["menu"]
    prev_link = ('<a class="btn" href="%s.html">&larr; %s</a>' % (PAGES[i - 1], labels[i - 1])) if i > 0 else "<span></span>"
    next_link = ('<a class="btn btn-primary" href="%s.html">%s &rarr;</a>' % (PAGES[i + 1], labels[i + 1])) \
        if i + 1 < len(PAGES) else "<span></span>"
    return '<div class="d-flex justify-content-between mt-4 doc-pager">%s%s</div>' % (prev_link, next_link)


def render(lang, i, name):
    s = LANGS[lang]
    with open(os.path.join(HERE, "pages", lang, name + ".html"), encoding="utf-8") as f:
        body = f.read()
    body = body.replace('src="assets/', 'src="../assets/').replace('href="assets/', 'href="../assets/')
    head = HEAD.format(
        html=s["html"], title=s["title"][i], site=s["site"], desc=s["desc"], site_url=SITE, lang=lang, page=name,
        switch_to=s["switch_to"], switch_label=s["switch_label"], subtitle=s["subtitle"],
        back_icon=BACK_ICON, back=s["back"], products=s["products"], sections=s["sections"],
        tabs=tabs_html(lang, name))
    return head + body + FOOT.format(pager=pager_html(lang, i))


def build():
    for lang in LANGS:
        os.makedirs(os.path.join(OUT, lang), exist_ok=True)
        for i, name in enumerate(PAGES):
            path = os.path.join(OUT, lang, name + ".html")
            with open(path, "w", encoding="utf-8") as f:
                f.write(render(lang, i, name))
            print("wrote", os.path.relpath(path, REPO))


if __name__ == "__main__":
    build()
