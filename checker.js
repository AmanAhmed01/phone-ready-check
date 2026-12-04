/*
 * Phone-Ready Check: page-side checker.
 *
 * This function is injected into the active tab with chrome.scripting.executeScript
 * (it is serialized, so it must stay fully self-contained: no outside references).
 * It only reads the page. It never changes the page and never makes network requests.
 * It returns a plain JSON-serializable object; scoring happens in report.js.
 */
/* exported phoneReadyCheck */
async function phoneReadyCheck() {
  'use strict';

  const result = {
    ok: true,
    version: 1,
    url: location.href,
    host: location.hostname,
    protocol: location.protocol,
    viewportWidth: window.innerWidth,
    viewportHeight: window.innerHeight,
    checkedAt: new Date().toISOString(),
    errors: []
  };

  function safe(name, fn, fallback) {
    try {
      return fn();
    } catch (err) {
      result.errors.push(name + ': ' + (err && err.message ? err.message : String(err)));
      return fallback;
    }
  }

  function isVisible(el) {
    if (!el || !el.getBoundingClientRect) return false;
    if (typeof el.checkVisibility === 'function' &&
        !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) {
      return false;
    }
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return false;
    const cs = getComputedStyle(el);
    return cs.visibility !== 'hidden' && cs.display !== 'none' && parseFloat(cs.opacity || '1') > 0;
  }

  function isFixedOrSticky(el) {
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      const pos = getComputedStyle(n).position;
      if (pos === 'fixed' || pos === 'sticky') return true;
    }
    return false;
  }

  // Top of an element measured from the top of the page (not the current scroll position).
  function pageTop(el) {
    const r = el.getBoundingClientRect();
    return isFixedOrSticky(el) ? r.top : r.top + window.scrollY;
  }

  function linkText(el) {
    const t = (el.textContent || el.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim();
    return t.length > 60 ? t.slice(0, 57) + '...' : t;
  }

  function digitsOnly(s) {
    return (s.match(/\d/g) || []).length;
  }

  // ---------- 1. Tap-to-call ----------
  result.tapToCall = safe('tapToCall', function () {
    const all = Array.from(document.querySelectorAll('a[href]'));
    const tel = [];
    const broken = [];

    all.forEach(function (a) {
      const raw = (a.getAttribute('href') || '').trim();
      if (/^tel:/i.test(raw)) {
        tel.push(a);
        return;
      }
      // A "phone number" put in the href without tel: (e.g. http://8646894455 or href="864-689-4455").
      let rest = raw;
      try { rest = decodeURIComponent(raw); } catch (e) { /* keep raw */ }
      rest = rest.replace(/^(?:https?:)?\/\//i, '').replace(/\/+$/, '').trim();
      if (!rest || /^\d{1,3}(?:\.\d{1,3}){3}(?::\d+)?$/.test(rest)) return; // IP address
      if (/^\+?[\d\s().\-]+$/.test(rest)) {
        const d = digitsOnly(rest);
        if (d >= 7 && d <= 15) broken.push(a);
      }
    });

    const visibleTel = tel.filter(isVisible);
    const firstScreen = visibleTel.filter(function (a) { return pageTop(a) < window.innerHeight; });
    const visibleBroken = broken.filter(isVisible);

    return {
      telTotal: tel.length,
      telVisible: visibleTel.length,
      telInFirstScreen: firstScreen.length,
      examples: visibleTel.slice(0, 3).map(function (a) {
        return { href: a.getAttribute('href'), text: linkText(a) };
      }),
      broken: broken.length,
      brokenVisible: visibleBroken.length,
      brokenExamples: broken.slice(0, 3).map(function (a) {
        return { href: a.getAttribute('href'), text: linkText(a) };
      })
    };
  }, null);

  // ---------- 2. Viewport meta ----------
  result.viewport = safe('viewport', function () {
    const metas = document.querySelectorAll('meta[name="viewport" i]');
    if (!metas.length) return { present: false, content: '' };
    const content = (metas[metas.length - 1].getAttribute('content') || '').trim();
    const c = content.toLowerCase().replace(/\s+/g, '');
    return {
      present: true,
      content: content,
      deviceWidth: /width=device-width/.test(c),
      blocksZoom: /user-scalable=(no|0)/.test(c) || /maximum-scale=(1|1\.0+|0?\.\d+)(?:[,;]|$)/.test(c)
    };
  }, null);

  // ---------- 3. Page weight ----------
  result.weight = safe('weight', function () {
    const nav = performance.getEntriesByType('navigation');
    const res = performance.getEntriesByType('resource');
    const entries = nav.concat(res);
    let total = 0;
    let unmeasured = 0;
    const sized = [];
    entries.forEach(function (e) {
      const size = e.transferSize || e.encodedBodySize || 0;
      if (size > 0) {
        total += size;
        sized.push({ name: e.name, size: size, type: e.initiatorType || e.entryType });
      } else {
        unmeasured += 1;
      }
    });
    sized.sort(function (a, b) { return b.size - a.size; });
    return {
      totalBytes: total,
      requests: entries.length,
      unmeasured: unmeasured,
      largest: sized.slice(0, 3)
    };
  }, null);

  // ---------- 4 + 5. Largest Contentful Paint ----------
  const lcpEntries = await new Promise(function (resolve) {
    const found = [];
    let done = false;
    function finish() {
      if (done) return;
      done = true;
      try { obs && obs.disconnect(); } catch (e) { /* ignore */ }
      resolve(found);
    }
    let obs = null;
    try {
      obs = new PerformanceObserver(function (list) {
        list.getEntries().forEach(function (e) { found.push(e); });
      });
      obs.observe({ type: 'largest-contentful-paint', buffered: true });
    } catch (e) {
      result.errors.push('lcp: ' + e.message);
      finish();
      return;
    }
    setTimeout(finish, 400);
  });

  result.lcp = safe('lcp', function () {
    if (!lcpEntries.length) return { available: false };
    const e = lcpEntries[lcpEntries.length - 1];
    const el = e.element || null;
    const tag = el ? el.tagName.toLowerCase() : '';
    const out = {
      available: true,
      timeMs: Math.round(e.startTime || e.renderTime || e.loadTime || 0),
      size: e.size || 0,
      url: e.url || '',
      tag: tag,
      elementRemoved: !el,
      kind: 'text'
    };
    if (e.url) {
      if (tag === 'img') out.kind = 'img';
      else if (tag === 'image') out.kind = 'svg-image';
      else if (tag === 'video') out.kind = 'video-poster';
      else out.kind = el ? 'background' : 'image';
    }
    if (el && tag === 'img') {
      const loading = (el.getAttribute('loading') || '').toLowerCase();
      const cls = (el.getAttribute('class') || '').toLowerCase();
      out.img = {
        loading: loading,
        fetchpriority: (el.getAttribute('fetchpriority') || '').toLowerCase(),
        jsLazy: /\blazy(load|loaded|loading)?\b/.test(cls) || el.hasAttribute('data-src') || el.hasAttribute('data-lazy-src'),
        width: el.getAttribute('width') || '',
        height: el.getAttribute('height') || '',
        alt: el.getAttribute('alt')
      };
    }
    if (el) {
      const id = el.id ? '#' + el.id : '';
      const cls = (typeof el.className === 'string' && el.className.trim())
        ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.')
        : '';
      out.selector = tag + id + cls;
    }
    return out;
  }, null);

  // ---------- 6. Title + meta description ----------
  result.meta = safe('meta', function () {
    const titleEl = document.querySelector('title');
    const title = (titleEl ? titleEl.textContent : '').replace(/\s+/g, ' ').trim();
    const d = document.querySelector('meta[name="description" i]');
    const desc = d ? (d.getAttribute('content') || '').replace(/\s+/g, ' ').trim() : '';
    return {
      title: title,
      titleLength: title.length,
      descriptionPresent: !!d,
      description: desc,
      descriptionLength: desc.length
    };
  }, null);

  // ---------- 7. LocalBusiness schema ----------
  result.schema = safe('schema', function () {
    const LOCAL = ('LocalBusiness AnimalShelter ArchiveOrganization AutomotiveBusiness AutoBodyShop AutoDealer ' +
      'AutoPartsStore AutoRental AutoRepair AutoWash GasStation MotorcycleDealer MotorcycleRepair ChildCare ' +
      'Dentist DryCleaningOrLaundry EmergencyService FireStation Hospital PoliceStation EmploymentAgency ' +
      'EntertainmentBusiness AdultEntertainment AmusementPark ArtGallery Casino ComedyClub MovieTheater NightClub ' +
      'FinancialService AccountingService AutomatedTeller BankOrCreditUnion InsuranceAgency FoodEstablishment ' +
      'Bakery BarOrPub Brewery CafeOrCoffeeShop Distillery FastFoodRestaurant IceCreamShop Restaurant Winery ' +
      'GovernmentOffice PostOffice HealthAndBeautyBusiness BeautySalon DaySpa HairSalon HealthClub NailSalon ' +
      'TattooParlor HomeAndConstructionBusiness Electrician GeneralContractor HVACBusiness HousePainter Locksmith ' +
      'MovingCompany Plumber RoofingContractor InternetCafe LegalService Attorney Notary Library LodgingBusiness ' +
      'BedAndBreakfast Campground Hostel Hotel Motel Resort SkiResort VacationRental MedicalBusiness ' +
      'MedicalClinic CovidTestingFacility Optician Pharmacy Physician IndividualPhysician PhysiciansOffice ' +
      'Physiotherapy CommunityHealth Dermatology DietNutrition Geriatric Gynecologic Midwifery Nursing Obstetric ' +
      'Oncologic Optometric Otolaryngologic Pediatric PlasticSurgery Podiatric PrimaryCare Psychiatric PublicHealth ' +
      'VeterinaryCare ProfessionalService RadioStation RealEstateAgent RecyclingCenter SelfStorage ShoppingCenter ' +
      'SportsActivityLocation BowlingAlley ExerciseGym GolfCourse PublicSwimmingPool SportsClub StadiumOrArena ' +
      'TennisComplex Store BikeStore BookStore ClothingStore ComputerStore ConvenienceStore DepartmentStore ' +
      'ElectronicsStore Florist FurnitureStore GardenStore GroceryStore HardwareStore HobbyShop HomeGoodsStore ' +
      'JewelryStore LiquorStore MensClothingStore MobilePhoneStore MovieRentalStore MusicStore ' +
      'OfficeEquipmentStore OutletStore PawnShop PetStore ShoeStore SportingGoodsStore TireShop ToyStore ' +
      'WholesaleStore TelevisionStation TouristInformationCenter TravelAgency').toLowerCase().split(/\s+/);
    const localSet = new Set(LOCAL);

    function normType(t) {
      return String(t).trim().replace(/^.*[\/#:]/, '').toLowerCase();
    }

    const allTypes = new Set();
    const localTypes = new Set();
    let blocks = 0;
    let invalid = 0;

    function walk(node, depth) {
      if (!node || depth > 40) return;
      if (Array.isArray(node)) { node.forEach(function (n) { walk(n, depth + 1); }); return; }
      if (typeof node !== 'object') return;
      const t = node['@type'];
      (Array.isArray(t) ? t : (t ? [t] : [])).forEach(function (one) {
        const raw = String(one).trim().replace(/^.*[\/#:]/, '');
        allTypes.add(raw);
        if (localSet.has(normType(one))) localTypes.add(raw);
      });
      Object.keys(node).forEach(function (k) {
        if (k !== '@context') walk(node[k], depth + 1);
      });
    }

    document.querySelectorAll('script[type="application/ld+json" i]').forEach(function (s) {
      blocks += 1;
      const txt = (s.textContent || '').trim();
      if (!txt) { invalid += 1; return; }
      try {
        walk(JSON.parse(txt), 0);
      } catch (e) {
        // Some CMSes wrap JSON-LD in HTML comments or CDATA; try once more without them.
        try {
          walk(JSON.parse(txt.replace(/^\s*(<!--|\/\*<!\[CDATA\[\*\/)/, '').replace(/(-->|\/\*\]\]>\*\/)\s*$/, '')), 0);
        } catch (e2) {
          invalid += 1;
        }
      }
    });

    // Microdata, as a secondary source.
    const microdata = [];
    document.querySelectorAll('[itemtype]').forEach(function (el) {
      (el.getAttribute('itemtype') || '').split(/\s+/).forEach(function (it) {
        if (!/schema\.org/i.test(it)) return;
        const raw = it.replace(/^.*[\/#:]/, '');
        if (localSet.has(raw.toLowerCase())) microdata.push(raw);
      });
    });

    return {
      jsonLdBlocks: blocks,
      invalidBlocks: invalid,
      localTypes: Array.from(localTypes),
      microdataLocalTypes: Array.from(new Set(microdata)),
      otherTypes: Array.from(allTypes).filter(function (t) { return !localTypes.has(t); }).slice(0, 8)
    };
  }, null);

  // ---------- 8. HTTPS ----------
  result.https = { secure: location.protocol === 'https:' };

  return result;
}
