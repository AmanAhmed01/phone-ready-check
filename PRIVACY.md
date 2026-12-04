# Privacy policy: Phone-Ready Check

_Last updated: 5 December 2026_

Phone-Ready Check is a free Chrome extension made by Aman Web Designs (https://amanwebdesigns.com/).

## Summary

Phone-Ready Check does not collect, store, sell or share any data. Everything happens inside your browser.

## What the extension does

When you click the Phone-Ready Check icon, the extension runs a read-only check on the page in your current tab. It reads things like the page's links, meta tags, structured data and the browser's own timing data, then shows the results in the popup. The results disappear when you close the popup.

## What it does not do

- It makes no network requests of its own. No page content, URL or result is sent anywhere.
- It has no analytics, tracking, cookies, accounts or advertising.
- It stores nothing (no `chrome.storage`, no local files).
- It does not run on any page until you click its icon, and it never runs in the background.
- It does not change the pages you check.
- It loads no remote code. All code ships inside the extension package.

## Links in the popup

The popup has links to amanwebdesigns.com (the benchmark report and a free website check). They open in a new tab only if you click them, and carry standard UTM tags (`utm_source=chrome-extension`) so the site knows the visit came from the extension. They do not include the address of the page you checked or any of its results.

## Clipboard

"Copy report" writes a text summary to your clipboard only when you click that button. The extension never reads your clipboard.

## Permissions

| Permission | Why it is needed |
| --- | --- |
| `activeTab` | Gives temporary access to the current tab, only after you click the extension icon. No access to any other tab or site. |
| `scripting` | Runs the read-only check function in that tab so it can read the page. |

The extension requests no host permissions.

## Contact

Questions about this policy: https://amanwebdesigns.com/
