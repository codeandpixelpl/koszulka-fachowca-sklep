# Koszulka Fachowca · prototyp sklepu

Klikalny prototyp nowego sklepu koszulkafachowca.pl w HTML i CSS, na nowej marce (logo w wersji 2).
Służy do akceptacji wyglądu i jako wzór dla wdrożenia. Dane produktów, ceny i progi pochodzą
z obecnego sklepu (stan z 30.11.2026).

## Podgląd lokalny

Strony to statyczne pliki, ale część skryptów i obrazów wymaga serwera HTTP:

```bash
python3 -m http.server 8000
```

Potem `http://localhost:8000/`. Pliki:

- `index.html` spis wszystkich widoków,
- `glowna.html` strona główna (dwie wersje do wyboru przełącznikiem „Strona 1 / 2” w prawym dolnym rogu),
- `podglad.html` każdy widok naraz w wersji na telefon i na komputer.

## Mapa widoków

| Plik | Widok |
|---|---|
| `glowna.html` | strona główna |
| `lista.html` | lista produktów (kategorie, branże, promocje i wyniki wyszukiwania przez parametry adresu) |
| `brak-wynikow.html` | wyszukiwanie bez wyników |
| `produkt.html` | karta produktu z konfiguracją nadruku |
| `katalog-logo.html` | katalog gotowych wzorów logo |
| `koszyk.html`, `pusty-koszyk.html` | koszyk |
| `zamowienie.html`, `potwierdzenie.html` | zamówienie i potwierdzenie |
| `logowanie.html` | logowanie i rejestracja |
| `konto-zamowienia.html`, `konto-zamowienie.html`, `konto-wizualizacje.html`, `konto-dane.html` | konto klienta |
| `wizualizacja.html`, `obsluga-wizualizacji.html`, `link-niewazny.html` | akceptacja wizualizacji nadruku |
| `jak-zamawiac.html` | jak zamawiać |
| `regulamin.html`, `polityka-zwrotow.html`, `polityka-prywatnosci.html` | strony tekstowe |
| `e-maile.html` | wiadomości transakcyjne |
| `stany.html` | stany elementów formularzy i komunikatów |

## Struktura

```
assets/css/     tokens.css (kolory, krój, odstępy marki), wspolne.css (nagłówek, stopka, karty),
                osobne arkusze dla strony głównej, sklepu, zamówienia, konta i stron tekstowych
assets/js/      wspolne.js (menu, ulubione i inne elementy wspólne), glowna.js, sklep.js
assets/fonty/   Montserrat (SIL OFL), plik zmienny 100–900 z polskimi znakami
assets/logo/    logo i favicon
assets/...      zdjęcia i grafiki pogrupowane według sekcji (WebP)
```

## Uwagi do wdrożenia

- Koszyk, ulubione, filtry i konfigurator nadruku działają tylko na pokaz, bez zapisu danych.
- Zdjęcia osób, kategorii i teł są wygenerowane na potrzeby prototypu. Zdjęcia produktów
  pochodzą z obecnego sklepu.
- `assets/sklep/film-zastepczy.mp4` zastępuje film produktowy, którego jeszcze nie ma.
- Treści, których klient jeszcze nie dostarczył:
  - potwierdzone integracje płatności i dostawy oraz cennik dostawy,
  - minimum zamówienia (w obecnym sklepie: 200,00 zł w koszyku i 300 zł netto na stronie wizualizacji),
  - zasady znakowania: miejsca nadruku dla produktu, co jest w cenie, dopłaty,
  - próg korzyści w koszyku,
  - lista branż i przypisanie produktów do branż,
  - limity pliku z logo,
  - zasady przygotowania pliku do nadruku i najczęstsze pytania,
  - lista pozostałych wiadomości transakcyjnych,
  - treść banerów promocyjnych.

## Prywatność (RODO)

Strona nie ładuje zasobów z zewnętrznych serwerów (krój jest na własnym serwerze) i nie śledzi
odwiedzających. Po stronie klienta zostają:

- treść klauzuli informacyjnej pod formularzami (zamówienie, rejestracja, newsletter)
  oraz polityka prywatności,
- baner zgód, jeśli przy wdrożeniu dojdzie analityka, piksel reklamowy albo osadzone filmy.
