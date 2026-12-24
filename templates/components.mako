<%!
SECTION_NAMES = {"stories": "Stories", "blog": "Blog", "opinions": "Opinions", "notes": "Notes"}
SECTION_KINDS = {"stories": "Story", "blog": "Blog", "opinions": "Opinion", "notes": "Note"}
MONTHS = {
    "en": ("Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"),
    "pl": ("sty", "lut", "mar", "kwi", "maj", "cze", "lip", "sie", "wrz", "paź", "lis", "gru"),
}
READING = {"en": "{} min read", "pl": "{} min czytania"}


def nice_date(date, lang="en"):
    month = MONTHS.get(lang, MONTHS["en"])[date.month - 1]
    if lang == "pl":
        return f"{date.day} {month} {date.year}"
    return f"{month} {date.day}, {date.year}"
%>

<%def name="section_name(section)">${SECTION_NAMES.get(section, section)}</%def>
<%def name="date_text(date, lang='en')">${nice_date(date, lang)}</%def>
<%def name="reading_text(minutes, lang='en')">${READING.get(lang, READING["en"]).format(minutes)}</%def>

<%def name="grin_logo()">\
<svg class="grin" width="44" height="22" viewBox="0 0 320 160" aria-hidden="true" focusable="false"><path class="grin-mouth" d="M20 40Q160 232 300 40Q160 128 20 40Z"/><path class="grin-teeth" d="M100 68v58M140 76v66M180 76v66M220 68v58" stroke-width="12"/></svg>\
</%def>

<%def name="grin_small()">\
<svg class="grin grin--small" width="28" height="14" viewBox="0 0 320 160" aria-hidden="true" focusable="false"><path class="grin-mouth" d="M12 36Q160 196 308 36Q160 120 12 36Z"/></svg>\
</%def>

<%def name="grin_hero()">
<svg class="grin" width="340" height="200" viewBox="0 0 340 200" aria-hidden="true" focusable="false">
  <g class="stars">
    <circle cx="40" cy="30" r="2"/>
    <circle cx="300" cy="18" r="3"/>
    <circle cx="250" cy="182" r="2"/>
    <circle cx="70" cy="170" r="2.5"/>
    <circle cx="326" cy="120" r="1.5"/>
  </g>
  <g transform="translate(10 20)">
    <g class="grin-float">
      <path class="grin-mouth" d="M12 36Q160 196 308 36Q160 120 12 36Z"/>
      <path class="grin-lip" d="M12 36Q160 158 308 36" stroke-width="3"/>
      <path class="grin-teeth" d="M60 56v26M100 69v36M140 75v42M180 75v42M220 69v36M260 56v26" stroke-width="4"/>
    </g>
  </g>
</svg>
</%def>

<%def name="entry_list(entries, level=2)">
% if not entries:
<p class="empty">${grin_small()}Nothing here yet.</p>
% else:
<ul class="cards">
% for entry in entries:
  <li class="card card--${entry.section or 'page'}">
    % if entry.section in SECTION_KINDS:
    <span class="kicker">${SECTION_KINDS[entry.section]}</span>
    % endif
    <h${level} class="card-title"><a href="${entry.url()}">${entry.main.title}</a></h${level}>
    % if entry.main.summary:
    <p class="card-summary">${entry.main.summary}</p>
    % endif
    <p class="card-meta">
      % if entry.date:
      <time datetime="${entry.date.isoformat()}">${nice_date(entry.date)}</time>
      <span aria-hidden="true">·</span>
      % endif
      <span>${entry.main.reading_minutes} min</span>
      % if entry.has_translation:
      % for lang in entry.langs:
      <span class="badge" title="${lang_names[lang]}">${lang.upper()}</span>
      % endfor
      % endif
    </p>
  </li>
% endfor
</ul>
% endif
</%def>

<%def name="tag_list(entry)">
% if entry.tags:
<ul class="tags">
% for tag in entry.tags:
  <li><a class="tag" href="/tags/${tag_slug(tag)}/">#${tag}</a></li>
% endfor
</ul>
% endif
</%def>
