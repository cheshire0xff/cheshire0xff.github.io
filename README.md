# cheshire0xff.github.io

Personal site: short stories, blog, opinions, notes and links.
Live at **https://cheshire0xff.github.io/**

Built with a small Python static site generator (Mako templates, Markdown content), managed with [uv](https://docs.astral.sh/uv/) and deployed to GitHub Pages by GitHub Actions.

## Writing content

Each post is a folder with one Markdown file per language; the filename is the language code (`en`, `pl`):

```
content/stories/cien/
    en.md        # English, the default
    pl.md        # optional translation
    assets/      # optional images
    figures.ts   # optional script for interactive figures
```

- Sections: `content/stories/`, `content/blog/`, `content/opinions/`, `content/notes/`, `content/pages/` (About, Links).
- Notes are longer explainers.
- Interactive figures are HTML written straight into the Markdown, styled by the `.demo` classes in `static/style.css`. A TypeScript file in the post's folder, such as `figures.ts`, is bundled by esbuild into `figures.js` beside the page, which loads it as a module. Give each figure a `<noscript>` line. Longer scripts can keep their parts in a subfolder, and code that several posts share goes in `content/lib/`.
- Math: `$...$` inline and `$$...$$` on its own lines, in TeX. The build turns it into MathML, so pages need no script; TeX it can't render stops the build.
- `[toc]` on its own line becomes a list of the post's headings.
- Entries from the same day are listed in slug order, so a numbered series reads in order.
- Front matter: `title` (required), `date`, `tags`, `summary`, `draft: true`, `original: <lang>`, `ai: <model name>`.
- `ai: Claude Sonnet 5.5` adds a note ("Written with AI assistance (…)") at the end of that language file's page. It is set per language file, so an original and its translation can differ; omit it for fully human-written text. Works in every section.
- The default language is `en` when present; `original:` overrides it.
- A PL | EN switch is shown only when a post has more than one language file.
- `date` must match across the language files of a post; tags are merged.

## Development

```powershell
uv sync
npm ci                    # esbuild, which the build needs, and the TypeScript checks
uv run sitegen serve      # build and serve on http://127.0.0.1:8000
uv run sitegen build      # build into dist/
uv run mypy --strict
uv run pylint src tests
uv run pytest
npm run check             # tsc, typescript-eslint and prettier on the TypeScript
npm run format            # prettier --write
```

## Deployment

Pushing to `main` runs `.github/workflows/pages.yml`: TypeScript checks, type checks, lint, tests, build, deploy.
Pages source must be set to **GitHub Actions** (Settings → Pages).
`.github/workflows/ci.yml` runs the same checks for branches and pull requests.
