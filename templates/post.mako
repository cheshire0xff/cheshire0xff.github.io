<%inherit file="base.mako"/>
<%namespace name="c" file="components.mako"/>
<article class="post">
  <header class="post-header">
    % if entry.section:
    <a class="chip" href="/${entry.section}/">${c.section_name(entry.section)}</a>
    % endif
    <h1>${variant.title}</h1>
    % if entry.section and variant.summary:
    <p class="standfirst">${variant.summary}</p>
    % endif
    % if entry.section or entry.has_translation:
    <div class="post-meta">
      % if entry.section:
      <span>
        % if entry.date:
        <time datetime="${entry.date.isoformat()}">${c.date_text(entry.date, variant.lang)}</time> ·
        % endif
        ${c.reading_text(variant.reading_minutes, variant.lang)}
      </span>
      % endif
      % if entry.has_translation:
      <div class="lang-switch" role="group" aria-label="Language">
        % for lang in entry.langs:
        % if lang == variant.lang:
        <span class="active" aria-current="true">${lang.upper()}</span>
        % else:
        <a href="${entry.url(lang)}" hreflang="${lang}" lang="${lang}"
           title="${lang_names[lang]}">${lang.upper()}</a>
        % endif
        % endfor
      </div>
      % endif
    </div>
    % endif
  </header>
  <div class="prose">
    ${variant.html | n}
  </div>
  % if variant.ai_note or entry.tags:
  <footer class="post-footer">
    % if variant.ai_note:
    <p class="ai-note">${variant.ai_note}</p>
    % endif
    ${c.tag_list(entry)}
  </footer>
  % endif
</article>
% for url in entry.script_urls():
<script type="module" src="${url}"></script>
% endfor
