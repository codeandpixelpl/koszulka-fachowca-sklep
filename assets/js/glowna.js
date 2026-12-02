/* Nowa strona główna (glowna.html, generator _zrodlo/glowna.py).
   1. Wersje sekcji: panel .presety ze stronami 1 i 2 (strony 1 i 6 z Figmy, 2.12.2026) (przełączniki .wybor zdjęte 2.12.2026),
      wybór w adresie (?nav=1&hero=2…) i w localStorage. Klawisze 1–9 po najechaniu na sekcję też przełączają.
   2. Karuzela logotypów. Menu, mega menu, menu na telefonie i przód i tył produktu: wspolne.js. */
(() => {
  const KLUCZ = 'kf-glowna-wersje-2';   // nowy klucz 2.12: stare zapisy wskazywały usunięte wersje
  const bloki = [...document.querySelectorAll('.blok[data-blok]')];
  const poBlok = Object.fromEntries(bloki.map(b => [b.dataset.blok, b]));
  const presety = [...document.querySelectorAll('.presety [data-preset]')];

  const czytaj = () => { try { return JSON.parse(localStorage.getItem(KLUCZ)) || {}; } catch (e) { return {}; } };
  const zapisz = stan => {
    try { localStorage.setItem(KLUCZ, JSON.stringify(stan)); } catch (e) {}
    const u = new URL(location.href);
    for (const [k, v] of Object.entries(stan)) u.searchParams.set(k, v);
    history.replaceState(null, '', u);
  };
  const stan = () => Object.fromEntries(bloki.map(b => [b.dataset.blok, Number(b.dataset.w)]));

  // numery wersji, które zostały w bloku (po wyborze 2.12 bywają z lukami, np. logo 2 i 3); nav nie ma .wersja, tylko data-ile
  const numery = b => {
    const w = [...b.querySelectorAll(':scope > .wersja')].map(x => Number(x.dataset.w));
    return w.length ? w : Array.from({ length: Number(b.dataset.ile) || 1 }, (_, i) => i + 1);
  };
  function ustaw(klucz, w) {
    const b = poBlok[klucz];
    if (!b) return;
    const jest = numery(b);
    w = jest.includes(Number(w)) ? Number(w) : jest[0];
    b.dataset.w = w;
    b.querySelectorAll(':scope > .wersja').forEach(el => { el.hidden = Number(el.dataset.w) !== w; });
    b.querySelectorAll(':scope > .wybor button').forEach(x => x.setAttribute('aria-pressed', String(Number(x.dataset.w) === w)));
  }
  function oznaczPreset() {
    const s = stan();
    presety.forEach(p => {
      const u = JSON.parse(p.dataset.preset);
      p.setAttribute('aria-pressed', String(Object.entries(u).every(([k, v]) => s[k] === v)));
    });
  }

  // start: adres ma pierwszeństwo przed localStorage
  const zapis = czytaj(), q = new URLSearchParams(location.search);
  bloki.forEach(b => ustaw(b.dataset.blok, q.get(b.dataset.blok) || zapis[b.dataset.blok] || 1));
  oznaczPreset();

  document.addEventListener('click', e => {
    const x = e.target.closest('.wybor button');
    if (x) {
      ustaw(x.closest('.wybor').dataset.dla, x.dataset.w);
      zapisz(stan()); oznaczPreset();
      return;
    }
    const p = e.target.closest('.presety [data-preset]');
    if (p) {
      for (const [k, v] of Object.entries(JSON.parse(p.dataset.preset))) ustaw(k, v);
      zapisz(stan()); oznaczPreset();
    }
  });

  // klawisze 1–9 zmieniają wersję sekcji pod kursorem
  let podKursorem = null;
  bloki.forEach(b => b.addEventListener('pointerenter', () => { podKursorem = b; }));
  document.addEventListener('keydown', e => {
    if (!podKursorem || e.metaKey || e.ctrlKey || e.altKey || e.target.closest('input, textarea, select')) return;
    if (!/^[1-9]$/.test(e.key)) return;
    if (!numery(podKursorem).includes(Number(e.key))) return;
    ustaw(podKursorem.dataset.blok, e.key); zapisz(stan()); oznaczPreset();
  });

  // ---------------------------------------------------------- slider w hero (2.12.2026)
  // 7 s na slajd, pauza po najechaniu i przy fokusie w ramie, bez autoprzewijania przy prefers-reduced-motion
  const cichy = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('.hero__rama').forEach(rama => {
    const sl = [...rama.querySelectorAll('.hero__slajd')], kr = [...rama.querySelectorAll('.hero__kropka')];
    if (sl.length < 2) return;
    let nr = 0, zeg = 0, pauza = false;
    const pokaz = n => {
      nr = (n + sl.length) % sl.length;
      sl.forEach((s, i) => { s.classList.toggle('jest', i === nr); s.inert = i !== nr; });
      kr.forEach((k, i) => i === nr ? k.setAttribute('aria-current', 'true') : k.removeAttribute('aria-current'));
    };
    const start = () => { clearInterval(zeg); if (!cichy) zeg = setInterval(() => { if (!pauza && !rama.closest('[hidden]')) pokaz(nr + 1); }, 7000); };
    rama.querySelector('.hero__str--l').addEventListener('click', () => { pokaz(nr - 1); start(); });
    rama.querySelector('.hero__str--p').addEventListener('click', () => { pokaz(nr + 1); start(); });
    kr.forEach((k, i) => k.addEventListener('click', () => { pokaz(i); start(); }));
    rama.addEventListener('pointerenter', () => { pauza = true; });
    rama.addEventListener('pointerleave', () => { pauza = false; });
    rama.addEventListener('focusin', () => { pauza = true; });
    rama.addEventListener('focusout', e => { if (!rama.contains(e.relatedTarget)) pauza = false; });
    let x0 = null;   // przesunięcie palcem
    rama.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
    rama.addEventListener('touchend', e => { if (x0 === null) return; const d = e.changedTouches[0].clientX - x0; if (Math.abs(d) > 40) { pokaz(nr + (d < 0 ? 1 : -1)); start(); } x0 = null; });
    start();
  });

  // ---------------------------------------------------------- karuzela logotypów
  const tor = document.getElementById('lg-tor');
  if (tor) {
    const l = document.querySelector('.lg__str--l'), p = document.querySelector('.lg__str--p');
    const krok = () => { const li = tor.querySelector('li'); return li ? li.getBoundingClientRect().width + parseFloat(getComputedStyle(tor).columnGap || 12) : 180; };
    const stanStrzalek = () => {
      l.disabled = tor.scrollLeft <= 2;
      p.disabled = tor.scrollLeft + tor.clientWidth >= tor.scrollWidth - 2;
    };
    l.addEventListener('click', () => tor.scrollBy({ left: -krok() }));
    p.addEventListener('click', () => tor.scrollBy({ left: krok() }));
    tor.addEventListener('scroll', stanStrzalek, { passive: true });
    new ResizeObserver(stanStrzalek).observe(tor);
  }
})();
