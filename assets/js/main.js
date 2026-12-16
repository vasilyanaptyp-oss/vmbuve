/* V & M Būve — main.js (no dependencies) */
(function () {
  'use strict';

  var DATA_URL = 'darbi.json';
  var UPLOADS_URL = 'uploads.json'; // photos added on pievienot.html, shown first in the gallery
  var IMG_DIR = 'assets/img/darbi/';
  var EMAIL = 'vmbuve@vmbuve.lv';
  var PHONE = '+371 29 480 874';

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /* ---------- mobile menu ---------- */

  var toggle = $('.menu-toggle');
  var nav = $('#nav');

  function setMenu(open) {
    if (!toggle || !nav) return;
    toggle.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('is-open', open);
    document.documentElement.classList.toggle('menu-open', open);
  }

  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = toggle.getAttribute('aria-expanded') !== 'true';
      setMenu(open);
      if (open) {
        var first = nav.querySelector('a');
        if (first) first.focus({ preventScroll: true });
      }
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) setMenu(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) {
        setMenu(false);
        toggle.focus();
      }
    });
    document.addEventListener('click', function (e) {
      if (nav.classList.contains('is-open') && !e.target.closest('.site-header')) setMenu(false);
    });
    var desktop = window.matchMedia('(min-width: 1024px)');
    var onChange = function (e) { if (e.matches) setMenu(false); };
    if (desktop.addEventListener) desktop.addEventListener('change', onChange);
  }

  /* ---------- gallery (data from darbi.json) ---------- */

  var gallery = $('#gallery');
  var filters = $('#filters');
  var items = [];

  // "image" is a file name stem: <stem>-960.webp and <stem>-1600.webp are used.
  // A name with an extension (e.g. "foto.jpg") is used as is.
  // Uploaded photos carry their own path in "src" (one size, max 1600 px).
  function imageSrc(item, size) {
    if (item.src) {
      // a built-in photo kept in the editor as "-1600.webp": the tile uses its 960 px version
      if (size === 960 && /^assets\/img\/darbi\/[a-z0-9-]+-1600\.webp$/.test(item.src)) return item.src.replace('-1600.webp', '-960.webp');
      return item.src;
    }
    var image = item.image;
    if (/\.[a-z0-9]{3,4}$/i.test(image)) return IMG_DIR + image;
    return IMG_DIR + image + '-' + size + '.webp';
  }

  // uploads.json: [{ src, caption, date, category? }], appended by the upload Worker (oldest first).
  function uploadedItems(data) {
    var list = (Array.isArray(data) ? data : []).filter(function (d) {
      return d && typeof d.src === 'string' &&
        /^[a-z0-9][a-z0-9\/._-]*\.(webp|jpe?g|png)$/i.test(d.src) && d.src.indexOf('..') === -1;
    }).map(function (d, i) {
      return {
        src: d.src,
        title: typeof d.caption === 'string' ? d.caption : '',
        category: typeof d.category === 'string' ? d.category : '',
        date: typeof d.date === 'string' ? d.date : '',
        order: i
      };
    });
    // newest first: by date, then the later upload of the same day first
    list.sort(function (a, b) {
      if (a.date !== b.date) return a.date < b.date ? 1 : -1;
      return b.order - a.order;
    });
    return list;
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function svgIcon(id) {
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'icon');
    svg.setAttribute('aria-hidden', 'true');
    var use = document.createElementNS(ns, 'use');
    use.setAttribute('href', '#' + id);
    svg.appendChild(use);
    return svg;
  }

  function renderGallery() {
    var frag = document.createDocumentFragment();
    items.forEach(function (item, index) {
      var li = el('li', 'tile');
      li.dataset.category = item.category || '';

      var btn = el('button', 'tile-btn');
      btn.type = 'button';
      btn.dataset.index = String(index);
      btn.setAttribute('aria-haspopup', 'dialog');

      var img = document.createElement('img');
      img.src = imageSrc(item, 960);
      img.alt = '';
      img.loading = 'lazy';
      img.decoding = 'async';
      img.addEventListener('error', function () {
        li.hidden = true;
        if (window.console) console.warn('Neizdevās ielādēt attēlu: ' + img.src);
      });

      var meta = el('span', 'tile-meta');
      if (item.category) meta.appendChild(el('span', 'tile-cat', item.category));
      if (item.title) meta.appendChild(el('span', 'tile-title', item.title));

      var zoom = el('span', 'tile-zoom');
      zoom.appendChild(svgIcon('i-expand'));

      btn.appendChild(img);
      btn.appendChild(zoom);
      if (item.title || item.category) btn.appendChild(meta);
      li.appendChild(btn);
      frag.appendChild(li);
    });
    gallery.textContent = '';
    gallery.appendChild(frag);
  }

  // ---------- editor (admin) content: the gallery list "works" replaces darbi.json + uploads.json ----------

  var cmsItems = null;
  var itemsReady = false;
  var filtersWired = false;
  var apiBase = (function () {
    var tag = document.querySelector('script[data-cms-api]');
    return tag ? (tag.getAttribute('data-cms-api') || '').replace(/\/+$/, '') : '';
  })();

  function cmsGallery(list) {
    return list.map(function (w) {
      var photo = w && typeof w.photo === 'string' ? w.photo : '';
      var src = '';
      if (/^\/i\/[a-z0-9-]+\/[A-Za-z0-9_-]{16,64}$/.test(photo) && apiBase) src = apiBase + photo;
      else if (/^assets\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_.-]+\.(?:webp|jpe?g|png|avif)$/.test(photo)) src = photo;
      return {
        src: src,
        title: w && typeof w.title === 'string' ? w.title.trim() : '',
        category: w && typeof w.category === 'string' ? w.category.trim() : ''
      };
    }).filter(function (it) { return it.src; });
  }

  function itemsKey(list) {
    return list.map(function (it) { return imageSrc(it, 1600) + '|' + it.title + '|' + (it.category || ''); }).join('\n');
  }

  function applyCmsGallery() {
    if (!gallery || !itemsReady || !cmsItems || !cmsItems.length) return;
    if (itemsKey(items) === itemsKey(cmsItems)) return;   // untouched: the page stays exactly as it is
    items = cmsItems;
    renderGallery();
    renderFilters();
  }

  function renderFilters() {
    var cats = [];
    items.forEach(function (item) {
      if (item.category && cats.indexOf(item.category) === -1) cats.push(item.category);
    });
    if (cats.length < 2) { filters.hidden = true; filters.textContent = ''; return; }

    function chip(label, value, count) {
      var b = el('button', 'chip');
      b.type = 'button';
      b.dataset.filter = value;
      b.setAttribute('aria-pressed', value === '*' ? 'true' : 'false');
      b.appendChild(document.createTextNode(label));
      b.appendChild(el('span', 'chip-count', String(count)));
      return b;
    }

    filters.textContent = '';
    filters.appendChild(chip('Visi', '*', items.length));
    cats.forEach(function (cat) {
      var n = items.filter(function (i) { return i.category === cat; }).length;
      filters.appendChild(chip(cat, cat, n));
    });
    filters.hidden = false;

    if (filtersWired) return;
    filtersWired = true;
    filters.addEventListener('click', function (e) {
      var b = e.target.closest('.chip');
      if (!b) return;
      var value = b.dataset.filter;
      $$('.chip', filters).forEach(function (c) {
        c.setAttribute('aria-pressed', String(c === b));
      });
      $$('.tile', gallery).forEach(function (li) {
        li.hidden = !(value === '*' || li.dataset.category === value);
      });
    });
  }

  function visibleIndexes() {
    return $$('.tile', gallery)
      .filter(function (li) { return !li.hidden; })
      .map(function (li) { return Number($('.tile-btn', li).dataset.index); });
  }

  function wireServicePhotos() {
    $$('[data-images]').forEach(function (btn) {
      var list = btn.dataset.images.split(/\s+/).map(function (stem) {
        for (var i = 0; i < items.length; i++) if (items[i].image === stem) return i;
        return -1;
      }).filter(function (i) { return i > -1; });
      if (!list.length) return;
      btn.hidden = false;
      btn.setAttribute('aria-haspopup', 'dialog');
      btn.addEventListener('click', function () { openLightbox(list, 0, btn); });
    });
  }

  var needsDarbiData = !!gallery || $$('[data-images]').length > 0;

  if (gallery) {
    gallery.addEventListener('click', function (e) {
      var btn = e.target.closest('.tile-btn');
      if (!btn) return;
      var list = visibleIndexes();
      openLightbox(list, list.indexOf(Number(btn.dataset.index)), btn);
    });
  }

  if (needsDarbiData) {
    // A missing or broken uploads.json never breaks the gallery: it just adds nothing.
    var uploadsReq = gallery
      ? fetch(UPLOADS_URL, { cache: 'no-cache' })
        .then(function (res) { return res.ok ? res.json() : []; })
        .catch(function () { return []; })
      : Promise.resolve([]);

    fetch(DATA_URL, { cache: 'no-cache' })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (data) {
        return uploadsReq.then(function (uploads) { return [data, uploads]; });
      })
      .then(function (both) {
        var data = both[0];
        items = uploadedItems(both[1]).concat((Array.isArray(data) ? data : []).filter(function (d) {
          return d && typeof d.title === 'string' && typeof d.image === 'string' && d.image;
        }));
        if (gallery && cmsItems && cmsItems.length) items = cmsItems;
        itemsReady = true;
        if (gallery) { renderGallery(); renderFilters(); }
        wireServicePhotos();
      })
      .catch(function () {
        if (gallery) {
          gallery.textContent = '';
          gallery.appendChild(el('li', 'gallery-note', 'Fotogrāfijas pašlaik neizdevās ielādēt. Lūdzu, atjaunojiet lapu.'));
        }
      });
  }

  /* ---------- saved content from the editor (cms.js sends "cms:applied") ---------- */

  document.addEventListener('cms:applied', function (e) {
    var d = e && e.detail && e.detail.data;
    if (!d || typeof d !== 'object') return;

    if (gallery && Array.isArray(d.works)) {
      cmsItems = cmsGallery(d.works);
      applyCmsGallery();
    }

    var mail = d['contact.email'];
    if (typeof mail === 'string' && /^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/i.test(mail)) EMAIL = mail;

    var phone = d['contact.phone'];
    if (typeof phone === 'string' && phone.replace(/\D/g, '').length >= 5) {
      PHONE = phone;
      var short = phone.replace(/^\s*\+?371[\s-]*/, '');
      $$('[data-phone-short]').forEach(function (n) { if (n.textContent !== short) n.textContent = short; });
      $$('.header-call').forEach(function (a) { a.setAttribute('aria-label', 'Zvanīt: ' + phone); });
    }
  });

  /* ---------- lightbox ---------- */

  var lb = $('#lightbox');
  var lbImg = null;
  var lbTitle = $('#lb-title');
  var lbCat = $('#lb-cat');
  var lbCount = $('#lb-count');
  var lbStage = $('#lb-stage');
  var lbPrev = lb ? $('.lb-prev', lb) : null;
  var lbNext = lb ? $('.lb-next', lb) : null;
  var lbList = [];
  var lbPos = 0;
  var lbReturn = null;

  var lbToken = 0;

  // The next photo is decoded off-screen first, so the lightbox never flashes empty.
  function showSlide(fresh) {
    var item = items[lbList[lbPos]];
    if (!item) return;
    if (!lbImg) {
      lbImg = el('img', 'lb-img');
      lbImg.id = 'lb-img';
      lbImg.alt = '';
      lbStage.appendChild(lbImg);
      fresh = true;
    }
    var token = ++lbToken;
    var src = imageSrc(item, 1600);
    var many = lbList.length > 1;
    lbCount.textContent = many ? (lbPos + 1) + ' / ' + lbList.length : '';
    lbPrev.hidden = !many;
    lbNext.hidden = !many;

    var caption = function () {
      lbTitle.textContent = item.title;
      lbCat.textContent = item.category || '';
    };
    var swap = function () {
      if (token !== lbToken) return;
      lbImg.src = src;
      lbImg.alt = item.title;
      lbImg.style.visibility = '';
      lbImg.classList.remove('is-loading');
      caption();
    };
    if (fresh) {
      lbImg.style.visibility = 'hidden';
      caption();
    }
    lbImg.classList.add('is-loading');

    var pre = new Image();
    pre.src = src;
    if (typeof pre.decode === 'function') pre.decode().then(swap, swap);
    else { pre.onload = swap; pre.onerror = swap; }

    if (many) {
      [lbPos - 1, lbPos + 1].forEach(function (p) {
        var near = items[lbList[(p + lbList.length) % lbList.length]];
        if (near) (new Image()).src = imageSrc(near, 1600);
      });
    }
  }

  function step(delta) {
    if (lbList.length < 2) return;
    lbPos = (lbPos + delta + lbList.length) % lbList.length;
    showSlide(false);
  }

  function openLightbox(list, pos, opener) {
    if (!lb || !list.length) return;
    lbList = list;
    lbPos = Math.max(0, pos);
    lbReturn = opener || document.activeElement;
    showSlide(true);
    if (typeof lb.showModal === 'function') {
      if (!lb.open) lb.showModal();
    } else {
      lb.setAttribute('open', '');
    }
    document.documentElement.classList.add('lb-open');
  }

  function closeLightbox() {
    if (!lb) return;
    if (typeof lb.close === 'function' && lb.open) lb.close();
    else { lb.removeAttribute('open'); onClosed(); }
  }

  function onClosed() {
    document.documentElement.classList.remove('lb-open');
    if (lbReturn && typeof lbReturn.focus === 'function') lbReturn.focus();
  }

  if (lb) {
    lb.addEventListener('close', onClosed);
    $('.lb-close', lb).addEventListener('click', closeLightbox);
    lbPrev.addEventListener('click', function () { step(-1); });
    lbNext.addEventListener('click', function () { step(1); });
    lbStage.addEventListener('click', function (e) {
      if (e.target === lbStage) closeLightbox();
    });
    lb.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    });

    var touchX = null;
    var touchY = null;
    lbStage.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) { touchX = null; return; }
      touchX = e.touches[0].clientX;
      touchY = e.touches[0].clientY;
    }, { passive: true });
    lbStage.addEventListener('touchend', function (e) {
      if (touchX === null) return;
      var dx = e.changedTouches[0].clientX - touchX;
      var dy = e.changedTouches[0].clientY - touchY;
      touchX = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1);
    });
  }

  /* ---------- mobile call bar ---------- */

  var callbar = $('#callbar');
  var footer = $('.site-footer');
  if (callbar && footer && 'IntersectionObserver' in window) {
    var footerVisible = false;
    var updateBar = function () {
      callbar.classList.toggle('is-visible', window.scrollY > 200 && !footerVisible);
    };
    new IntersectionObserver(function (entries) {
      footerVisible = entries[0].isIntersecting;
      updateBar();
    }, { rootMargin: '0px 0px -10% 0px' }).observe(footer);

    window.addEventListener('scroll', updateBar, { passive: true });
    updateBar();
  }

  /* ---------- enquiry form → e-mail ---------- */

  var form = $('#pieteikums');
  if (form) {
    form.noValidate = true;
    var status = $('#form-status');
    var formStart = Date.now();

    var rules = {
      vards: function (v) { return v ? '' : 'Lūdzu, ierakstiet savu vārdu.'; },
      kontakts: function (v) {
        if (!v) return 'Lūdzu, norādiet tālruni vai e-pastu, lai mēs varētu ar jums sazināties.';
        var isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
        var digits = v.replace(/\D/g, '').length;
        return isEmail || (digits >= 8 && !/[@]/.test(v)) ? '' : 'Pārbaudiet tālruņa numuru vai e-pasta adresi.';
      },
      apraksts: function (v) { return v ? '' : 'Lūdzu, īsi aprakstiet, kas jādara.'; }
    };

    function check(name) {
      var field = form.elements[name];
      var message = rules[name](field.value.trim());
      var out = document.getElementById(field.id + '-err');
      field.setAttribute('aria-invalid', message ? 'true' : 'false');
      if (out) out.textContent = message;
      return !message;
    }

    Object.keys(rules).forEach(function (name) {
      var field = form.elements[name];
      field.addEventListener('blur', function () {
        if (field.value.trim() || field.getAttribute('aria-invalid') === 'true') check(name);
      });
      field.addEventListener('input', function () {
        if (field.getAttribute('aria-invalid') === 'true') check(name);
      });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var firstBad = null;
      Object.keys(rules).forEach(function (name) {
        if (!check(name) && !firstBad) firstBad = form.elements[name];
      });
      if (firstBad) { firstBad.focus(); return; }

      var get = function (name) {
        var f = form.elements[name];
        return f ? String(f.value || '').trim() : '';
      };
      var type = get('objekts');
      var lines = [
        'Vārds: ' + get('vards'),
        'Tālrunis / e-pasts: ' + get('kontakts')
      ];
      if (type) lines.push('Objekta veids: ' + type);
      if (get('vieta')) lines.push('Objekta atrašanās vieta: ' + get('vieta'));
      lines.push('', get('apraksts'));

      var subject = 'Pieteikums no mājaslapas' + (type ? ': ' + type : '');
      var mailtoHref = function () {
        return 'mailto:' + EMAIL +
          '?subject=' + encodeURIComponent(subject) +
          '&body=' + encodeURIComponent(lines.join('\r\n'));
      };

      var RELAY = form.getAttribute('data-relay') || '';
      var submitBtn = form.querySelector('.enquiry-submit');

      /* no relay or no fetch: the old behaviour, the visitor's mail program */
      if (!RELAY || !window.fetch || !window.Promise) {
        window.location.href = mailtoHref();
        if (status) {
          status.classList.remove('is-error');
          status.textContent = 'Paldies! Jūsu e-pasta programmā ir sagatavota vēstule, atliek to nosūtīt. ' +
            'Ja programma neatvērās, rakstiet uz ' + EMAIL + ' vai zvaniet ' + PHONE + '.';
          status.hidden = false;
        }
        return;
      }

      var setBusy = function (on) {
        if (!submitBtn) return;
        submitBtn.disabled = on;
        submitBtn.setAttribute('aria-busy', on ? 'true' : 'false');
        var label = submitBtn.firstChild;
        if (on) { submitBtn.setAttribute('data-old', label.nodeValue); label.nodeValue = 'Sūtām… '; }
        else if (submitBtn.getAttribute('data-old')) { label.nodeValue = submitBtn.getAttribute('data-old'); }
      };
      var showFail = function () {
        setBusy(false);
        if (!status) return;
        status.classList.add('is-error');
        status.textContent = '';
        status.appendChild(document.createTextNode('Neizdevās nosūtīt pieteikumu. Mēģiniet vēlreiz, '));
        var a = document.createElement('a');
        a.href = mailtoHref();
        a.textContent = 'atveriet vēstuli e-pasta programmā';
        status.appendChild(a);
        status.appendChild(document.createTextNode(' vai zvaniet ' + PHONE + '.'));
        status.hidden = false;
      };

      if (submitBtn && submitBtn.disabled) return;
      setBusy(true);
      if (status) status.hidden = true;
      var hp = form.elements.hp;
      var payload = {
        site: form.getAttribute('data-site') || '',
        name: get('vards'),
        contact: get('kontakts'),
        svc: '',
        place: get('vieta'),
        msg: (type ? 'Objekta veids: ' + type + '\n\n' : '') + get('apraksts'),
        hp: hp ? hp.value : '',
        t: Date.now() - formStart,
        photos: []
      };
      var ctrl = window.AbortController ? new AbortController() : null;
      var tm = setTimeout(function () { if (ctrl) ctrl.abort(); }, 30000);
      fetch(RELAY, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(payload), signal: ctrl ? ctrl.signal : undefined })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          clearTimeout(tm);
          if (j && j.ok) {
            setBusy(false);
            form.reset();
            formStart = Date.now();
            Object.keys(rules).forEach(function (name) { form.elements[name].setAttribute('aria-invalid', 'false'); });
            if (status) {
              status.classList.remove('is-error');
              status.textContent = 'Paldies! Pieteikums nosūtīts, mēs ar jums sazināsimies tuvākajā laikā.';
              status.hidden = false;
            }
          } else showFail();
        }, function () { clearTimeout(tm); showFail(); });
    });
  }
})();
