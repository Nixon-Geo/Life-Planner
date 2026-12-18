# Life Planner

Osobisty planer dla ucznia liceum. Pierwsza wersja obejmuje widok Dzisiaj, kalendarz, zadania i nawyki. Wpisy są przechowywane lokalnie w IndexedDB, a po pierwszym udanym uruchomieniu wersji produkcyjnej aplikacja działa również offline.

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

## Publikacja na GitHub Pages

1. Utwórz puste repozytorium GitHub, np. `life-planner`, na koncie z włączonym GitHub Actions. GitHub Free udostępnia Pages dla publicznego repozytorium. Przed wysłaniem sprawdź, czy commit obejmuje wyłącznie kod, dokumentację i publiczne zasoby.
2. W katalogu projektu podłącz repozytorium i wyślij commit. Zastąp `OWNER` i `REPO` rzeczywistymi nazwami.

   ```sh
   git remote add origin https://github.com/OWNER/REPO.git
   git push -u origin main
   ```

3. Na GitHubie otwórz **Settings → Pages → Build and deployment → Source** i wybierz **GitHub Actions**. Jeżeli repozytorium ma ograniczenia dla workflow, w **Settings → Actions → General** dopuść akcje GitHub użyte w pliku `.github/workflows/pages.yml`.
4. Przejdź do **Actions → Build and deploy to GitHub Pages → Run workflow**, wybierz domyślną gałąź i uruchom workflow. Kolejne zmiany na tej gałęzi publikują się automatycznie.
5. Otwórz adres z zadania `deploy` lub z **Settings → Pages**. Repozytorium projektowe standardowo używa adresu `https://OWNER.github.io/REPO/`. Otwórz aplikację online i po aktywacji Service Workera odśwież ją offline.

Dane zapisane na adresie podglądu, localhost i GitHub Pages należą do osobnych originów. Założenia kolejnych etapów zawierają [ROADMAP.md](ROADMAP.md) i [ARCHITECTURE.md](ARCHITECTURE.md).
