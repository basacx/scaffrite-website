# Scaffrite Labour Hire website

Live site: https://basacx.github.io/scaffrite-website/

A small multi-page site built with [Jekyll](https://jekyllrb.com/), which
GitHub Pages runs automatically on every push to `main`. There is nothing to
install to publish changes: edit, commit, push.

## Pages

| URL           | File            |
| ------------- | --------------- |
| `/`           | `index.html`    |
| `/services/`  | `services.html` |
| `/projects/`  | `projects.html` |
| `/booking/`   | `booking.html`  |
| 404 page      | `404.html`      |

## Where things live

```
_config.yml            Site name, contact details, base URL
_layouts/default.html  The page shell (<head>, header, footer) every page uses
_includes/             Shared pieces: header, footer, cards, banners
_data/                 Content lists: navigation, services, projects
assets/css/styles.css  Custom theme styles
assets/js/             tailwind.config.js (theme colours/fonts), main.js (menu),
                       booking.js (booking form, booking page only)
assets/img/            Images and favicon
```

- **Add a nav link:** add an entry to `_data/navigation.yml`.
- **Add or edit a project:** edit `_data/projects.yml`.
- **Add a page:** create `my-page.html` starting with front matter:

  ```
  ---
  layout: default
  title: My Page
  permalink: /my-page/
  description: One sentence for search results.
  ---
  ```

Always link with the `relative_url` filter, e.g.
`{{ '/services/' | relative_url }}`, so links work under the
`/scaffrite-website/` sub-path and keep working if the site moves to its own
domain (then set `baseurl: ""` in `_config.yml`).

## Preview locally (optional)

Needs Ruby. Then:

```sh
gem install jekyll
jekyll serve
```

and open http://localhost:4000/scaffrite-website/.

Opening the `.html` files directly in a browser won't work, because the shared
header and footer are filled in by Jekyll.

## Known to-dos before launch

- Replace the hot-linked project photos (`_data/projects.yml`, home hero) with
  Scaffrite's own images in `assets/img/`.
- Connect the booking form to a real form service; it currently only
  simulates sending (see the TODO in `assets/js/booking.js`).
- Add a privacy policy page (the form collects personal details) and real
  social media links (see comments in `_includes/footer.html`).
- Swap the Tailwind Play CDN for a compiled stylesheet for production speed.
