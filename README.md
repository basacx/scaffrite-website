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

| `/careers/`   | `careers.html`  |
| `/privacy/`   | `privacy.html`  |

## Where things live

```
_config.yml            Site name, email, phone, booking form endpoint, social links
_layouts/default.html  The page shell (<head>, header, footer) every page uses
_includes/             Shared pieces: header, footer, cards, banners, icons
_data/                 Content lists: navigation, services, projects, project
                       types, service areas, credentials, FAQ, job roles
_tailwind/site.css     Stylesheet SOURCE (Tailwind + custom styles). Edit this.
assets/css/site.css    Compiled stylesheet. Generated, don't edit by hand.
assets/js/             main.js (menu, project filter, image fallback),
                       forms.js (shared form sending; careers form),
                       booking.js (booking calendar and form)
assets/fonts/          Self-hosted web fonts
assets/img/            Favicon, app icons, social-share image
scripts/make-images.js Regenerates the social-share image and app icons
tailwind.config.js     Theme colours/fonts and which files Tailwind scans
```

- **Add a nav link:** add an entry to `_data/navigation.yml`.
- **Edit job roles:** edit `_data/roles.yml` (also fills the careers form's role list).
- **Add or edit a project:** edit `_data/projects.yml`. New categories appear
  in the projects filter automatically.
- **Edit FAQs, service areas, project types or credentials:** edit the matching
  file in `_data/`. They update everywhere they're used.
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

## Styles: rebuild after changing classes

The site uses a compiled Tailwind stylesheet (about 28 KB) instead of the
Tailwind CDN script, so pages load fast and don't flash unstyled. Tailwind only
includes classes it finds in the files, so **after adding or changing classes
in any page, include or script, rebuild and commit `assets/css/site.css`:**

```sh
npm install        # once
npm run build:css  # or: npm run watch:css while editing
```

## Tests

`tests/` holds Playwright tests that build the site and check every page at
seven screen widths (no sideways scrolling or overflowing text), run an
automated accessibility audit (WCAG 2.1 AA), and exercise the menu, booking
calendar, both forms, the projects filter and the FAQ, on desktop and phone.
They run automatically on every pull request. To run them locally (needs
Ruby with Jekyll, and Node):

```sh
npm install
npx playwright install chromium   # once
npm test
```

## Booking form

This dev build has `booking_endpoint: "demo"`: forms show a "Demo build"
notice, act as if they sent, and show what would have been sent. Nothing
leaves the browser. Before launch, set `booking_endpoint` in `_config.yml` to a form service URL (Formspree,
Web3Forms or similar, free tiers available) and booking requests and job
applications are both sent there.
Until then, pressing submit opens the visitor's email app with the booking
written out, addressed to `email` in `_config.yml`.

The form has a hidden spam-trap field, validates every field, and shows a
retry plus email fallback if sending fails.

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
  Scaffrite's own images in `assets/img/`. If a photo fails to load, a branded
  placeholder shows instead of a broken image.
- Replace `booking_endpoint: "demo"` in `_config.yml` with a real form
  service URL (see "Booking form" above).
- Replace the test phone number (`phone_display`, `phone_tel`) in
  `_config.yml` with the real one.
- Review the privacy policy (`privacy.html`) against how bookings are handled.
- Check the claims in `_data/credentials.yml` and `_data/faq.yml` are current.
- Add social profile URLs under `social:` in `_config.yml`.
- `robots.txt` and the sitemap only take full effect once the site is on its
  own domain.
