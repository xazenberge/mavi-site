/* МаВи — интерактив сайта: меню, слайдер, галерея, календарь бронирования, вопросы */
(function () {
  'use strict';

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  /* ---------------- Шапка ---------------- */
  const header = $('#header');
  if (header && !document.body.classList.contains('inner')) {
    const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* ---------------- Мобильное меню ---------------- */
  const burger = $('#burger');
  const mobileMenu = $('#mobileMenu');
  if (burger && mobileMenu) {
    const setMenu = (open) => {
      burger.classList.toggle('open', open);
      mobileMenu.classList.toggle('open', open);
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      document.documentElement.style.overflow = open ? 'hidden' : '';
    };
    burger.addEventListener('click', () => setMenu(!mobileMenu.classList.contains('open')));
    $$('a', mobileMenu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
  }

  /* ---------------- Слайдер на первом экране ---------------- */
  const slides = $$('.hero-slide');
  if (slides.length > 1) {
    let idx = 0;
    setInterval(() => {
      slides[idx].classList.remove('active');
      idx = (idx + 1) % slides.length;
      slides[idx].classList.add('active');
    }, 6000);
  }

  /* ---------------- Появление блоков ---------------- */
  const revealEls = $$('.reveal');
  if ('IntersectionObserver' in window && revealEls.length) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('in'));
  }

  /* ---------------- Переключатель «Глэмпинг / Кемпинг» ---------------- */
  const formatTabs = $$('.format-tab');
  const formatPanels = $$('.format-panel');
  formatTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.format;
      formatTabs.forEach((t) => t.classList.toggle('active', t === tab));
      formatPanels.forEach((p) => p.classList.toggle('active', p.dataset.format === target));
    });
  });

  /* ---------------- Галерея ---------------- */
  const galleryButtons = $$('.gal-filter');
  const galleryItems = $$('.gallery .g-item');
  galleryButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = btn.dataset.cat;
      galleryButtons.forEach((b) => b.classList.toggle('active', b === btn));
      galleryItems.forEach((item) => {
        const show = cat === 'all' || item.dataset.cat === cat;
        item.classList.toggle('hidden', !show);
      });
    });
  });

  const lightbox = $('#lightbox');
  if (lightbox && galleryItems.length) {
    const lbImg = $('img', lightbox);
    const lbCaption = $('.lb-caption', lightbox);
    let current = null;
    const visibleItems = () => galleryItems.filter((i) => !i.classList.contains('hidden'));

    const showItem = (item) => {
      if (!item) return;
      current = item;
      const img = $('img', item);
      lbImg.src = item.dataset.full || img.src;
      lbImg.alt = img.alt || '';
      lbCaption.textContent = img.alt || '';
    };
    const openLightbox = (item) => {
      showItem(item);
      lightbox.classList.add('open');
      document.documentElement.style.overflow = 'hidden';
    };
    const closeLightbox = () => {
      lightbox.classList.remove('open');
      document.documentElement.style.overflow = '';
      current = null;
    };
    const step = (dir) => {
      const list = visibleItems();
      if (!current) return;
      const i = list.indexOf(current);
      const next = list[(i + dir + list.length) % list.length];
      showItem(next);
    };

    galleryItems.forEach((item) => {
      item.addEventListener('click', () => openLightbox(item));
    });
    $('.lb-close', lightbox).addEventListener('click', closeLightbox);
    $('.lb-prev', lightbox).addEventListener('click', () => step(-1));
    $('.lb-next', lightbox).addEventListener('click', () => step(1));
    lightbox.addEventListener('click', (e) => { if (e.target === lightbox) closeLightbox(); });
    document.addEventListener('keydown', (e) => {
      if (!lightbox.classList.contains('open')) return;
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') step(-1);
      if (e.key === 'ArrowRight') step(1);
    });
  }

  /* ---------------- Видео-модалка ---------------- */
  const videoModal = $('#videoModal');
  if (videoModal) {
    const frame = $('iframe', videoModal);
    const openVideo = (id) => {
      frame.src = 'https://rutube.ru/play/embed/' + id + '/';
      videoModal.classList.add('open');
      document.documentElement.style.overflow = 'hidden';
    };
    const closeVideo = () => {
      videoModal.classList.remove('open');
      frame.src = '';
      document.documentElement.style.overflow = '';
    };
    $$('[data-video]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        if (btn.tagName === 'A') e.preventDefault();
        openVideo(btn.dataset.video);
      });
    });
    $('.vm-close', videoModal).addEventListener('click', closeVideo);
    videoModal.addEventListener('click', (e) => { if (e.target === videoModal) closeVideo(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeVideo(); });
  }

  /* ---------------- Календарь бронирования ---------------- */
  const calRoot = $('#bookingCalendar');
  if (calRoot) {
    const MONTHS_RU = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
    const MONTHS_GEN = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
    const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

    const pad = (n) => String(n).padStart(2, '0');
    const keyOf = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    const parseKey = (k) => { const p = k.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); };
    const addDays = (d, n) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; };
    const sameDay = (a, b) => a && b && keyOf(a) === keyOf(b);
    const fmtDay = (d) => d.getDate() + ' ' + MONTHS_GEN[d.getMonth()];
    const fmtFull = (d) => d.getDate() + ' ' + MONTHS_GEN[d.getMonth()] + ' ' + d.getFullYear();
    const fmtMoney = (n) => n.toLocaleString('ru-RU') + ' ₽';

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Занятые ночи (по данным проекта: 29 декабря — 3 января уже забронированы)
    const BUSY = new Set();
    for (let d = new Date(2026, 11, 29); d <= new Date(2027, 0, 3); d = addDays(d, 1)) BUSY.add(keyOf(d));

    // Праздничные цены за сутки купольного дома
    const PRICE_OVERRIDES = new Map();
    const setRange = (from, to, price) => {
      for (let d = parseKey(from); d <= parseKey(to); d = addDays(d, 1)) PRICE_OVERRIDES.set(keyOf(d), price);
    };
    setRange('2026-12-24', '2026-12-28', 15000);
    setRange('2027-01-04', '2027-01-07', 15000);
    setRange('2027-01-08', '2027-01-10', 10000);

    const nightPrice = (d) => {
      const k = keyOf(d);
      if (PRICE_OVERRIDES.has(k)) return PRICE_OVERRIDES.get(k);
      const wd = d.getDay(); // 5 = пятница, 6 = суббота
      return (wd === 5 || wd === 6) ? 7000 : 4000;
    };

    let view = new Date(today.getFullYear(), today.getMonth(), 1);
    let start = null, end = null;

    const els = {
      months: $('#calMonths'),
      prev: $('#calPrev'),
      next: $('#calNext'),
      startEl: $('#bsStart'),
      endEl: $('#bsEnd'),
      totalEl: $('#bsTotal'),
      nightsEl: $('#bsNights'),
      format: $('#bsFormat'),
      guestsMinus: $('#guestsMinus'),
      guestsPlus: $('#guestsPlus'),
      guestsVal: $('#guestsVal'),
      name: $('#bsName'),
      submit: $('#bsSubmit'),
      hint: $('#bsHint'),
      phone: $('#bsPhone'),
    };

    let guests = 2;

    function renderMonth(base, node) {
      const y = base.getFullYear(), m = base.getMonth();
      node.innerHTML = '';
      const title = document.createElement('h4');
      title.textContent = MONTHS_RU[m] + ' ' + y;
      node.appendChild(title);

      const week = document.createElement('div');
      week.className = 'cal-week';
      WEEKDAYS.forEach((w) => { const s = document.createElement('span'); s.textContent = w; week.appendChild(s); });
      node.appendChild(week);

      const days = document.createElement('div');
      days.className = 'cal-days';

      const firstDay = new Date(y, m, 1);
      const lead = (firstDay.getDay() + 6) % 7; // Пн — первый
      for (let i = 0; i < lead; i++) {
        const empty = document.createElement('div');
        empty.className = 'cal-day empty';
        days.appendChild(empty);
      }

      const totalDays = new Date(y, m + 1, 0).getDate();
      for (let day = 1; day <= totalDays; day++) {
        const date = new Date(y, m, day);
        const k = keyOf(date);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cal-day';
        btn.dataset.date = k;

        const num = document.createElement('span');
        num.className = 'd';
        num.textContent = String(day);
        btn.appendChild(num);

        const price = document.createElement('span');
        price.className = 'p';

        if (date < today) {
          btn.classList.add('disabled');
          btn.disabled = true;
        } else if (BUSY.has(k)) {
          btn.classList.add('busy');
          btn.disabled = true;
          price.textContent = 'занято';
        } else {
          price.textContent = fmtMoney(nightPrice(date));
        }

        if (sameDay(date, today)) btn.classList.add('today');
        if (start && sameDay(date, start)) btn.classList.add('start');
        if (end && sameDay(date, end)) btn.classList.add('end');
        if (start && end && date > start && date < end) btn.classList.add('in-range');

        btn.appendChild(price);
        days.appendChild(btn);
      }
      node.appendChild(days);
    }

    function renderCalendar() {
      const month2 = new Date(view.getFullYear(), view.getMonth() + 1, 1);
      let m1 = $('.cal-month.first', els.months);
      let m2 = $('.cal-month.second', els.months);
      if (!m1) {
        m1 = document.createElement('div'); m1.className = 'cal-month first';
        m2 = document.createElement('div'); m2.className = 'cal-month second';
        els.months.appendChild(m1); els.months.appendChild(m2);
      }
      renderMonth(view, m1);
      renderMonth(month2, m2);
    }

    function rangeValid(a, b) {
      for (let d = new Date(a); d < b; d = addDays(d, 1)) {
        if (BUSY.has(keyOf(d))) return false;
      }
      return true;
    }

    function nightsCount() {
      if (!start || !end) return 0;
      return Math.round((end - start) / 86400000);
    }

    function updateSummary(message) {
      els.startEl.textContent = start ? fmtFull(start) : 'выберите дату';
      els.endEl.textContent = end ? fmtFull(end) : 'выберите дату';
      const nights = nightsCount();
      const fmt = els.format ? els.format.value : 'dome-night';
      els.nightsEl.textContent = nights > 0 ? nights + ' ' + (nights === 1 ? 'ночь' : (nights < 5 ? 'ночи' : 'ночей')) : '—';

      if (nights > 0 && fmt === 'dome-night') {
        let sum = 0;
        for (let d = new Date(start); d < end; d = addDays(d, 1)) sum += nightPrice(d);
        els.totalEl.textContent = fmtMoney(sum);
      } else if (nights > 0) {
        els.totalEl.textContent = 'уточним';
      } else {
        els.totalEl.textContent = fmt === 'camping' ? 'от 500 ₽' : '—';
      }

      if (els.hint) els.hint.textContent = message || '';
    }

    calRoot.addEventListener('click', (e) => {
      const cell = e.target.closest('.cal-day');
      if (!cell || cell.disabled || cell.classList.contains('empty')) return;
      const date = parseKey(cell.dataset.date);

      if (!start || (start && end)) {
        start = date; end = null;
      } else if (date <= start) {
        start = date; end = null;
      } else {
        if (!rangeValid(start, date)) {
          updateSummary('В выбранный период есть занятые даты — выберите другие.');
          start = date; end = null;
          renderCalendar();
          updateSummary('В выбранный период есть занятые даты — выберите другие.');
          return;
        }
        end = date;
      }
      renderCalendar();
      updateSummary('');
    });

    els.prev.addEventListener('click', () => {
      const min = new Date(today.getFullYear(), today.getMonth(), 1);
      const prev = new Date(view.getFullYear(), view.getMonth() - 1, 1);
      if (prev >= min) view = prev;
      renderCalendar();
    });
    els.next.addEventListener('click', () => {
      view = new Date(view.getFullYear(), view.getMonth() + 1, 1);
      renderCalendar();
    });

    if (els.guestsMinus && els.guestsPlus) {
      const upd = () => { els.guestsVal.textContent = guests + ' ' + (guests === 1 ? 'гость' : (guests < 5 ? 'гостя' : 'гостей')); };
      els.guestsMinus.addEventListener('click', () => { guests = Math.max(1, guests - 1); upd(); });
      els.guestsPlus.addEventListener('click', () => { guests = Math.min(6, guests + 1); upd(); });
      upd();
    }

    if (els.format) els.format.addEventListener('change', () => updateSummary(''));

    function buildMessage() {
      const fmtSelect = els.format;
      const fmtLabel = fmtSelect && fmtSelect.options[fmtSelect.selectedIndex] ? fmtSelect.options[fmtSelect.selectedIndex].text : '';
      const lines = ['Здравствуйте! Хочу забронировать отдых в МаВи.', ''];
      lines.push('Формат: ' + fmtLabel);
      lines.push('Даты: ' + (start ? fmtFull(start) : 'не выбраны') + (end ? ' — ' + fmtFull(end) : ''));
      if (start && end) lines.push('Ночей: ' + nightsCount());
      lines.push('Гостей: ' + guests);
      if (els.totalEl.textContent !== '—' && els.totalEl.textContent !== 'уточним') lines.push('Предварительная стоимость: ' + els.totalEl.textContent);
      const name = els.name && els.name.value.trim();
      if (name) lines.push('Меня зовут: ' + name);
      return lines.join('\n');
    }

    els.submit.addEventListener('click', () => {
      if (!start || !end) {
        updateSummary('Сначала выберите дату заезда и выезда в календаре.');
        calRoot.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      const text = buildMessage();
      window.open('https://t.me/mavivam55?text=' + encodeURIComponent(text), '_blank', 'noopener');
      updateSummary('Открыли Телеграм — нажмите «Отправить» в чате, чтобы мы получили заявку.');
    });

    if (els.phone) {
      els.phone.addEventListener('click', () => {
        const text = buildMessage();
        if (navigator.clipboard) navigator.clipboard.writeText(text).catch(() => {});
        updateSummary('Текст заявки скопирован — его можно вставить в сообщение. Сейчас откроется звонок.');
      });
    }

    renderCalendar();
    updateSummary('');
  }

  /* ---------------- Карточка «Задать вопрос» ---------------- */
  const qForm = $('#questionForm');
  if (qForm) {
    const qText = $('#qText', qForm);
    const qName = $('#qName', qForm);
    const chips = $$('.qc-chip');
    chips.forEach((chip) => {
      chip.addEventListener('click', () => {
        chips.forEach((c) => c.classList.toggle('active', c === chip));
        if (qText) { qText.value = chip.dataset.question || chip.textContent; qText.focus(); }
      });
    });
    qForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const question = (qText && qText.value.trim()) || '';
      if (!question) {
        if (qText) { qText.focus(); qText.placeholder = 'Напишите вопрос, например: свободны ли даты на выходные?'; }
        return;
      }
      const lines = ['Вопрос с сайта МаВи', ''];
      const name = qName && qName.value.trim();
      if (name) lines.push('Имя: ' + name);
      lines.push(question);
      window.open('https://t.me/mavivam55?text=' + encodeURIComponent(lines.join('\n')), '_blank', 'noopener');
    });
  }

  /* ---------------- Год в подвале ---------------- */
  $$('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });
})();
