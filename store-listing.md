# Chrome Web Store listing: Phone-Ready Check

Copy each field into the Chrome Web Store Developer Dashboard.

## Store listing tab

**Name** (from manifest)
Phone-Ready Check: small business website checker

**Summary** (manifest `description`, max 132 characters)
Check any small business website for phone visitors: tap-to-call, viewport, page weight, load time, schema and HTTPS.

**Category**
Developer Tools

**Language**
English

**Detailed description**

Is this website ready for phone visitors? Click the Phone-Ready Check icon on any page and get a clear pass, warning or fail for the things that cost small businesses calls, each with a one-line fix in plain English.

WHAT IT CHECKS
- Tap-to-call: is there a working tel: link, and can visitors see it without scrolling? It also catches "broken call buttons", links like http://5550100 that look like a phone number but open an error page instead of calling.
- Mobile viewport tag: is the page set up to fit a phone screen, and does it let people zoom?
- Page weight: roughly how much the page downloads, and the 3 largest files.
- Main content load time: Largest Contentful Paint as measured on your device and connection.
- Main image setup: is the hero image a CSS background, lazy-loaded, or missing fetchpriority="high"?
- Title and meta description: both present, with their lengths.
- Local business schema: LocalBusiness or a subtype such as Plumber, Dentist, HairSalon or RoofingContractor, including @graph markup.
- HTTPS.

HOW YOU COMPARE
Results are compared with the Small Business Website Report 2026 from Aman Web Designs, which tested 1,020 small business homepages in the US, UK, Canada and Australia with PageSpeed Insights (mobile) on 12 Nov 2026. For example: 67.5% had a tap-to-call link, the median page weighed 2.5 MB, and only 12.3% showed their main content within 2.5 seconds in Google's mobile test.

COPY THE REPORT
One click copies a plain-text report you can paste into an email to a client, a developer or your web host.

PRIVATE BY DESIGN
- No data leaves your browser. No analytics, no tracking, no account.
- The extension makes no network requests of its own.
- It runs only when you click its icon, and only on that tab.
- Open source under the MIT license.

GOOD TO KNOW
Load time and page weight are measured in your own browser, so they are approximate and usually faster than Google's mobile test, which simulates a mid-range phone on a slow network. The "Run Google's full phone test" button links to a free check on amanwebdesigns.com for that.

Chrome does not allow extensions to run on chrome:// pages or the Chrome Web Store, so those pages show a short message instead.

Made by Aman Web Designs, a small web design studio: https://amanwebdesigns.com/

**Graphic assets**
- Icon: `icons/icon-128.png`
- Screenshot (1280x800): `store/screenshot-1.png`
- Small promo tile (440x280): `store/promo-small.png`

**Additional fields**
- Homepage URL: https://amanwebdesigns.com/
- Support URL: the GitHub repository's Issues page (add once the repo is public)

## Privacy practices tab

**Single purpose description**
Phone-Ready Check has one purpose: when the user clicks its icon, it checks the web page in the current tab for common phone-readiness problems (tap-to-call links, viewport tag, page weight, load time, main image setup, title and meta description, local business schema and HTTPS) and shows the results with suggested fixes.

**Permission justification: activeTab**
Needed to read the page the user is looking at, only after the user clicks the extension icon. It gives temporary access to that one tab, so the extension needs no host permissions and cannot see other tabs or sites.

**Permission justification: scripting**
Needed to run the extension's own read-only check function (packaged with the extension) in the active tab via chrome.scripting.executeScript. The function reads links, meta tags, structured data and the browser's performance timing data and returns the results to the popup. It does not change the page.

**Host permission justification**
Not applicable. The extension requests no host permissions.

**Remote code**
No, I am not using remote code. All JavaScript is included in the extension package.

**Data usage**
What user data do you plan to collect from users now or in the future? None. Leave every box unchecked:
- Personally identifiable information: No
- Health information: No
- Financial and payment information: No
- Authentication information: No
- Personal communications: No
- Location: No
- Web history: No
- User activity: No
- Website content: No (page content is read locally to show results in the popup; it is never collected, stored or transmitted)

Certifications (tick all three):
- I do not sell or transfer user data to third parties, outside of the approved use cases.
- I do not use or transfer user data for purposes that are unrelated to my item's single purpose.
- I do not use or transfer user data to determine creditworthiness or for lending purposes.

**Privacy policy URL**
Host PRIVACY.md publicly (for example the GitHub file URL, or a page on amanwebdesigns.com) and paste that URL here.

## Distribution

- Visibility: Public
- Regions: All regions
- Pricing: Free
