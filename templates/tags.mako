<%inherit file="base.mako"/>
<%namespace name="c" file="components.mako"/>
<h1 class="page-title">Tags</h1>
% if not tags:
<p class="empty">${c.grin_small()}No tags yet.</p>
% else:
<ul class="tags tag-cloud">
% for tag, entries in tags:
  <li><a class="tag" href="/tags/${tag_slug(tag)}/">#${tag}<span class="count">${len(entries)}</span></a></li>
% endfor
</ul>
% endif
