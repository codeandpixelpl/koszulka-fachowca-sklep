/* Wspólne części sklepu (2.12.2026), ładowane przez glowna.html i podstrony:
   mega menu (Produkty, Branże), menu na telefonie, przód i tył produktu na dotyku. Znaczniki: _zrodlo/glowna.py. */
(() => {
  // ---------------------------------------------------------- mega menu
  const menu = document.getElementById('menu');
  const wyzwalacze = [...document.querySelectorAll('.menu__nav button[aria-controls]')];
  const duzy = matchMedia('(min-width: 1100px)');
  let otwarte = null, zegar = 0;

  function otworzMega(btn) {
    clearTimeout(zegar);
    if (otwarte === btn) return;
    zamknijMega();
    otwarte = btn;
    btn.setAttribute('aria-expanded', 'true');
    const panel = document.getElementById(btn.getAttribute('aria-controls'));
    panel.hidden = false;
    // 2.12 Grzegorz „zmniejsz wysokość”: panel ma wysokość treści, resztę strony przyciemnia tło pod panelem (.mm::after)
  }
  function zamknijMega() {
    clearTimeout(zegar);
    if (!otwarte) return;
    otwarte.setAttribute('aria-expanded', 'false');
    document.getElementById(otwarte.getAttribute('aria-controls')).hidden = true;
    otwarte = null;
  }
  wyzwalacze.forEach(btn => {
    btn.addEventListener('click', () => (otwarte === btn ? zamknijMega() : otworzMega(btn)));
    btn.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && duzy.matches) { clearTimeout(zegar); zegar = setTimeout(() => otworzMega(btn), 120); } });
    btn.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') { e.preventDefault(); otworzMega(btn); document.getElementById(btn.getAttribute('aria-controls')).querySelector('a')?.focus(); }
      // audyt 2.12 #13: Tab z otwartego przycisku prowadzi do pierwszego linku panelu (panel stoi w DOM za nawigacją)
      if (e.key === 'Tab' && !e.shiftKey && otwarte === btn) {
        const pierwszy = document.getElementById(btn.getAttribute('aria-controls')).querySelector('a[href]');
        if (pierwszy) { e.preventDefault(); pierwszy.focus(); }
      }
    });
    // z panelu: Shift+Tab na pierwszym linku wraca do przycisku, Tab na ostatnim idzie do następnej pozycji menu
    const panel = document.getElementById(btn.getAttribute('aria-controls'));
    panel?.addEventListener('keydown', e => {
      if (e.key !== 'Tab') return;
      const linki = [...panel.querySelectorAll('a[href]')];
      if (e.shiftKey && document.activeElement === linki[0]) { e.preventDefault(); btn.focus(); }
      else if (!e.shiftKey && document.activeElement === linki[linki.length - 1]) {
        const poz = [...document.querySelectorAll('.menu__nav a[href], .menu__nav button')];
        const dalej = poz[poz.indexOf(btn) + 1] || document.querySelector('.menu__szukaj input');
        if (dalej) { e.preventDefault(); zamknijMega(); dalej.focus(); }
      }
    });
  });
  if (menu) {
    menu.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { clearTimeout(zegar); zegar = setTimeout(zamknijMega, 220); } });
    menu.addEventListener('pointerenter', () => { if (otwarte) clearTimeout(zegar); });
    menu.querySelectorAll('.menu__nav a, .menu__szukaj, .menu__ak').forEach(el => el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') zamknijMega(); }));
    menu.addEventListener('focusout', e => { if (otwarte && !menu.contains(e.relatedTarget)) zamknijMega(); });
  }
  document.addEventListener('pointerdown', e => { if (otwarte && !e.target.closest('#menu')) zamknijMega(); });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !otwarte) return;
    const btn = otwarte; zamknijMega(); btn.focus();
  });
  duzy.addEventListener('change', zamknijMega);

  // ---------------------------------------------------------- menu na telefonie
  const mt = document.getElementById('menu-tel');
  const hamb = document.querySelector('.menu__tel [aria-controls="menu-tel"]');
  function otworzMt() {
    mt.hidden = false; hamb.setAttribute('aria-expanded', 'true');
    document.documentElement.style.overflow = 'hidden';
    mt.querySelector('.mt__zamknij').focus();
  }
  function zamknijMt() {
    if (mt.hidden) return;
    mt.hidden = true; hamb.setAttribute('aria-expanded', 'false');
    document.documentElement.style.overflow = '';
    hamb.focus();
  }
  if (mt && hamb) {
    hamb.addEventListener('click', otworzMt);
    mt.querySelector('.mt__zamknij').addEventListener('click', zamknijMt);
    mt.addEventListener('click', e => { if (e.target.closest('a[href^="#"]')) zamknijMt(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') zamknijMt(); });
    mt.addEventListener('keydown', e => {   // fokus zostaje w oknie
      if (e.key !== 'Tab') return;
      const f = [...mt.querySelectorAll('a[href], button, summary, input')].filter(el => el.offsetParent !== null);
      if (!f.length) return;
      const [pierwszy, ostatni] = [f[0], f[f.length - 1]];
      if (e.shiftKey && document.activeElement === pierwszy) { e.preventDefault(); ostatni.focus(); }
      else if (!e.shiftKey && document.activeElement === ostatni) { e.preventDefault(); pierwszy.focus(); }
    });
    duzy.addEventListener('change', () => { if (duzy.matches) zamknijMt(); });
  }

  // ---------------------------------------------------------- przód i tył produktu (dotyk)
  document.addEventListener('click', e => {
    const b = e.target.closest('.pk__obrot');
    if (!b) return;
    const pk = b.closest('.pk'), tyl = !pk.classList.contains('tyl');
    pk.classList.toggle('tyl', tyl);
    b.setAttribute('aria-pressed', String(tyl));
    b.setAttribute('aria-label', b.getAttribute('aria-label').replace(tyl ? 'Pokaż tył' : 'Pokaż przód', tyl ? 'Pokaż przód' : 'Pokaż tył'));
  });

  // newsletter (2.12.2026): walidacja e-maila i zgody, komunikat o potwierdzeniu zapisu (double opt-in); wysyłkę podpina developer
  document.querySelectorAll('.nl__form').forEach(f => {
    f.addEventListener('submit', ev => {
      ev.preventDefault();
      const mail = f.querySelector('input[type=email]'), zgoda = f.querySelector('input[name=zgoda]'), kom = f.querySelector('.nl__kom');
      const pokaz = (t, kl) => { kom.textContent = t; kom.className = 'nl__kom ' + kl; };
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail.value.trim())) { pokaz('Wpisz poprawny adres e-mail.', 'blad'); mail.setAttribute('aria-invalid', 'true'); mail.focus(); return; }
      mail.removeAttribute('aria-invalid');
      if (!zgoda.checked) { pokaz('Zaznacz zgodę na otrzymywanie newslettera.', 'blad'); zgoda.focus(); return; }
      pokaz('Dziękujemy. Sprawdź skrzynkę i potwierdź zapis linkiem z wiadomości.', 'ok');
      f.reset();
    });
  });

  // ---------------------------------------------------------- wyszukiwarka na telefonie (audyt 2.12 #1)
  const lupa = document.querySelector('.menu__tel [aria-controls="szukaj-tel"]');
  const szt = document.getElementById('szukaj-tel');
  if (lupa && szt) {
    const pokaz = w => { szt.hidden = !w; lupa.setAttribute('aria-expanded', String(w)); if (w) szt.querySelector('input').focus(); };
    lupa.addEventListener('click', () => pokaz(szt.hidden));
    szt.addEventListener('keydown', e => { if (e.key === 'Escape') { pokaz(false); lupa.focus(); } });
    szt.addEventListener('submit', e => { if (!szt.querySelector('input').value.trim()) { e.preventDefault(); szt.querySelector('input').focus(); } });
    duzy.addEventListener('change', () => { if (duzy.matches) pokaz(false); });
  }

})();

// ulubione (2.12.2026): serce na karcie produktu i na stronie produktu przełącza stan; zapis listy podpina developer (wtyczka ulubionych)
document.addEventListener('click', e => {
  const b = e.target.closest('.pk__ulub, .sk-ulub');
  if (!b) return;
  e.preventDefault();
  const tak = b.getAttribute('aria-pressed') !== 'true';
  b.setAttribute('aria-pressed', String(tak));
  b.setAttribute('aria-label', b.getAttribute('aria-label').replace(tak ? 'Dodaj do ulubionych' : 'Usuń z ulubionych', tak ? 'Usuń z ulubionych' : 'Dodaj do ulubionych'));
  const t = b.querySelector('span'); if (t) t.textContent = tak ? 'W ulubionych' : 'Do ulubionych';
});
