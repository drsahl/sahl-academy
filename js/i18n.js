/**
 * SAHL.ie Internationalization Engine
 * Supports: English (en), Arabic (ar), Ukrainian (uk), Russian (ru), Somali (so), French (fr)
 * RTL support for Arabic. No cookies — uses sessionStorage.
 */

(function() {
  'use strict';

  const SahlI18n = {
    currentLang: 'en',
    translations: {},
    rtlLangs: ['ar'],
    availableLangs: [
      { code: 'en', name: 'English', dir: 'ltr' },
      { code: 'ar', name: 'العربية', dir: 'rtl' },
      { code: 'uk', name: 'Українська', dir: 'ltr' },
      { code: 'ru', name: 'Русский', dir: 'ltr' },
      { code: 'so', name: 'Soomaali', dir: 'ltr' },
      { code: 'fr', name: 'Français', dir: 'ltr' }
    ],

    async init() {
      let saved;
      try { saved = sessionStorage.getItem('sahl-lang'); } catch {}
      const requested = new URL(location.href).searchParams.get('lang');
      const supported = code => this.availableLangs.some(lang => lang.code === code);
      const initial = supported(requested) ? requested : supported(saved) ? saved : 'en';
      this.buildSelector();
      await this.setLang(initial, false);
    },

    async setLang(code, updateUrl = true) {
      if (!this.availableLangs.some(lang => lang.code === code)) return;
      const request = (this.requestNumber || 0) + 1;
      this.requestNumber = request;
      const selector = document.querySelector('.lang-selector');
      const status = document.getElementById('language-status');
      try {
        const res = await fetch('js/translations/' + code + '.json?edition=20261207');
        if (!res.ok) throw new Error('Language file unavailable');
        const translation = await res.json();
        if (this.requestNumber !== request) return;
        this.translations = translation;
        this.currentLang = code;
        this.apply();
        this.updateDirection(code);
        if (selector) selector.value = code;
        if (status) status.textContent = '';
        try { sessionStorage.setItem('sahl-lang', code); } catch {}
        if (updateUrl) {
          const url = new URL(location.href);
          url.searchParams.set('lang', code);
          history.replaceState(history.state, '', url);
        }
      } catch (error) {
        if (this.requestNumber !== request) return;
        if (selector) selector.value = this.currentLang;
        if (status) status.textContent = 'The selected language could not be loaded. Please try again.';
      }
    },

    apply() {
      const elements = document.querySelectorAll('[data-i18n]');
      elements.forEach(el => {
        const key = el.getAttribute('data-i18n');
        const text = this.getNestedValue(this.translations, key);
        if (text !== undefined) {
          // Handle arrays (like lists)
          if (Array.isArray(text)) {
            const tag = el.tagName.toLowerCase();
            if (tag === 'ul' || tag === 'ol') {
              el.innerHTML = text.map(item => `<li>${item}</li>`).join('');
            } else {
              el.innerHTML = text.join('<br>');
            }
          } else {
            el.innerHTML = text;
          }
        }
      });

      // Update page title if available
      if (this.translations._meta && this.translations._meta.title) {
        document.title = this.translations._meta.title;
      }
    },

    getNestedValue(obj, path) {
      return path.split('.').reduce((acc, part) => acc && acc[part], obj);
    },

    updateDirection(code) {
      const isRtl = this.rtlLangs.includes(code);
      document.documentElement.setAttribute('lang', code);
      document.documentElement.setAttribute('dir', isRtl ? 'rtl' : 'ltr');
      document.body.style.direction = isRtl ? 'rtl' : 'ltr';
      
      // Adjust CSS for RTL
      if (isRtl) {
        document.body.classList.add('rtl');
      } else {
        document.body.classList.remove('rtl');
      }
    },

    buildSelector() {
      const existing = document.querySelector('.lang-selector');
      if (existing) existing.remove();

      const header = document.querySelector('.header-inner');
      if (!header) return;

      const select = document.createElement('select');
      select.className = 'lang-selector';
      select.setAttribute('aria-label', 'Select language');
      select.onchange = (e) => this.setLang(e.target.value);

      this.availableLangs.forEach(lang => {
        const opt = document.createElement('option');
        opt.value = lang.code;
        opt.textContent = lang.name;
        if (lang.code === this.currentLang) opt.selected = true;
        select.appendChild(opt);
      });

      // Insert after nav
      const nav = header.querySelector('nav');
      if (nav) {
        nav.appendChild(select);
      } else {
        header.appendChild(select);
      }
    }
  };

  window.SahlI18n = SahlI18n;
  document.addEventListener('DOMContentLoaded', () => {
    SahlI18n.init();
    const toggle = document.querySelector('.mobile-menu-btn');
    const menu = document.querySelector('.main-nav');
    if (!toggle || !menu) return;
    const setOpen = open => {
      menu.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', String(open));
    };
    toggle.addEventListener('click', () => setOpen(!menu.classList.contains('open')));
    menu.addEventListener('click', e => { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && menu.classList.contains('open')) {
        setOpen(false);
        toggle.focus();
      }
    });
  });
})();
