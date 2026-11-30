(() => {
  const SLIDE_DURATION_MS = 4500;
  const SLIDE_IMAGES = [
    './screenshots/01-empty.png',
    './screenshots/02-video-download.png',
    './screenshots/03-playlist.png',
    './screenshots/04-subtitles.png',
  ];

  const ICONS = {
    uzbek: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10Z"/></svg>`,
    playlist: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 12H3"/><path d="M16 6H3"/><path d="M12 18H3"/><path d="m16 12 5 3-5 3v-6Z"/></svg>`,
    subtitles: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="14" x="3" y="5" rx="2"/><path d="M7 15h4m4 0h2M7 11h2m4 0h4"/></svg>`,
    quality: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="14" x="2" y="3" rx="2"/><path d="M8 21h8m-4-4v4"/><path d="m10 8 4 2.5-4 2.5V8Z"/></svg>`,
    audio: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>`,
    free: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v4m0 12v4M4.93 4.93l2.83 2.83m8.48 8.48 2.83 2.83M2 12h4m12 0h4M4.93 19.07l2.83-2.83m8.48-8.48 2.83-2.83"/><circle cx="12" cy="12" r="4"/></svg>`,
    shield: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/></svg>`,
  };

  const TRANSLATIONS = {
    uz: {
      pageTitle: 'Yukla Uz — YouTube video, pleylist, audio va subtitr yuklab olish (Bepul Windows dasturi)',
      navGithub: 'GitHub',
      heroBadge: "O'zbekistondagi ilk o'zbekcha YouTube yuklovchi · Bepul va Ochiq kodli",
      heroTitle: 'YouTube video, pleylist va subtitrlarni — oson yuklab oling.',
      heroSubtitle: "O'z yo'nalishida O'zbekistonda yaratilgan birinchi to'liq o'zbekcha Windows dasturi — tezkor, reklamasiz va xavfsiz.",
      downloadBtn: 'Windows uchun yuklab olish',
      portableBtn: 'Portativ (.exe)',
      heroNote: "Windows 10 / 11 x64 o'rnatuvchi (85 MB) · Reklamasiz · Ro'yxatdan o'tishsiz",
      featuresKicker: 'Imkoniyatlar',
      featuresHeading: 'Kerakli barcha imkoniyatlar — ortiqcha narsalarsiz.',
      footerLicense: "MIT ochiq litsenziyasi · O'zbekistonda yaratilgan",
      footerSource: 'Manba kodi',
      footerReleases: 'Relizlar',
      features: [
        {
          icon: 'uzbek',
          tone: 'red',
          title: "To'liq o'zbek tilida (O'zbekistonda ilk bor)",
          desc: "O'z yo'nalishida O'zbekistondagi birinchi dastur — barcha menyu, tugma va xabarlar tushunarli o'zbek tilida.",
        },
        {
          icon: 'playlist',
          tone: 'red',
          title: 'Butun YouTube pleylistlari',
          desc: 'Pleylist havolasini tashlang — barcha videolarni birdaniga yoki faqat keraklilarini tanlab yuklang.',
        },
        {
          icon: 'subtitles',
          tone: 'peach',
          title: 'Video bilan birga subtitrlar',
          desc: 'Istalgan tildagi subtitrlarni (SRT, VTT, ASS, LRC) video bilan birga yuklang yoki fayl ichiga joylashtiring.',
        },
        {
          icon: 'quality',
          tone: 'cream',
          title: 'Yuqori sifatli video',
          desc: 'Videolarni 4K, 2K, 1080p yoki 720p tiniq sifatda MP4 formatida saqlang.',
        },
        {
          icon: 'audio',
          tone: 'peach',
          title: 'Faqat audio yuklab olish',
          desc: 'Musiqa, podkast va darslar uchun audioni MP3, M4A, WAV, OPUS yoki FLAC formatida ajratib oling.',
        },
        {
          icon: 'free',
          tone: 'lime',
          title: 'Mutlaqo bepul',
          desc: "Hech qanday reklama, obuna, tezlik cheklovi yoki yashirin to'lovlar yo'q.",
        },
        {
          icon: 'shield',
          tone: 'lime',
          title: 'Ochiq kodli va xavfsiz',
          desc: "Dasturning barcha kodi GitHub'da ochiq — xavfsizligini istalgan kishi tekshirishi mumkin.",
        },
      ],
      slides: [
        {
          tab: 'Oyna',
          title: 'Tushunarli va toza interfeys',
          desc: 'YouTube video yoki pleylist havolasini joylang va darhol yuklab olishni boshlang.',
        },
        {
          tab: 'Video',
          title: 'Tezkor video yuklash',
          desc: 'Yuklanish foizi, tezligi va qolgan vaqtni kuzating hamda tayyor faylni bir bosishda oching.',
        },
        {
          tab: 'Pleylist',
          title: "Pleylistni to'liq boshqarish",
          desc: "Pleylistdagi videolarni qidiring, keraklilarini belgilang va sifatini tanlab navbatga qo'shing.",
        },
        {
          tab: 'Subtitrlar',
          title: 'Kerakli subtitrni tanlash',
          desc: 'Subtitr tili va formatini tanlang, xohlasangiz uni bevosita video ichiga biriktiring.',
        },
      ],
    },
    en: {
      pageTitle: "Yukla Uz — Uzbekistan's First Free Open-Source YouTube Downloader for Windows",
      navGithub: 'GitHub',
      heroBadge: "Uzbekistan's First in Its Category · Free & Open-Source",
      heroTitle: 'Download YouTube videos, playlists & subtitles — effortlessly.',
      heroSubtitle: "Uzbekistan's first native Uzbek-language YouTube downloader for Windows — fast, ad-free, and built for privacy.",
      downloadBtn: 'Download for Windows',
      portableBtn: 'Portable (.exe)',
      heroNote: 'Windows 10 / 11 x64 installer (85 MB) · No ads · No account required',
      featuresKicker: 'Capabilities',
      featuresHeading: 'Everything you need, nothing in the way.',
      footerLicense: 'MIT Open-Source License · Made in Uzbekistan',
      footerSource: 'Source Code',
      footerReleases: 'Releases',
      features: [
        {
          icon: 'uzbek',
          tone: 'red',
          title: 'Entirely in Uzbek (First in Uzbekistan)',
          desc: "Uzbekistan's first desktop downloader in its category — every button, menu, and status message is written in clear Uzbek.",
        },
        {
          icon: 'playlist',
          tone: 'red',
          title: 'Entire YouTube Playlists',
          desc: 'Paste a playlist link to download every video at once, or cherry-pick only the episodes you need.',
        },
        {
          icon: 'subtitles',
          tone: 'peach',
          title: 'Built-in Subtitles',
          desc: 'Download subtitles in any available language (SRT, VTT, ASS, LRC) alongside your video — or embed them directly.',
        },
        {
          icon: 'quality',
          tone: 'cream',
          title: 'High-Quality Video',
          desc: 'Save crisp videos up to 4K, 2K, 1080p, or 720p in clean MP4 without quality loss.',
        },
        {
          icon: 'audio',
          tone: 'peach',
          title: 'Audio-Only Extraction',
          desc: 'Extract pure audio tracks in MP3, M4A, WAV, OPUS, or FLAC for music, podcasts, and lectures.',
        },
        {
          icon: 'free',
          tone: 'lime',
          title: '100% Free Forever',
          desc: 'No ads, no subscriptions, no speed caps, and no hidden paywalls — ever.',
        },
        {
          icon: 'shield',
          tone: 'lime',
          title: 'Open-Source & Secure',
          desc: 'Fully transparent code hosted openly on GitHub so you can inspect and trust every line.',
        },
      ],
      slides: [
        {
          tab: 'Workspace',
          title: 'Clean, Ready Workspace',
          desc: 'Open Yukla Uz and paste any YouTube video or playlist link to start immediately.',
        },
        {
          tab: 'Video',
          title: 'High-Speed Video Downloads',
          desc: 'Track real-time progress, speed, file size, and jump straight to your saved folder.',
        },
        {
          tab: 'Playlist',
          title: 'Full Playlist Picker',
          desc: 'Preview every video in a playlist, filter by name, choose quality, and queue in one click.',
        },
        {
          tab: 'Subtitles',
          title: 'Flexible Subtitle Controls',
          desc: 'Pick your subtitle format and language, and embed subtitles right inside the video file.',
        },
      ],
    },
    ru: {
      pageTitle: 'Yukla Uz — Первый в Узбекистане бесплатный загрузчик YouTube для Windows',
      navGithub: 'GitHub',
      heroBadge: 'Первый в Узбекистане в своей категории · Бесплатно и Open-Source',
      heroTitle: 'Скачивайте видео, плейлисты и субтитры с YouTube — легко.',
      heroSubtitle: 'Первое в Узбекистане Windows-приложение в своей категории — полностью на узбекском языке, без рекламы и ограничений.',
      downloadBtn: 'Скачать для Windows',
      portableBtn: 'Портативная (.exe)',
      heroNote: 'Установщик Windows 10 / 11 x64 (85 МБ) · Без рекламы · Без регистрации',
      featuresKicker: 'Возможности',
      featuresHeading: 'Всё нужное под рукой — ничего лишнего.',
      footerLicense: 'Открытая лицензия MIT · Создано в Узбекистане',
      footerSource: 'Исходный код',
      footerReleases: 'Релизы',
      features: [
        {
          icon: 'uzbek',
          tone: 'red',
          title: 'Полностью на узбекском языке (Первый в Узбекистане)',
          desc: 'Первая в Узбекистане программа в своей категории — весь интерфейс, кнопки и подсказки полностью на понятном узбекском языке.',
        },
        {
          icon: 'playlist',
          tone: 'red',
          title: 'Целые плейлисты YouTube',
          desc: 'Скачивайте весь плейлист целиком за один раз или выбирайте только нужные видео.',
        },
        {
          icon: 'subtitles',
          tone: 'peach',
          title: 'Субтитры вместе с видео',
          desc: 'Загружайте любые доступные субтитры (SRT, VTT, ASS, LRC) вместе с видео или встраивайте их внутрь файла.',
        },
        {
          icon: 'quality',
          tone: 'cream',
          title: 'Максимальное качество видео',
          desc: 'Сохраняйте видео в чётком 4K, 2K, 1080p или 720p в удобном формате MP4.',
        },
        {
          icon: 'audio',
          tone: 'peach',
          title: 'Извлечение только аудио',
          desc: 'Скачивайте чистый звук в MP3, M4A, WAV, OPUS или FLAC для музыки, лекций и подкастов.',
        },
        {
          icon: 'free',
          tone: 'lime',
          title: 'Полностью бесплатно',
          desc: 'Никакой рекламы, подписок, лимитов скорости и скрытых платных функций.',
        },
        {
          icon: 'shield',
          tone: 'lime',
          title: 'Открытый код и безопасность',
          desc: 'Исходный код полностью открыт на GitHub — вы всегда знаете, что именно запускаете.',
        },
      ],
      slides: [
        {
          tab: 'Интерфейс',
          title: 'Чистое рабочее окно',
          desc: 'Вставьте ссылку на видео или плейлист YouTube — приложение сразу готово к работе.',
        },
        {
          tab: 'Видео',
          title: 'Быстрая загрузка видео',
          desc: 'Следите за прогрессом, скоростью и размером файла, и открывайте папку в один клик.',
        },
        {
          tab: 'Плейлист',
          title: 'Удобный выбор плейлиста',
          desc: 'Выберите весь плейлист или отдельные ролики, укажите качество и добавьте в очередь.',
        },
        {
          tab: 'Субтитры',
          title: 'Точная настройка субтитров',
          desc: 'Выбирайте язык и формат субтитров, а также встроенные субтитры прямо в видео.',
        },
      ],
    },
  };

  let currentLang = 'uz';
  let currentSlide = 0;
  let timerId = null;
  let isPaused = false;

  const capabilitiesList = document.getElementById('capabilities-list');
  const langButtons = Array.from(document.querySelectorAll('.lang-btn'));
  const carouselPanel = document.querySelector('.carousel-panel');
  const carouselFrame = document.getElementById('carousel-frame');
  const carouselViewport = document.getElementById('carousel-viewport');
  const carouselTrack = document.getElementById('carousel-track');
  const carouselTabs = Array.from(document.querySelectorAll('.carousel-tab'));
  const prevBtn = document.getElementById('carousel-prev');
  const nextBtn = document.getElementById('carousel-next');
  const slideStepPill = document.getElementById('slide-step-pill');
  const slideTitle = document.getElementById('slide-title');
  const slideDesc = document.getElementById('slide-desc');
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxClose = document.getElementById('lightbox-close');

  function renderCapabilities(lang) {
    const t = TRANSLATIONS[lang];
    capabilitiesList.innerHTML = t.features
      .map(
        (item) => `
          <li class="capability-item">
            <div class="cap-icon tone-${item.tone}" aria-hidden="true">${ICONS[item.icon]}</div>
            <div class="cap-copy">
              <h3>${item.title}</h3>
              <p>${item.desc}</p>
            </div>
          </li>
        `
      )
      .join('');
  }

  function updateSlideCaption() {
    const t = TRANSLATIONS[currentLang];
    const slide = t.slides[currentSlide];
    slideStepPill.textContent = `0${currentSlide + 1} / 0${SLIDE_IMAGES.length}`;
    slideTitle.textContent = slide.title;
    slideDesc.textContent = slide.desc;

    carouselTabs.forEach((tab, idx) => {
      const label = tab.querySelector('[data-slide-label]');
      if (label) label.textContent = t.slides[idx].tab;
    });
  }

  function applyLanguage(lang, updateUrl = false) {
    if (!TRANSLATIONS[lang]) return;
    currentLang = lang;
    const t = TRANSLATIONS[lang];

    document.documentElement.lang = lang;
    document.title = t.pageTitle;

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (key && typeof t[key] === 'string') {
        el.textContent = t[key];
      }
    });

    langButtons.forEach((btn) => {
      const active = btn.dataset.lang === lang;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    if (updateUrl && window.history && window.history.replaceState) {
      const url = new URL(window.location.href);
      if (lang === 'uz') url.searchParams.delete('lang');
      else url.searchParams.set('lang', lang);
      window.history.replaceState({}, '', url);
    }

    renderCapabilities(lang);
    updateSlideCaption();
  }

  function restartProgressAnimation(activeIdx) {
    carouselTabs.forEach((tab, idx) => {
      const isActive = idx === activeIdx;
      tab.classList.remove('is-active');
      tab.setAttribute('aria-selected', String(isActive));
      if (isActive) {
        void tab.offsetWidth;
        tab.classList.add('is-active');
      }
    });
  }

  function goToSlide(index, resetTimer = true) {
    currentSlide = (index + SLIDE_IMAGES.length) % SLIDE_IMAGES.length;
    carouselTrack.style.transform = `translate3d(-${currentSlide * 100}%, 0, 0)`;
    updateSlideCaption();
    restartProgressAnimation(currentSlide);
    if (resetTimer) startAutoPlay();
  }

  function stopAutoPlay() {
    if (timerId !== null) {
      window.clearInterval(timerId);
      timerId = null;
    }
  }

  function startAutoPlay() {
    stopAutoPlay();
    if (isPaused) return;
    timerId = window.setInterval(() => {
      goToSlide(currentSlide + 1, false);
    }, SLIDE_DURATION_MS);
  }

  function setPaused(paused) {
    isPaused = paused;
    carouselPanel.classList.toggle('is-paused', paused);
    if (paused) stopAutoPlay();
    else startAutoPlay();
  }

  // Language switcher listeners
  langButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      applyLanguage(btn.dataset.lang, true);
    });
  });

  // Carousel controls
  prevBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    goToSlide(currentSlide - 1);
  });

  nextBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    goToSlide(currentSlide + 1);
  });

  carouselTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const idx = Number(tab.dataset.slide);
      if (!Number.isNaN(idx)) goToSlide(idx);
    });
  });

  // Pause auto-rotation while hovering
  carouselPanel.addEventListener('mouseenter', () => setPaused(true));
  carouselPanel.addEventListener('mouseleave', () => {
    if (lightbox.hidden) setPaused(false);
  });

  // Lightbox zoom on screenshot click
  carouselViewport.addEventListener('click', () => {
    lightboxImg.src = SLIDE_IMAGES[currentSlide];
    lightboxImg.alt = TRANSLATIONS[currentLang].slides[currentSlide].title;
    lightbox.hidden = false;
    setPaused(true);
  });

  function closeLightbox() {
    lightbox.hidden = true;
    setPaused(false);
  }

  lightboxClose.addEventListener('click', closeLightbox);
  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  document.addEventListener('keydown', (e) => {
    if (!lightbox.hidden && e.key === 'Escape') {
      closeLightbox();
    } else if (e.key === 'ArrowRight' && document.activeElement?.closest('.carousel-panel')) {
      goToSlide(currentSlide + 1);
    } else if (e.key === 'ArrowLeft' && document.activeElement?.closest('.carousel-panel')) {
      goToSlide(currentSlide - 1);
    }
  });

  // Touch swipe on mobile
  let touchStartX = null;
  carouselFrame.addEventListener(
    'touchstart',
    (e) => {
      touchStartX = e.changedTouches[0]?.clientX ?? null;
    },
    { passive: true }
  );
  carouselFrame.addEventListener(
    'touchend',
    (e) => {
      if (touchStartX === null) return;
      const dx = (e.changedTouches[0]?.clientX ?? touchStartX) - touchStartX;
      touchStartX = null;
      if (Math.abs(dx) > 40) {
        goToSlide(dx < 0 ? currentSlide + 1 : currentSlide - 1);
      }
    },
    { passive: true }
  );

  // Respect optional ?lang=en or ?lang=ru query param; default is Uzbek (uz)
  const urlLang = new URLSearchParams(window.location.search).get('lang');
  const initialLang = urlLang && TRANSLATIONS[urlLang] ? urlLang : 'uz';
  applyLanguage(initialLang, false);
  goToSlide(0);
})();
