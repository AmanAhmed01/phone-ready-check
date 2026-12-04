/*
 * Phone-Ready Check: scoring and plain-text report.
 * Turns the raw object from checker.js into pass / warning / fail results.
 * Pure functions only: no DOM, no network.
 */
/* exported PRC */
const PRC = (function () {
  'use strict';

  const UTM = 'utm_source=chrome-extension&utm_medium=referral&utm_campaign=phone-ready-check';
  const LINKS = {
    report: 'https://amanwebdesigns.com/guides/small-business-website-report-2026/?' + UTM,
    check: 'https://amanwebdesigns.com/free-website-check/?' + UTM,
    home: 'https://amanwebdesigns.com/?' + UTM
  };

  // Small Business Website Report 2026: 1,020 small business homepages (US/UK/CA/AU),
  // tested 12 Nov 2026 with PageSpeed Insights (mobile). Do not change without updating the report.
  const BENCH = {
    tapToCall: '67.5% of 1,020 small business homepages had a tap-to-call link.',
    viewport: '96.4% of small business homepages had a viewport tag.',
    weight: 'Median small business homepage: 2.5 MB. 22.8% were over 5 MB.',
    lcp: "Only 12.3% showed their main content within 2.5 s in Google's mobile test (median 7.2 s).",
    meta: '76.9% of small business homepages had a meta description.',
    schema: '40.9% of small business homepages had local business schema.',
    https: '96.8% of small business homepages used HTTPS.'
  };

  const STATUS_LABEL = { pass: 'Pass', warn: 'Warning', fail: 'Fail', info: 'Not measured' };

  function formatBytes(n) {
    if (!n || n < 0) return '0 KB';
    if (n < 1000 * 1000) return Math.max(1, Math.round(n / 1000)) + ' KB';
    return (n / (1000 * 1000)).toFixed(n < 10 * 1000 * 1000 ? 1 : 0) + ' MB';
  }

  function formatSeconds(ms) {
    return (ms / 1000).toFixed(1) + ' s';
  }

  function shortUrl(u) {
    try {
      const x = new URL(u);
      let p = x.pathname;
      const last = p.split('/').filter(Boolean).pop() || x.hostname;
      return last.length > 42 ? last.slice(0, 39) + '...' : last;
    } catch (e) {
      return String(u).slice(0, 42);
    }
  }

  function plural(n, one, many) {
    return n + ' ' + (n === 1 ? one : (many || one + 's'));
  }

  function checkTapToCall(r) {
    const t = r.tapToCall;
    const c = { id: 'tap', title: 'Tap-to-call button', benchmark: BENCH.tapToCall, details: [] };
    if (!t) return Object.assign(c, { status: 'info', summary: 'Could not read the links on this page.', fix: '' });

    if (t.broken > 0) {
      c.details.push('Broken: ' + t.brokenExamples.map(function (b) { return '"' + b.href + '"'; }).join(', '));
    }
    t.examples.forEach(function (e) { c.details.push('Works: ' + e.href + (e.text ? ' ("' + e.text + '")' : '')); });

    if (t.broken > 0) {
      c.status = 'fail';
      c.summary = t.broken === 1
        ? '1 call button points to a web address instead of "tel:", so tapping it shows an error instead of calling.'
        : t.broken + ' call buttons point to a web address instead of "tel:", so tapping them shows an error instead of calling.';
      if (t.telVisible > 0) c.summary += ' Other call links on the page do work.';
      c.fix = 'Change each broken href to "tel:" plus the full number with country code, e.g. tel:+15551234567.';
      return c;
    }
    if (t.telVisible > 0) {
      if (t.telInFirstScreen > 0) {
        c.status = 'pass';
        c.summary = 'A working call link is visible in the first screen.';
        c.fix = '';
      } else {
        c.status = 'warn';
        c.summary = 'A call link works, but visitors must scroll to find it.';
        c.fix = 'Put a "Call now" button in the header so it shows without scrolling.';
      }
      return c;
    }
    if (t.telTotal > 0) {
      c.status = 'warn';
      c.summary = 'A call link exists but is hidden at this window size (' + r.viewportWidth + ' px wide). It may only show on phones.';
      c.fix = 'Check in phone view (DevTools device mode) that the call button shows on small screens.';
      return c;
    }
    c.status = 'fail';
    c.summary = 'No tap-to-call link. Phone visitors have to copy your number by hand.';
    c.fix = 'Link your phone number with href="tel:+15551234567" (your number, with country code) and show it at the top.';
    return c;
  }

  function checkViewport(r) {
    const v = r.viewport;
    const c = { id: 'viewport', title: 'Mobile viewport tag', benchmark: BENCH.viewport, details: [] };
    if (!v) return Object.assign(c, { status: 'info', summary: 'Could not read the viewport tag.', fix: '' });
    if (!v.present) {
      return Object.assign(c, {
        status: 'fail',
        summary: 'No viewport tag, so phones show a shrunken desktop page.',
        fix: 'Add <meta name="viewport" content="width=device-width, initial-scale=1"> to the <head>.'
      });
    }
    c.details.push('content="' + v.content + '"');
    if (!v.deviceWidth) {
      return Object.assign(c, {
        status: 'warn',
        summary: 'Viewport tag found, but it does not set width=device-width.',
        fix: 'Use content="width=device-width, initial-scale=1".'
      });
    }
    if (v.blocksZoom) {
      return Object.assign(c, {
        status: 'warn',
        summary: 'Viewport tag is set, but it stops visitors from zooming in.',
        fix: 'Remove user-scalable=no and maximum-scale=1 so people can zoom.'
      });
    }
    return Object.assign(c, { status: 'pass', summary: 'The page is set up to fit phone screens.', fix: '' });
  }

  function checkWeight(r) {
    const w = r.weight;
    const c = { id: 'weight', title: 'Page weight (approximate)', benchmark: BENCH.weight, details: [] };
    if (!w || !w.requests) return Object.assign(c, { status: 'info', summary: 'The browser reported no download sizes for this page.', fix: '' });
    const mb = w.totalBytes / (1000 * 1000);
    w.largest.forEach(function (x) { c.details.push(formatBytes(x.size) + ' - ' + shortUrl(x.name) + ' (' + x.type + ')'); });
    if (w.unmeasured) {
      c.details.push(plural(w.unmeasured, 'file') + ' did not report a size (usually files from other sites), so the real total may be higher.');
    }
    const size = formatBytes(w.totalBytes);
    c.value = size;
    if (mb > 5) {
      c.status = 'fail';
      c.summary = 'About ' + size + ' downloaded. Heavy pages are slow on mobile data.';
    } else if (mb > 2.5) {
      c.status = 'warn';
      c.summary = 'About ' + size + ' downloaded, more than the typical small business homepage.';
    } else {
      c.status = 'pass';
      c.summary = 'About ' + size + ' downloaded. Light enough for phones.';
    }
    c.fix = c.status === 'pass' ? '' : 'Compress the largest files below (WebP/AVIF images, no autoplay video) and remove unused scripts.';
    return c;
  }

  function checkLcp(r) {
    const l = r.lcp;
    const c = { id: 'lcp', title: 'Main content load time (your device)', benchmark: BENCH.lcp, details: [] };
    if (!l || !l.available) {
      return Object.assign(c, {
        status: 'info',
        summary: 'Not measured. Reload the page with this tab in front, then run the check again.',
        fix: ''
      });
    }
    const t = formatSeconds(l.timeMs);
    c.value = t;
    c.details.push('Measured on your device and connection, not Google\'s mobile test. Phones on mobile data are usually slower.');
    if (l.selector || l.url) {
      c.details.push('Main element: <' + (l.selector || l.tag || 'unknown') + '>' + (l.url ? ' ' + shortUrl(l.url) : ''));
    }
    if (l.timeMs <= 2500) {
      c.status = 'pass';
      c.summary = 'Main content showed in ' + t + ' on your device and connection.';
      c.fix = '';
    } else if (l.timeMs <= 4000) {
      c.status = 'warn';
      c.summary = 'Main content took ' + t + ' on your device and connection. Google wants 2.5 s or less.';
      c.fix = 'Shrink the main image, preload it, and cut render-blocking scripts.';
    } else {
      c.status = 'fail';
      c.summary = 'Main content took ' + t + ' on your device and connection, well over Google\'s 2.5 s goal.';
      c.fix = 'Shrink the main image, preload it, and cut render-blocking scripts and fonts.';
    }
    return c;
  }

  function checkLcpImage(r) {
    const l = r.lcp;
    const c = { id: 'lcpimg', title: 'Main image setup', details: [] };
    if (!l || !l.available) {
      return Object.assign(c, { status: 'info', summary: 'Not measured (no main content timing available).', fix: '' });
    }
    if (l.kind === 'text') {
      return Object.assign(c, { status: 'pass', summary: 'The main content is text, so there is no hero image to slow it down.', fix: '' });
    }
    const problems = [];
    const fixes = [];
    if (l.kind === 'background') {
      problems.push('it is a CSS background image, which the browser finds late');
      fixes.push('use a real <img> tag with fetchpriority="high"');
    } else if (l.kind === 'img' && l.img) {
      if (l.img.loading === 'lazy') {
        problems.push('it has loading="lazy", which delays it');
        fixes.push('remove loading="lazy" from this image');
      }
      if (l.img.jsLazy) {
        problems.push('a lazy-load script holds it back');
        fixes.push('exclude this image from your lazy-load plugin');
      }
      if (l.img.fetchpriority !== 'high') {
        problems.push('it lacks fetchpriority="high"');
        fixes.push('add fetchpriority="high"');
      }
    } else if (l.kind === 'image' && l.elementRemoved) {
      return Object.assign(c, { status: 'info', summary: 'The main image was replaced after loading (e.g. a slider), so it could not be inspected.', fix: '' });
    }
    if (l.url) c.details.push('Image: ' + shortUrl(l.url));
    if (!problems.length) {
      return Object.assign(c, { status: 'pass', summary: 'The main image is set up to load early.', fix: '' });
    }
    c.status = 'warn';
    c.summary = 'The main image loads late: ' + problems.join('; ') + '.';
    c.fix = fixes.join(', ').replace(/^./, function (s) { return s.toUpperCase(); }) + '.';
    return c;
  }

  function checkMeta(r) {
    const m = r.meta;
    const c = { id: 'meta', title: 'Title and meta description', benchmark: BENCH.meta, details: [] };
    if (!m) return Object.assign(c, { status: 'info', summary: 'Could not read the page title.', fix: '' });
    c.details.push('Title (' + m.titleLength + ' chars): ' + (m.title || '(none)'));
    c.details.push('Description (' + m.descriptionLength + ' chars): ' + (m.description || '(none)'));
    const issues = [];
    const fixes = [];
    if (!m.title) {
      c.status = 'fail';
      c.summary = 'No title tag. Google has nothing to show as your headline.';
      c.fix = 'Add a title like "Service in City | Business Name" (under 60 characters).';
      return c;
    }
    if (!m.descriptionLength) {
      issues.push('no meta description');
      fixes.push('add a 120-155 character description that names your service, area and a reason to call');
    } else if (m.descriptionLength > 160) {
      issues.push('description is ' + m.descriptionLength + ' characters and will be cut off');
      fixes.push('trim the description to about 155 characters');
    } else if (m.descriptionLength < 50) {
      issues.push('description is very short (' + m.descriptionLength + ' characters)');
      fixes.push('expand the description to 120-155 characters');
    }
    if (m.titleLength > 65) {
      issues.push('title is ' + m.titleLength + ' characters and may be cut off');
      fixes.push('shorten the title to under 60 characters');
    } else if (m.titleLength < 15) {
      issues.push('title is very short');
      fixes.push('include your main service and town in the title');
    }
    if (!issues.length) {
      return Object.assign(c, {
        status: 'pass',
        summary: 'Title (' + m.titleLength + ' chars) and description (' + m.descriptionLength + ' chars) are both set.',
        fix: ''
      });
    }
    c.status = 'warn';
    c.summary = 'Title found, but ' + issues.join('; ') + '.';
    c.fix = fixes.join('; ').replace(/^./, function (s) { return s.toUpperCase(); }) + '.';
    return c;
  }

  function checkSchema(r) {
    const s = r.schema;
    const c = { id: 'schema', title: 'Local business schema', benchmark: BENCH.schema, details: [] };
    if (!s) return Object.assign(c, { status: 'info', summary: 'Could not read structured data.', fix: '' });
    const types = s.localTypes.concat(s.microdataLocalTypes.filter(function (t) { return s.localTypes.indexOf(t) < 0; }));
    if (s.invalidBlocks) c.details.push(plural(s.invalidBlocks, 'JSON-LD block') + ' could not be parsed (invalid JSON).');
    if (s.otherTypes.length) c.details.push('Other schema types: ' + s.otherTypes.join(', '));
    if (types.length) {
      return Object.assign(c, {
        status: s.invalidBlocks ? 'warn' : 'pass',
        summary: 'Found ' + types.join(', ') + ' schema' + (s.localTypes.length ? '' : ' (microdata)') + '.',
        fix: s.invalidBlocks ? 'Fix the invalid JSON-LD block so search engines can read all of it.' : ''
      });
    }
    return Object.assign(c, {
      status: 'warn',
      summary: s.jsonLdBlocks
        ? 'Structured data found, but no LocalBusiness type (or a subtype like Plumber or Dentist).'
        : 'No structured data found. Google has to guess your address, hours and service area.',
      fix: 'Add LocalBusiness JSON-LD (or your trade subtype) with name, address, phone, hours and area served.'
    });
  }

  function checkHttps(r) {
    const c = { id: 'https', title: 'Secure connection (HTTPS)', benchmark: BENCH.https, details: [] };
    if (r.https && r.https.secure) {
      return Object.assign(c, { status: 'pass', summary: 'The page loads over HTTPS.', fix: '' });
    }
    return Object.assign(c, {
      status: 'fail',
      summary: 'The page is not on HTTPS, so browsers label it "Not secure".',
      fix: 'Turn on a free SSL certificate at your host and redirect http:// to https://.'
    });
  }

  function evaluate(r) {
    return [
      checkTapToCall(r),
      checkViewport(r),
      checkWeight(r),
      checkLcp(r),
      checkLcpImage(r),
      checkMeta(r),
      checkSchema(r),
      checkHttps(r)
    ];
  }

  function tally(checks) {
    const t = { pass: 0, warn: 0, fail: 0, info: 0 };
    checks.forEach(function (c) { t[c.status] += 1; });
    return t;
  }

  function toText(r, checks) {
    const t = tally(checks);
    const lines = [];
    lines.push('Phone-Ready Check report');
    lines.push('Page: ' + r.url);
    lines.push('Checked: ' + new Date(r.checkedAt).toLocaleString() + ' (window ' + r.viewportWidth + ' px wide)');
    lines.push('Result: ' + t.pass + ' pass, ' + t.warn + ' warning, ' + t.fail + ' fail' + (t.info ? ', ' + t.info + ' not measured' : ''));
    lines.push('');
    checks.forEach(function (c) {
      lines.push('[' + STATUS_LABEL[c.status].toUpperCase() + '] ' + c.title);
      lines.push('  ' + c.summary);
      if (c.fix) lines.push('  Fix: ' + c.fix);
      c.details.forEach(function (d) { lines.push('  - ' + d); });
      if (c.benchmark) lines.push('  Benchmark: ' + c.benchmark);
      lines.push('');
    });
    lines.push('Page weight and load time are measured in your browser and are approximate.');
    lines.push('Benchmarks: Small Business Website Report 2026 (1,020 homepages, PageSpeed Insights mobile, 12 Nov 2026)');
    lines.push(LINKS.report);
    lines.push("Run Google's full phone test: " + LINKS.check);
    return lines.join('\n');
  }

  return {
    LINKS: LINKS,
    BENCH: BENCH,
    STATUS_LABEL: STATUS_LABEL,
    evaluate: evaluate,
    tally: tally,
    toText: toText,
    formatBytes: formatBytes
  };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = PRC;
