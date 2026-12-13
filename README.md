# Recipe Site

This is a hub for all of the recipes that I want to keep track of. 

Most are from a Knight Family Cookbook compiled by Lori Knight.

To access the finished Recipe Site, click [here](https://philknight93.github.io/Recipe-Site/).

## Adding a recipe

Copy `_recipes/_template.md` to a new file in `_recipes/` (for example
`_recipes/chili.md`) and fill in the front matter:

- `title`, `description`, `source`, `yield`: plain text, leave blank if unknown.
- `tags`: a YAML list, for example `tags: [family, dessert]`. Known tags:
  `family`, `tp`, `entree`, `side`, `dessert`, `sugarfree`, `snack`,
  `drink`, `hello-fresh`, `draft`. Drafts are excluded from search and
  category pages but are still published and listed on `drafts.html`.
- `youtube`: optional full watch URL, for example
  `https://www.youtube.com/watch?v=...`.

Write ingredients and instructions in Markdown below the front matter.

## Running locally

Requires Ruby 3.1 or newer.

```sh
bundle install
bundle exec jekyll serve --baseurl ""
```

Then open <http://localhost:4000>. The `--baseurl ""` flag is only needed
locally; the deployed site lives under `/Recipe-Site`.

Validate recipe front matter with:

```sh
python3 scripts/check_front_matter.py
```

## Deployment

Pushes to `master` build and deploy via GitHub Actions
(`.github/workflows/jekyll.yml`). In the repo settings, Pages source must
be set to "GitHub Actions".
