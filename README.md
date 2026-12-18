# Life OS

Osobisty system organizacji życia i nauki, rozwijany w repozytorium Life-Planner. Obecna wersja obejmuje widok Dzisiaj, wspólny harmonogram zadań i wydarzeń, podstawowy widok szkolny, nawyki i notatki. Dane zapisują się w IndexedDB. Po pierwszym uruchomieniu wersji produkcyjnej aplikacja działa offline.

[Aplikacja na GitHub Pages](https://nixon-geo.github.io/Life-Planner/)

## Uruchomienie

Wymagany jest Node.js 22.12 lub nowszy.

```sh
npm ci
npm run dev
```

Aby sprawdzić wersję produkcyjną, Service Worker i instalację PWA:

```sh
npm run build
npm run preview
```

Otwórz adres wskazany przez Vite. PWA wymaga HTTPS lub localhost. W Chromium na komputerze lub Androidzie użyj opcji „Zainstaluj aplikację” lub „Dodaj do ekranu głównego”. Pierwsze otwarcie wymaga dostępu do plików aplikacji. Tryb deweloperski służy do szybkich zmian interfejsu.

Interfejs działa po polsku, w strefie Europe/Warsaw i formacie 24-godzinnym. Ustawienia pozwalają usunąć fikcyjne dane zapisane przy pierwszym uruchomieniu. Usuwane są również zmodyfikowane przykłady, a samodzielnie dodane wpisy zostają zachowane.

## Motyw i kategorie

Life OS uruchamia się domyślnie w ciemnym motywie Graphite Multicolor. Jeśli wcześniej zapisano wybór motywu, aplikacja go zachowuje. W **Więcej → Ustawienia i integracje → Kategorie** możesz zmienić kolor i ikonę wbudowanej kategorii lub dodać własną. Pole kodu koloru przyjmuje dowolny kolor HEX, a dla ikony można użyć katalogu albo własnego symbolu, w tym emoji.

## Szybkie dodawanie

Przycisk **+** otwiera formularz ręczny i pole dla krótkich poleceń po polsku, np. „Jutro o 17 trening przez godzinę”, „W środę sprawdzian z matematyki”, „W piątek oddać projekt z angielskiego” lub „Przenieś jutrzejszy trening na 18”. Rozpoznanie wypełnia pola do sprawdzenia i zapisania. Bez daty używany jest domyślny dzień formularza. Wydarzenie z godziną początkową bez czasu trwania ma domyślnie godzinę. Możesz używać dyktowania klawiatury systemowej.

## Dane szkolne eduVULCAN

Otwórz **Więcej → Ustawienia i integracje → eduVULCAN · Lublin**. Wybierz posiadany dozwolony plik kalendarza ICS lub przygotowany szkolny JSON, zaznacz rodzaje danych, sprawdź podgląd i zastosuj import. Plan, sprawdziany i zadania pojawią się w kalendarzu. Oceny i frekwencja są w zakładce **Szkoła**. Dane zostają w tej przeglądarce i są dostępne offline. Aby zaktualizować wpisy, zaimportuj nowszy plik z tymi samymi identyfikatorami. [Przykładowy format JSON i parametry ICS](DATA_CONTRACT.md#import-szkolny--obsługiwany-format-v1)

## Publikacja na GitHub Pages

Istniejące repozytorium `Nixon-Geo/Life-Planner` publikuje zmiany gałęzi `main` automatycznie. Poniższe kroki służą konfiguracji nowego repozytorium.

1. Utwórz puste repozytorium GitHub, np. `life-planner`, na koncie z włączonym GitHub Actions. GitHub Free udostępnia Pages dla publicznego repozytorium. Przed wysłaniem sprawdź, czy commit obejmuje wyłącznie kod, dokumentację i publiczne zasoby.
2. W katalogu projektu podłącz repozytorium i wyślij commit. Zastąp `OWNER` i `REPO` rzeczywistymi nazwami.

   ```sh
   git remote add origin https://github.com/OWNER/REPO.git
   git push -u origin main
   ```

3. Na GitHubie otwórz **Settings → Pages → Build and deployment → Source** i wybierz **GitHub Actions**. Jeżeli repozytorium ma ograniczenia dla workflow, w **Settings → Actions → General** dopuść akcje GitHub użyte w pliku `.github/workflows/pages.yml`.
4. Przejdź do **Actions → Build and deploy to GitHub Pages → Run workflow**, wybierz domyślną gałąź i uruchom workflow. Kolejne zmiany na tej gałęzi publikują się automatycznie.
5. Otwórz adres z zadania `deploy` lub z **Settings → Pages**. Repozytorium projektowe standardowo używa adresu `https://OWNER.github.io/REPO/`. Otwórz aplikację online i po aktywacji Service Workera odśwież ją offline.

Dane zapisane na adresie podglądu, localhost i GitHub Pages należą do osobnych originów. Założenia kolejnych etapów zawierają [ROADMAP.md](ROADMAP.md), [ARCHITECTURE.md](ARCHITECTURE.md) i [DATA_CONTRACT.md](DATA_CONTRACT.md).
