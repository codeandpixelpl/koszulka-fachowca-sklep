/* Wireframe: zachowania wspólne. Bez bibliotek. */
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // menu rozwijane (kliknięcie, także na komputerze)
  $$('[data-rozwin]').forEach(function (b) {
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      var cel = document.getElementById(b.getAttribute('data-rozwin'));
      var otw = cel.classList.contains('otwarte');
      $$('.rozw.otwarte').forEach(function (x) { x.classList.remove('otwarte'); });
      cel.classList.toggle('otwarte', !otw);
      b.setAttribute('aria-expanded', String(!otw));
    });
  });
  document.addEventListener('click', function () { $$('.rozw.otwarte').forEach(function (x) { x.classList.remove('otwarte'); }); });

  // panele pełnoekranowe i okna: data-otworz="id", data-zamknij. Otwarte działają jak menu telefonu w wspolne.js:
  // role=dialog i aria-modal na czas otwarcia, fokus na przycisk zamknięcia, Tab krąży w oknie, Esc zamyka, fokus wraca na przycisk otwierający.
  // Przed otwarciem okno dostaje zdarzenie „kf:otworz” (cancelable): strona może je wypełnić albo zatrzymać (karta produktu bez rozmiaru).
  var FOKUS = 'a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),video[controls],[tabindex]:not([tabindex="-1"])';
  var okno = null, zrodlo = null;
  var widoczne = function (p) { return $$(FOKUS, p).filter(function (e) { return e.offsetWidth || e.offsetHeight || e.getClientRects().length; }); };
  var zamknij = function () {
    if (!okno) return;
    var p = okno, z = zrodlo; okno = zrodlo = null;
    p.classList.remove('otwarte'); p.removeAttribute('role'); p.removeAttribute('aria-modal');
    if (z && document.contains(z) && (z.offsetWidth || z.offsetHeight)) z.focus();
  };
  var otworz = function (p, od) {
    if (!p.dispatchEvent(new CustomEvent('kf:otworz', { cancelable: true, detail: { od: od } }))) return;
    if (okno && okno !== p) zamknij();
    okno = p; zrodlo = od || document.activeElement;
    p.classList.add('otwarte'); p.setAttribute('role', 'dialog'); p.setAttribute('aria-modal', 'true');
    var h = p.querySelector('h2, h3');
    if (h && !p.hasAttribute('aria-label')) { if (!h.id) h.id = p.id + '-tytul'; p.setAttribute('aria-labelledby', h.id); }
    var cel = p.querySelector('[data-zamknij]');
    if (!cel || !(cel.offsetWidth || cel.offsetHeight)) cel = widoczne(p)[0];
    if (cel) cel.focus();
  };
  window.kfOkno = { otworz: otworz, zamknij: zamknij };
  $$('[data-otworz]').forEach(function (b) {
    b.addEventListener('click', function (e) { e.preventDefault(); otworz(document.getElementById(b.getAttribute('data-otworz')), b); });
  });
  $$('[data-zamknij]').forEach(function (b) {
    b.addEventListener('click', function (e) { e.preventDefault(); if (okno && okno.contains(b)) zamknij(); else { var p = b.closest('.otwarte'); if (p) p.classList.remove('otwarte'); } });
  });
  document.addEventListener('keydown', function (e) {
    if (!okno) return;
    if (e.key === 'Escape') { e.preventDefault(); zamknij(); return; }
    if (e.key !== 'Tab') return;
    var f = widoczne(okno); if (!f.length) return;
    var pierwszy = f[0], ostatni = f[f.length - 1];
    if (!okno.contains(document.activeElement)) { e.preventDefault(); pierwszy.focus(); }
    else if (e.shiftKey && document.activeElement === pierwszy) { e.preventDefault(); ostatni.focus(); }
    else if (!e.shiftKey && document.activeElement === ostatni) { e.preventDefault(); pierwszy.focus(); }
  });
  // klik w przyciemnione tło okna (.modal) zamyka je
  $$('.modal').forEach(function (m) { m.addEventListener('click', function (e) { if (e.target === m && okno === m) zamknij(); }); });

  // zakładki: .zakl button[data-panel] + .panel#id
  $$('.zakl').forEach(function (z) {
    $$('button', z).forEach(function (b) {
      b.addEventListener('click', function () {
        $$('button', z).forEach(function (x) { x.classList.toggle('aktywna', x === b); });
        $$('button', z).forEach(function (x) {
          var p = document.getElementById(x.getAttribute('data-panel'));
          if (p) p.classList.toggle('aktywny', x === b);
        });
      });
    });
  });

  // akordeon
  $$('.akord > button').forEach(function (b) {
    b.addEventListener('click', function () { b.setAttribute('aria-expanded', b.getAttribute('aria-expanded') === 'true' ? 'false' : 'true'); });
  });

  // przełącznik stanów widoku: select[data-stany] pokazuje [data-stan~="wartość"]
  $$('select[data-stany]').forEach(function (s) {
    function ustaw() {
      $$('[data-stan]').forEach(function (el) {
        el.classList.toggle('ukryj', el.getAttribute('data-stan').split(' ').indexOf(s.value) === -1);
      });
    }
    s.addEventListener('change', ustaw); ustaw();
  });

  // wybór pojedynczy w grupie: [data-grupa] > [data-wybor]
  $$('[data-grupa]').forEach(function (g) {
    var kl = g.getAttribute('data-grupa');
    $$('[data-wybor]', g).forEach(function (el) {
      el.addEventListener('click', function () {
        if (el.classList.contains('brak')) return;
        $$('[data-wybor]', g).forEach(function (x) { x.classList.toggle(kl, x === el); });
        var cel = g.getAttribute('data-pokaz');
        if (cel) document.getElementById(cel).textContent = el.getAttribute('data-wybor');
      });
    });
  });
  // wybór wielokrotny: [data-przelacz="klasa"]
  $$('[data-przelacz]').forEach(function (el) {
    el.addEventListener('click', function () { el.classList.toggle(el.getAttribute('data-przelacz')); });
  });

  // karta produktu: liczba sztuk -> próg rabatowy i ceny
  var licz = $('#sztuki');
  if (licz && window.PROGI) {
    // jeden format kwot z odstępem tysięcy (window.kfZl na karcie produktu i w zamówieniu; audyt ZEW-PKT-15)
    var fmt = window.kfZl || function (x) { return x.toFixed(2).replace('.', ',') + ' zł'; };
    var przelicz = function () {
      var n = Math.max(1, parseInt(licz.value, 10) || 1); licz.value = n;
      $$('input[data-sztuki]').forEach(function (e) { e.value = n; });
      var i = 0; window.PROGI.forEach(function (p, k) { if (n >= p.od) i = k; });
      var p = window.PROGI[i];
      $$('.progi div').forEach(function (d, k) { d.classList.toggle('aktywny', k === i); });
      $$('[data-cena=netto]').forEach(function (e) { e.textContent = fmt(p.brutto / 1.23); });
      $$('[data-cena=brutto]').forEach(function (e) { e.textContent = fmt(p.brutto); });
      $$('[data-cena=razem-netto]').forEach(function (e) { e.textContent = fmt(n * p.brutto / 1.23); });
      $$('[data-cena=razem-brutto]').forEach(function (e) { e.textContent = fmt(n * p.brutto); });
      $$('[data-cena=rabat]').forEach(function (e) { e.textContent = fmt(n * (window.PROGI[0].brutto - p.brutto)); });
      // podpis „w tym rabat ilościowy …” pod sumą znika, gdy rabatu nie ma (pierwszy próg)
      $$('[data-rabat-wiersz]').forEach(function (e) { e.hidden = !i; });
      $$('[data-cena=sztuki]').forEach(function (e) { e.textContent = n; });
      // punkty lojalnościowe (zasady robocze, 3.12.2026): ten sam wzór co koszyk i zamówienie, window.kfPkt.naliczone()
      if (window.kfPkt) $$('.sk-suma [data-pkt]').forEach(function (e) { e.textContent = window.kfPkt.naliczone(n * p.brutto); });
      var nast = window.PROGI[i + 1], d = $('#do-progu');
      if (d) d.textContent = nast ? 'Do ceny ' + fmt(nast.brutto) + ' brutto za sztukę brakuje ' + (nast.od - n) + '\u00a0szt.' : 'Masz najniższą cenę: ' + fmt(p.brutto) + ' brutto za sztukę.';
    };
    $$('[data-krok]').forEach(function (b) {
      b.addEventListener('click', function () { licz.value = (parseInt(licz.value, 10) || 1) + parseInt(b.getAttribute('data-krok'), 10); przelicz(); });
    });
    licz.addEventListener('change', przelicz);
    $$('input[data-sztuki]').forEach(function (e) { e.addEventListener('change', function () { licz.value = e.value; przelicz(); }); });
    przelicz();
  }
})();
