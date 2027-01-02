/**
 * Conduit Asia — skip GA4 + GoatCounter for site maintenance (localStorage ca_staff=1).
 * Enable:  ?ca_staff=1  on any page, or staff-analytics.html?mode=on
 * Disable: ?ca_staff=0  or staff-analytics.html?mode=off
 */
(function (global) {
  'use strict';

  var KEY = 'ca_staff';

  function applyQueryToggle() {
    try {
      var params = new URLSearchParams(global.location.search);
      if (params.get('ca_staff') === '1') {
        global.localStorage.setItem(KEY, '1');
      } else if (params.get('ca_staff') === '0') {
        global.localStorage.removeItem(KEY);
      }
    } catch (e) {
      /* ignore */
    }
  }

  function isStaffMode() {
    applyQueryToggle();
    try {
      return global.localStorage.getItem(KEY) === '1';
    } catch (e) {
      return false;
    }
  }

  global.__caSkipAnalytics = isStaffMode();

  /** GA4 web stream for Conduit Asia website (must match Admin → Data streams). */
  var CA_GA4_MEASUREMENT_ID = 'G-PGWB67T5QD';

  global.caLoadGa4 = function (measurementId) {
    if (global.__caSkipAnalytics || !measurementId) return;
    if (global.__caGa4MeasurementId === measurementId) return;
    global.__caGa4MeasurementId = measurementId;
    var s = global.document.createElement('script');
    s.async = true;
    s.src =
      'https://www.googletagmanager.com/gtag/js?id=' +
      encodeURIComponent(measurementId);
    global.document.head.appendChild(s);
    global.dataLayer = global.dataLayer || [];
    function gtag() {
      global.dataLayer.push(arguments);
    }
    global.gtag = gtag;
    gtag('js', new Date());
    gtag('config', measurementId);
  };

  global.caLoadConduitGa4 = function () {
    global.caLoadGa4(CA_GA4_MEASUREMENT_ID);
  };

  global.caLoadGoatCounter = function (endpoint) {
    if (global.__caSkipAnalytics || !endpoint) return;
    if (global.document.querySelector('script[data-goatcounter]')) return;
    var s = global.document.createElement('script');
    s.async = true;
    s.setAttribute('data-goatcounter', endpoint);
    s.src = 'https://gc.zgo.at/count.js';
    (global.document.body || global.document.documentElement).appendChild(s);
  };

  global.caGcEvent = function (name) {
    if (global.__caSkipAnalytics || !name) return;
    try {
      if (global.goatcounter && global.goatcounter.count) {
        global.goatcounter.count({
          path: name,
          title: 'event: ' + name,
          event: true,
        });
      }
    } catch (e) {
      /* ignore */
    }
    try {
      if (typeof global.gtag === 'function') {
        var gaName = String(name).replace(/[^a-zA-Z0-9_]/g, '_');
        global.gtag('event', gaName, { event_category: 'engagement' });
      }
    } catch (e) {
      /* ignore */
    }
  };

  /** Visible reminder while Staff mode is on (no analytics sent). */
  function staffModeBanner() {
    if (!global.__caSkipAnalytics || !global.document || !global.document.body) return;
    if (global.document.getElementById('ca-staff-mode-banner')) return;
    var bar = global.document.createElement('div');
    bar.id = 'ca-staff-mode-banner';
    bar.setAttribute('role', 'status');
    bar.textContent =
      'Staff mode: visits are not sent to GA4 or GoatCounter. Turn off → staff-analytics.html?mode=off';
    bar.style.cssText =
      'position:fixed;bottom:12px;right:12px;z-index:99999;max-width:20rem;padding:8px 12px;font:12px/1.4 system-ui,sans-serif;background:#0f0f0f;color:#f2f1ec;border-radius:6px;opacity:.92;box-shadow:0 2px 8px rgba(0,0,0,.25);';
    global.document.body.appendChild(bar);
  }

  /** Unified event tracking + WeChat copy helper across all EN & CN pages (binds once). */
  global.caBindDefaultTracking = function () {
    if (global.__caTrackingBound || !global.document) return;
    global.__caTrackingBound = true;

    function bind(selector, nameOrFn) {
      global.document.querySelectorAll(selector).forEach(function (el) {
        el.addEventListener('click', function () {
          var ev = typeof nameOrFn === 'function' ? nameOrFn(el) : nameOrFn;
          if (ev) global.caGcEvent(ev);
        });
      });
    }

    bind('[data-track]', function (el) { return el.getAttribute('data-track'); });
    bind('a[href^="mailto:"]:not([data-track])', 'inquiry-email');
    bind('a[href*="tally.so"]:not([data-track])', 'inquiry-tally');
    bind('a[href*="linkedin.com"]:not([data-track])', 'out-linkedin');
    bind('a[href*="lnkd.in"]:not([data-track])', 'out-linkedin');
    bind('a[href*="substack.com"]:not([data-track])', 'out-substack');
    bind('a[href*="medium.com"]:not([data-track])', 'out-medium');
    bind('a[href*="zhihu.com"]:not([data-track])', 'out-zhihu');
    bind('a[href*="xiaohongshu.com"]:not([data-track])', 'out-xhs');
    bind(
      'a[href*="ft.com"]:not([data-track]), a[href*="bloomberg.com"]:not([data-track]), a[href*="wsj.com"]:not([data-track]), a[href*="reuters.com"]:not([data-track]), a[href*="bbc.com"]:not([data-track]), a[href*="nikkei.com"]:not([data-track]), a[href*="cnbc.com"]:not([data-track]), a[href*="jingdaily.com"]:not([data-track]), a[href*="wwd.com"]:not([data-track]), a[href*="fd.nl"]:not([data-track]), a[href*="eeo.com.cn"]:not([data-track]), a[href*="sina.cn"]:not([data-track]), a[href*="mp.weixin.qq.com"]:not([data-track])',
      'out-media'
    );

    global.document.querySelectorAll('[data-copy-wechat]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-copy-wechat') || 'fromtheinside_asia';
        var orig = btn.textContent;
        var done = function () {
          btn.textContent = '已复制 ✓';
          global.caGcEvent('copy-wechat');
          global.setTimeout(function () { btn.textContent = orig; }, 2000);
        };
        if (global.navigator && global.navigator.clipboard && global.navigator.clipboard.writeText) {
          global.navigator.clipboard.writeText(id).then(done).catch(done);
        } else {
          try {
            var ta = global.document.createElement('textarea');
            ta.value = id;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            global.document.body.appendChild(ta);
            ta.select();
            global.document.execCommand('copy');
            global.document.body.removeChild(ta);
          } catch (e) { /* ignore */ }
          done();
        }
      });
    });
  };

  if (global.document.readyState === 'loading') {
    global.document.addEventListener('DOMContentLoaded', function () {
      if (global.__caSkipAnalytics) staffModeBanner();
      global.caBindDefaultTracking();
    });
  } else {
    if (global.__caSkipAnalytics) staffModeBanner();
    global.caBindDefaultTracking();
  }
})(window);
