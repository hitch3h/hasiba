/* Hasiba.online - Global State, Topbar, Footer, Currency, Theme, Formatting, Share/Print/Copy */
window.Hasiba = (function () {
  var THEME_KEY = 'hasiba_theme';
  var LANG_KEY = 'hasiba_lang';
  var CURRENCY_KEY = 'hasiba_currency';
  var currentLang = localStorage.getItem(LANG_KEY) || 'en';
  var currentCurrency = localStorage.getItem(CURRENCY_KEY) || 'USD';
  var onStateChangeCallbacks = [];
  var lastCopyText = '';

  function getLang() {
    return currentLang;
  }

  function getCurrency() {
    return currentCurrency;
  }

  function getLocale() {
    return window.HasibaI18n.getLangObj(currentLang).locale || 'en-US';
  }

  function applyTheme(theme) {
    var isDark = theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
    var btn = document.getElementById('hasiba-theme-btn');
    if (btn) {
      btn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
      btn.innerHTML = isDark
        ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>'
        : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
    }
  }

  function applyLang(lang) {
    var info = window.HasibaI18n.getLangObj(lang);
    currentLang = info.code;
    localStorage.setItem(LANG_KEY, currentLang);
    document.documentElement.lang = currentLang;
    document.documentElement.dir = info.dir;
    translatePage();
    notifyStateChange();
  }

  function applyCurrency(curr) {
    if (window.HasibaI18n.CURRENCIES.indexOf(curr) !== -1) {
      currentCurrency = curr;
      localStorage.setItem(CURRENCY_KEY, curr);
      document.querySelectorAll('[data-currency-badge]').forEach(function (el) {
        el.textContent = currentCurrency;
      });
      notifyStateChange();
    }
  }

  function onStateChange(fn) {
    if (typeof fn === 'function') onStateChangeCallbacks.push(fn);
  }

  function notifyStateChange() {
    onStateChangeCallbacks.forEach(function (fn) {
      try { fn({ lang: currentLang, currency: currentCurrency }); } catch (e) {}
    });
  }

  function formatNumber(num, maxDecimals) {
    if (typeof num !== 'number' || !isFinite(num)) return '—';
    var decimals = typeof maxDecimals === 'number' ? maxDecimals : 2;
    var opts = {
      minimumFractionDigits: 0,
      maximumFractionDigits: decimals
    };
    if (currentLang === 'ar') opts.numberingSystem = 'latn';
    try {
      return new Intl.NumberFormat(getLocale(), opts).format(num);
    } catch (e) {
      return Number(num.toFixed(decimals)).toString();
    }
  }

  function formatMoney(num, currencyCode, decimals) {
    if (typeof num !== 'number' || !isFinite(num)) return '—';
    var code = currencyCode || currentCurrency;
    var dec = typeof decimals === 'number' ? decimals : 2;
    var opts = {
      style: 'currency',
      currency: code,
      minimumFractionDigits: dec,
      maximumFractionDigits: dec
    };
    if (currentLang === 'ar') opts.numberingSystem = 'latn';
    try {
      return new Intl.NumberFormat(getLocale(), opts).format(num);
    } catch (e) {
      return formatNumber(num, dec) + ' ' + code;
    }
  }

  function formatPercent(num, decimals) {
    if (typeof num !== 'number' || !isFinite(num)) return '—';
    return formatNumber(num, typeof decimals === 'number' ? decimals : 2) + '%';
  }

  function showToast(msg) {
    var toast = document.getElementById('hasiba-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'hasiba-toast';
      toast.className = 'hasiba-toast';
      document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toast._timer);
    toast._timer = setTimeout(function () {
      toast.classList.remove('show');
    }, 2600);
  }

  function setCopyText(text) {
    lastCopyText = text || '';
  }

  function copyResult() {
    var text = lastCopyText;
    if (!text) {
      var heroVal = document.querySelector('.result-hero-value');
      var heroLbl = document.querySelector('.result-hero-label');
      text = (heroLbl ? heroLbl.textContent + ': ' : '') + (heroVal ? heroVal.textContent : document.title);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        showToast(window.HasibaI18n.t('copied'));
      }).catch(function () {
        fallbackCopy(text);
      });
    } else {
      fallbackCopy(text);
    }
  }

  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta);
    showToast(window.HasibaI18n.t('copied'));
  }

  function sharePage() {
    var url = window.location.href;
    if (navigator.share) {
      navigator.share({ title: document.title, url: url }).catch(function () {});
    } else if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(function () {
        showToast(window.HasibaI18n.t('linkCopied'));
      });
    } else {
      fallbackCopy(url);
      showToast(window.HasibaI18n.t('linkCopied'));
    }
  }

  function printPdf() {
    window.print();
  }

  function showError(msgKeyOrText) {
    var el = document.getElementById('calc-error');
    if (!el) return;
    var msg = window.HasibaI18n.UI[currentLang] && window.HasibaI18n.UI[currentLang][msgKeyOrText]
      ? window.HasibaI18n.UI[currentLang][msgKeyOrText]
      : msgKeyOrText;
    el.textContent = msg;
    el.classList.add('visible');
  }

  function clearError() {
    var el = document.getElementById('calc-error');
    if (el) {
      el.textContent = '';
      el.classList.remove('visible');
    }
  }

  function translatePage() {
    var i18n = window.HasibaI18n;
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var key = el.getAttribute('data-i18n');
      el.textContent = i18n.t(key);
    });
    document.querySelectorAll('[data-lbl]').forEach(function (el) {
      var key = el.getAttribute('data-lbl');
      el.textContent = i18n.lbl(key);
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach(function (el) {
      var key = el.getAttribute('data-i18n-placeholder');
      el.setAttribute('placeholder', i18n.t(key));
    });
    document.querySelectorAll('[data-lbl-placeholder]').forEach(function (el) {
      var key = el.getAttribute('data-lbl-placeholder');
      el.setAttribute('placeholder', i18n.lbl(key));
    });
    document.querySelectorAll('[data-currency-badge]').forEach(function (el) {
      el.textContent = currentCurrency;
    });

    var slug = document.body.getAttribute('data-calc-slug');
    if (slug) {
      var calc = i18n.CALCULATORS.find(function (c) { return c.slug === slug; });
      if (calc) {
        var h1 = document.getElementById('calc-h1');
        var sub = document.getElementById('calc-subtitle');
        var locTitle = calc.title[currentLang] || calc.title.en || calc.title.ar;
        var locDesc = calc.desc[currentLang] || calc.desc.en || calc.desc.ar;
        if (currentLang === 'ar') {
          if (h1) h1.textContent = h1.dataset.arTitle || locTitle;
          if (sub) sub.textContent = sub.dataset.arDesc || locDesc;
        } else {
          if (h1) h1.textContent = locTitle;
          if (sub) sub.textContent = locDesc;
        }
        document.querySelectorAll('[data-calc-breadcrumb]').forEach(function (bc) {
          bc.textContent = locTitle;
        });
        document.title = locTitle + ' | ' + i18n.t('brand');
      }
    } else if (document.getElementById('home-calc-grid')) {
      document.title = i18n.t('brand') + ' | ' + i18n.t('heroTitle');
    }

    // Translate related and home cards
    document.querySelectorAll('[data-related-slug]').forEach(function (card) {
      var rSlug = card.getAttribute('data-related-slug');
      var calcObj = i18n.CALCULATORS.find(function (c) { return c.slug === rSlug; });
      if (calcObj) {
        var kEl = card.querySelector('.calc-card-kicker');
        var tEl = card.querySelector('.calc-card-title');
        var dEl = card.querySelector('.calc-card-desc');
        if (kEl) {
          var kickerText = calcObj.kicker && (calcObj.kicker[currentLang] || calcObj.kicker.en || calcObj.kicker.ar);
          var catKey = 'cat' + calcObj.cat.charAt(0).toUpperCase() + calcObj.cat.slice(1);
          kEl.textContent = kickerText || i18n.t(catKey);
        }
        if (tEl) tEl.textContent = calcObj.title[currentLang] || calcObj.title.en || calcObj.title.ar;
        if (dEl) dEl.textContent = calcObj.desc[currentLang] || calcObj.desc.en || calcObj.desc.ar;
      }
    });
  }

  function renderTopBar() {
    var header = document.getElementById('site-header');
    if (!header) return;
    var i18n = window.HasibaI18n;
    var currOpts = i18n.CURRENCIES.map(function (c) {
      return '<option value="' + c + '"' + (c === currentCurrency ? ' selected' : '') + '>' + c + '</option>';
    }).join('');
    var langOpts = i18n.LANGUAGES.map(function (l) {
      return '<option value="' + l.code + '"' + (l.code === currentLang ? ' selected' : '') + '>' + l.name + '</option>';
    }).join('');

    header.className = 'site-header';
    header.innerHTML =
      '<div class="container header-inner">' +
        '<a href="index.html" class="brand-link" dir="ltr">' +
          '<span class="brand-logo-wrap">' +
            '<img src="assets/aistudio/file_0000000065f881f489311847cb6c2bfd_69be9563.png" alt="Hasiba - حاسبة" class="brand-logo-img" width="34" height="34" />' +
          '</span>' +
          '<span class="brand-text">' +
            '<span class="brand-text-desktop">Hasiba - </span>' +
            '<span>حاسبة</span>' +
          '</span>' +
        '</a>' +
        '<div class="header-search-wrap">' +
          '<input id="hasiba-search-input" type="search" class="header-search-input" autocomplete="off" data-i18n-placeholder="searchPlaceholder" placeholder="' + i18n.t('searchPlaceholder') + '" aria-label="Search calculators">' +
          '<span class="header-search-icon" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg></span>' +
          '<div id="hasiba-search-dropdown" class="search-results-dropdown" role="listbox"></div>' +
        '</div>' +
        '<div class="header-controls">' +
          '<select id="hasiba-currency-select" class="control-select" aria-label="Currency">' + currOpts + '</select>' +
          '<select id="hasiba-lang-select" class="control-select" aria-label="Language">' + langOpts + '</select>' +
          '<button id="hasiba-theme-btn" type="button" class="theme-toggle-btn" aria-label="Toggle dark mode"></button>' +
        '</div>' +
      '</div>';

    var themeBtn = document.getElementById('hasiba-theme-btn');
    themeBtn.addEventListener('click', function () {
      var next = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
      applyTheme(next);
      notifyStateChange();
    });

    document.getElementById('hasiba-currency-select').addEventListener('change', function (e) {
      applyCurrency(e.target.value);
    });

    document.getElementById('hasiba-lang-select').addEventListener('change', function (e) {
      applyLang(e.target.value);
    });

    setupSearch();
  }

  function findMatchingCalculators(query) {
    var q = (query || '').trim().toLowerCase();
    var i18n = window.HasibaI18n;
    if (!q) return i18n.CALCULATORS.slice();

    var catKeywords = {
      finance: 'finance money مال قروض ذهب عملات راتب تقاعد ضريبة',
      health: 'health fitness صحة لياقة جسم سعرات عمر حمل ماء',
      education: 'education grades تعليم معدل بكالوريا جامعة gpa',
      utility: 'utility converters تحويل وحدات نسبة بناء كهرباء وقود'
    };

    return i18n.CALCULATORS.filter(function (c) {
      var allTitles = Object.values(c.title).join(' ').toLowerCase();
      var allDescs = Object.values(c.desc).join(' ').toLowerCase();
      var allKickers = c.kicker ? Object.values(c.kicker).join(' ').toLowerCase() : '';
      var catWords = catKeywords[c.cat] || '';
      var extra = (c.keywords || '') + ' ' + c.cat + ' ' + catWords + ' ' + c.slug;
      var haystack = (allTitles + ' ' + allDescs + ' ' + allKickers + ' ' + extra).toLowerCase();
      return haystack.indexOf(q) !== -1;
    });
  }

  function bindSearchInstance(input, dd) {
    if (!input || !dd) return;

    function renderDropdown() {
      var q = (input.value || '').trim();
      if (!q) {
        dd.classList.remove('open');
        dd.innerHTML = '';
        return;
      }
      var matches = findMatchingCalculators(q);
      if (!matches.length) {
        dd.innerHTML =
          '<div class="search-result-item" style="flex-direction:column;align-items:stretch;gap:8px;">' +
            '<span>' + window.HasibaI18n.t('noResults') + '</span>' +
            '<button type="button" class="btn btn-secondary search-show-all-btn" style="min-height:36px;padding:6px 12px;font-size:0.84rem;">' + window.HasibaI18n.t('showAll') + '</button>' +
          '</div>';
        var resetBtn = dd.querySelector('.search-show-all-btn');
        if (resetBtn) {
          resetBtn.addEventListener('click', function () {
            resetAllSearches();
            dd.classList.remove('open');
          });
        }
      } else {
        dd.innerHTML = matches.slice(0, 10).map(function (c) {
          var title = c.title[currentLang] || c.title.en || c.title.ar;
          var catKey = 'cat' + c.cat.charAt(0).toUpperCase() + c.cat.slice(1);
          var kicker = (c.kicker && (c.kicker[currentLang] || c.kicker.en || c.kicker.ar)) || window.HasibaI18n.t(catKey);
          return '<a class="search-result-item" href="' + c.slug + '">' +
            '<span>' + title + '</span>' +
            '<span class="search-result-cat">' + kicker + '</span>' +
          '</a>';
        }).join('');
      }
      dd.classList.add('open');
    }

    input.addEventListener('input', function () {
      renderDropdown();
      // Sync with other search inputs and homepage grid filter
      if (typeof window.hasibaFilterHomeGrid === 'function') {
        window.hasibaFilterHomeGrid(input.value);
      }
    });

    input.addEventListener('focus', renderDropdown);

    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        var first = dd.querySelector('a.search-result-item');
        if (first) {
          e.preventDefault();
          window.location.href = first.getAttribute('href');
        }
      } else if (e.key === 'Escape') {
        dd.classList.remove('open');
        input.blur();
      }
    });

    document.addEventListener('click', function (e) {
      if (!input.contains(e.target) && !dd.contains(e.target)) {
        dd.classList.remove('open');
      }
    });
  }

  function resetAllSearches() {
    var topIn = document.getElementById('hasiba-search-input');
    var heroIn = document.getElementById('hasiba-hero-search-input');
    if (topIn) topIn.value = '';
    if (heroIn) heroIn.value = '';
    document.querySelectorAll('.search-results-dropdown').forEach(function (d) {
      d.classList.remove('open');
      d.innerHTML = '';
    });
    if (typeof window.hasibaFilterHomeGrid === 'function') {
      window.hasibaFilterHomeGrid('');
    }
  }

  function setupSearch() {
    bindSearchInstance(
      document.getElementById('hasiba-search-input'),
      document.getElementById('hasiba-search-dropdown')
    );
    bindSearchInstance(
      document.getElementById('hasiba-hero-search-input'),
      document.getElementById('hasiba-hero-search-dropdown')
    );
  }

  function renderFooter() {
    var footer = document.getElementById('site-footer');
    if (!footer) return;
    footer.className = 'site-footer';
    footer.innerHTML =
      '<div class="container footer-inner">' +
        '<a href="index.html" class="footer-brand-logo" aria-label="Hasiba - حاسبة">' +
          '<img src="assets/aistudio/file_0000000065f881f489311847cb6c2bfd_69be9563.png" alt="Hasiba - حاسبة" width="60" height="60" loading="lazy" />' +
        '</a>' +
        '<nav class="footer-links">' +
          '<a href="index.html" data-i18n="home">' + window.HasibaI18n.t('home') + '</a>' +
          '<a href="about.html" data-i18n="about">' + window.HasibaI18n.t('about') + '</a>' +
          '<a href="contact.html" data-i18n="contact">' + window.HasibaI18n.t('contact') + '</a>' +
          '<a href="privacy.html" data-i18n="privacy">' + window.HasibaI18n.t('privacy') + '</a>' +
          '<a href="terms.html" data-i18n="terms">' + window.HasibaI18n.t('terms') + '</a>' +
          '<a href="mailto:contact@hasiba.online">contact@hasiba.online</a>' +
        '</nav>' +
        '<div class="footer-copy" data-i18n="copyright">' + window.HasibaI18n.t('copyright') + '</div>' +
      '</div>';
  }

  function bindActionButtons() {
    document.querySelectorAll('[data-action="share"]').forEach(function (b) {
      b.addEventListener('click', sharePage);
    });
    document.querySelectorAll('[data-action="print"]').forEach(function (b) {
      b.addEventListener('click', printPdf);
    });
    document.querySelectorAll('[data-action="copy"]').forEach(function (b) {
      b.addEventListener('click', copyResult);
    });
  }

  function init() {
    var savedTheme = localStorage.getItem(THEME_KEY) || 'light';
    var h1 = document.getElementById('calc-h1');
    var sub = document.getElementById('calc-subtitle');
    if (h1 && !h1.dataset.arTitle) h1.dataset.arTitle = h1.textContent;
    if (sub && !sub.dataset.arDesc) sub.dataset.arDesc = sub.textContent;

    renderTopBar();
    renderFooter();
    applyTheme(savedTheme);
    applyLang(currentLang);
    bindActionButtons();
  }

  document.addEventListener('DOMContentLoaded', init);

  return {
    getLang: getLang,
    getCurrency: getCurrency,
    getLocale: getLocale,
    applyTheme: applyTheme,
    applyLang: applyLang,
    applyCurrency: applyCurrency,
    onStateChange: onStateChange,
    formatNumber: formatNumber,
    formatMoney: formatMoney,
    formatPercent: formatPercent,
    showError: showError,
    clearError: clearError,
    setCopyText: setCopyText,
    copyResult: copyResult,
    sharePage: sharePage,
    printPdf: printPdf,
    showToast: showToast,
    findMatchingCalculators: findMatchingCalculators,
    resetAllSearches: resetAllSearches
  };
})();
