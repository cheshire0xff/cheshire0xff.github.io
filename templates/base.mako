<%namespace name="c" file="components.mako"/>\
<%! import datetime %>\
<!doctype html>
<html lang="${page.lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${page.title if page.path == "/" else page.title + " · " + site.title}</title>
  <meta name="description" content="${page.description or site.description}">
  <link rel="canonical" href="${site.url}${page.path}">
  % for lang, url in page.alternates:
  <link rel="alternate" hreflang="${lang}" href="${site.url}${url}">
  % endfor
  <link rel="alternate" type="application/rss+xml" title="${site.title}" href="/rss.xml">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="preload" href="/fonts/bricolage-grotesque-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="/fonts/literata-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/style.css">
  <script>
    try {
      var theme = localStorage.getItem("theme");
      if (theme === "light" || theme === "dark") { document.documentElement.dataset.theme = theme; }
    } catch (e) {}
  </script>
</head>
<body>
  <a class="skip-link" href="#content">Skip to content</a>
  <header class="site-header">
    <a class="brand" href="/">${c.grin_logo()}${site.title}</a>
    <nav class="site-nav" aria-label="Main">
      % for href, label in nav:
      % if page.path.startswith(href):
      <a class="active" href="${href}" aria-current="${'page' if page.path == href else 'true'}">${label}</a>
      % else:
      <a href="${href}">${label}</a>
      % endif
      % endfor
    </nav>
    <button id="theme-toggle" class="theme-toggle" type="button" aria-label="Dark mode" aria-pressed="true">
      <svg class="icon-sun" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>
      <svg class="icon-moon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>
    </button>
  </header>
  <main id="content">
    ${next.body()}
  </main>
  <footer class="site-footer">
    <span class="footer-brand">${c.grin_small()}${site.title} · ${datetime.date.today().year}</span>
    <nav class="footer-links" aria-label="Footer">
      <a href="/tags/">Tags</a>
      <a href="/rss.xml">RSS</a>
    </nav>
  </footer>
  <script src="/theme.js"></script>
</body>
</html>
