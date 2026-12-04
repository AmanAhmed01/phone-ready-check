/*
 * Phone-Ready Check: popup controller.
 * Runs checker.js in the active tab (activeTab + scripting), scores it with report.js,
 * and renders the results. No network requests, no storage, no analytics.
 */
/* global chrome, phoneReadyCheck, PRC */
(function () {
  'use strict';

  const $ = function (id) { return document.getElementById(id); };
  let lastText = '';

  const BLOCKED = [
    /^chrome:/i, /^chrome-extension:/i, /^chrome-search:/i, /^chrome-untrusted:/i, /^devtools:/i,
    /^edge:/i, /^about:/i, /^view-source:/i, /^data:/i, /^blob:/i, /^javascript:/i,
    /^https:\/\/chrome\.google\.com\/webstore/i, /^https:\/\/chromewebstore\.google\.com/i,
    /^https:\/\/microsoftedge\.microsoft\.com\/addons/i
  ];

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function setStatus(text, isError) {
    const s = $('status');
    s.textContent = '';
    s.classList.toggle('error', !!isError);
    if (!text) return;
    if (!isError) s.appendChild(el('span', 'spinner'));
    s.appendChild(document.createTextNode(text));
  }

  function showError(message, hint) {
    $('summary').hidden = true;
    $('results').hidden = true;
    $('actions').hidden = true;
    const s = $('status');
    setStatus('', true);
    s.classList.add('error');
    s.appendChild(el('strong', null, message));
    if (hint) {
      s.appendChild(el('br'));
      s.appendChild(el('span', null, hint));
    }
  }

  // Wrap the leading figure in a benchmark sentence (e.g. "67.5%") in <b> without using innerHTML.
  function benchNode(text) {
    const p = el('p', 'bench');
    const m = text.match(/^(.*?)(\d[\d.,]*\s?(?:%|MB|s))(.*)$/);
    p.appendChild(document.createTextNode('Benchmark: '));
    if (m) {
      p.appendChild(document.createTextNode(m[1]));
      p.appendChild(el('b', null, m[2]));
      p.appendChild(document.createTextNode(m[3]));
    } else {
      p.appendChild(document.createTextNode(text));
    }
    return p;
  }

  const ICON = { pass: '✓', warn: '!', fail: '✕', info: '?' };

  function renderCheck(c) {
    const li = el('li', 'check s-' + c.status);
    const head = el('div', 'check-head');
    head.appendChild(el('span', 'ico', ICON[c.status])).setAttribute('aria-hidden', 'true');
    const h = el('h2', null, c.title);
    head.appendChild(h);
    head.appendChild(el('span', 'label', PRC.STATUS_LABEL[c.status]));
    li.appendChild(head);
    li.setAttribute('aria-label', c.title + ': ' + PRC.STATUS_LABEL[c.status]);

    li.appendChild(el('p', 'summary-text', c.summary));
    if (c.fix) {
      const f = el('p', 'fix');
      f.appendChild(el('b', null, 'Fix: '));
      f.appendChild(document.createTextNode(c.fix));
      li.appendChild(f);
    }
    if (c.details && c.details.length) {
      const d = el('details');
      d.appendChild(el('summary', null, 'Details'));
      const ul = el('ul');
      c.details.forEach(function (t) { ul.appendChild(el('li', null, t)); });
      d.appendChild(ul);
      li.appendChild(d);
    }
    if (c.benchmark) li.appendChild(benchNode(c.benchmark));
    return li;
  }

  function render(result) {
    const checks = PRC.evaluate(result);
    const t = PRC.tally(checks);
    $('n-pass').textContent = t.pass;
    $('n-warn').textContent = t.warn;
    $('n-fail').textContent = t.fail;

    const list = $('results');
    list.textContent = '';
    checks.forEach(function (c) { list.appendChild(renderCheck(c)); });

    setStatus('');
    $('summary').hidden = false;
    list.hidden = false;
    $('actions').hidden = false;
    lastText = PRC.toText(result, checks);
  }

  async function copyReport() {
    const out = $('copy-status');
    if (!lastText) return;
    try {
      await navigator.clipboard.writeText(lastText);
      out.textContent = 'Report copied to your clipboard.';
    } catch (e) {
      // Fallback for browsers that block the async clipboard API in popups.
      const ta = el('textarea');
      ta.value = lastText;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      out.textContent = ok ? 'Report copied to your clipboard.' : 'Copy failed. Select the text manually.';
    }
    setTimeout(function () { out.textContent = ''; }, 3000);
  }

  async function inject(tabId) {
    const injected = await chrome.scripting.executeScript({
      target: { tabId: tabId },
      func: phoneReadyCheck
    });
    const result = injected && injected[0] && injected[0].result;
    return result && result.ok ? result : null;
  }

  async function run() {
    $('copy-status').textContent = '';
    setStatus('Running checks on this page...');
    $('summary').hidden = true;
    $('results').hidden = true;
    $('actions').hidden = true;

    let tab;
    try {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      tab = tabs && tabs[0];
    } catch (e) {
      tab = null;
    }
    if (!tab || tab.id == null) {
      showError('No page to check.', 'Open a website in this tab, then click the Phone-Ready Check icon again.');
      return;
    }

    const url = tab.url || tab.pendingUrl || '';
    $('page').textContent = 'This page';
    if (url) {
      try { $('page').textContent = new URL(url).host || url; } catch (e) { $('page').textContent = url; }
    }

    if (url && BLOCKED.some(function (re) { return re.test(url); })) {
      showError('This page can\'t be checked.',
        'Chrome doesn\'t let extensions run on browser pages or the Chrome Web Store. Open a normal website and try again.');
      return;
    }

    try {
      let result = await inject(tab.id);
      if (!result) {
        // The page was still loading or reloaded itself (e.g. a security check). Try once more.
        await new Promise(function (r) { setTimeout(r, 1500); });
        result = await inject(tab.id);
      }
      if (!result) throw new Error('No result returned');
      render(result);
    } catch (e) {
      const msg = String(e && e.message || e);
      if (/^file:/i.test(url) || /file/i.test(msg)) {
        showError('This local file can\'t be checked.',
          'To check files on your computer, turn on "Allow access to file URLs" for Phone-Ready Check in chrome://extensions.');
      } else if (/cannot (be )?(scripted|access)|permission|gallery/i.test(msg)) {
        showError('This page can\'t be checked.',
          'Chrome blocks extensions on this page. Open a normal website and try again.');
      } else {
        showError('The check couldn\'t finish on this page.', 'Reload the page, wait for it to finish loading, then try again. (' + msg + ')');
      }
    }
  }

  function init() {
    $('cta').href = PRC.LINKS.check;
    $('bench-link').href = PRC.LINKS.report;
    $('home-link').href = PRC.LINKS.home;
    $('copy').addEventListener('click', copyReport);
    $('rerun').addEventListener('click', run);
    run();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
