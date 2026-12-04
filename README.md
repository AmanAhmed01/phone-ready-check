# Phone-Ready Check: small business website checker

A free, open-source Chrome extension from [Aman Web Designs](https://amanwebdesigns.com/) that checks whether the website in your current tab is ready for phone visitors. Click the toolbar icon and get pass / warning / fail results with a plain-English fix for each one.

![Phone-Ready Check popup showing example results](store/screenshot-1.png)

## What it checks

| Check | What it looks for |
| --- | --- |
| Tap-to-call | A visible `tel:` link, and whether one is in the first screen. Flags "broken call buttons": links like `http://5550100` that hold a phone number but are not `tel:` links. |
| Mobile viewport tag | `<meta name="viewport">` with `width=device-width`, and whether it blocks zooming. |
| Page weight | Approximate total downloaded, from the browser's Resource Timing data, plus the 3 largest files. |
| Main content load time | Largest Contentful Paint (LCP) as measured in your browser session, plus the LCP element. |
| Main image setup | Whether the LCP image is a CSS background, has `loading="lazy"`, or lacks `fetchpriority="high"`. |
| Title and meta description | Both present, with their lengths. |
| Local business schema | `LocalBusiness` or a subtype (Plumber, Dentist, HairSalon, RoofingContractor, GeneralContractor and 100+ more) in JSON-LD, including `@graph` and arrays. Microdata is also read. |
| HTTPS | The page is served over HTTPS. |

Each result is compared with figures from the [Small Business Website Report 2026](https://amanwebdesigns.com/guides/small-business-website-report-2026/?utm_source=github&utm_medium=referral&utm_campaign=phone-ready-check), which tested 1,020 small business homepages (US, UK, Canada, Australia) with PageSpeed Insights on mobile on 12 Nov 2026.

"Copy report" puts a plain-text summary on your clipboard, ready to paste into an email or a ticket.

### Good to know

- **Load time is from your device and connection.** It is not Google's mobile test, which simulates a mid-range phone on a slow network. For that, use the "Run Google's full phone test" button.
- **Page weight is approximate.** Files from other sites often report a size of 0 to the page, and files served from cache may count as small.
- **Checks run at your window size.** A call button that only shows on phones is reported as hidden; check it in DevTools device mode.
- For the most accurate load time, reload the page with its tab in front, then run the check.
- Chrome does not let extensions run on `chrome://` pages or the Chrome Web Store. Local `file://` pages need "Allow access to file URLs" turned on for the extension.

## Install from source

1. Download or clone this repository.
2. Open `chrome://extensions` in Chrome.
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and choose this folder (the one with `manifest.json`).
5. Pin Phone-Ready Check from the puzzle-piece menu, open any website and click the icon.

## Privacy

No data leaves your browser. The extension has no server, no analytics and no tracking, and it makes no network requests of its own. It reads the page only when you click the icon, and it does not store anything. See [PRIVACY.md](PRIVACY.md).

Permissions:

- `activeTab`: lets the extension read the current tab only after you click its icon.
- `scripting`: runs the read-only check function in that tab.

No host permissions, no remote code.

## Project files

```
manifest.json      Manifest V3
popup.html/.css    The popup UI
popup.js           Runs the check in the active tab and renders results
checker.js         The read-only function injected into the page
report.js          Scoring, benchmark figures and the plain-text report
icons/             16, 32, 48 and 128 px icons
scripts/           make_icons.py (Pillow) and render_store_assets.py (Playwright)
store/             Store screenshot and promo tile
```

Plain JavaScript, no build step and no dependencies.

## License

[MIT](LICENSE). Copyright (c) 2026 Aman Ahmed.

## Made by Aman Web Designs

Phone-Ready Check is made by [Aman Web Designs](https://amanwebdesigns.com/), a small web design studio that builds fast, phone-friendly websites for small businesses.
