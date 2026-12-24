<%inherit file="base.mako"/>
<%namespace name="c" file="components.mako"/>
## The hero repeats Site.description, with hand-picked line breaks.
<section class="hero">
  <div class="hero-text">
    <h1><span class="line">Short <span class="accent">stories</span>,</span> <span class="line">blog posts, opinions,</span> <span class="line">notes and links.</span></h1>
  </div>
  <div class="hero-art">${c.grin_hero()}</div>
</section>
<section aria-labelledby="latest">
  <div class="section-head">
    <h2 id="latest">Latest</h2>
    <a class="more-link" href="/tags/">Browse by tag →</a>
  </div>
  ${c.entry_list(entries, level=3)}
</section>
