# Stan projektu

## Etap 1 · gotowy lokalnie

- React, TypeScript, Vite, IndexedDB przez Dexie oraz PWA z pamięcią podręczną zasobów.
- **Dzisiaj** pokazuje plan, zadania do zrobienia i zaległe, priorytety, nawyki, nadchodzące terminy i postęp dnia.
- **Kalendarz** ma widoki dnia, tygodnia i miesiąca. Wydarzenia jednodniowe i całodniowe można dodawać, edytować, przenosić i usuwać. Widok agendy wskazuje nakładające się godziny.
- **Zadania** obsługują dodawanie, wyszukiwanie, edycję, usuwanie i przełączanie stanu wykonania.
- **Nawyki** obsługują harmonogram według dni tygodnia, zaznaczanie realizacji i historię tygodniową.
- Responsywny interfejs, polskie etykiety, format 24-godzinny, Europe/Warsaw i zapamiętywany motyw. Fikcyjne wpisy pierwszego uruchomienia można usunąć w ustawieniach.
- Konfiguracja GitHub Actions buduje projekt w PR i wdraża Pages z domyślnej gałęzi po włączeniu Pages w repozytorium.

## Weryfikacja

`npm run build` przechodzi i generuje gotowy katalog `dist`. Sprawdzono w Chromium operacje na wpisach, konflikty, przełączanie kalendarza i motywu, utrzymanie danych po odświeżeniu, pracę offline i nawigację przy szerokości 375 px. Wersję produkcyjną przetestowano również pod ścieżką `/life-planner/`. Chromium w standardowym profilu przeszło kontrolę instalowalności. Instalacja na fizycznym telefonie pozostaje do sprawdzenia.

## Publikacja i kolejny etap

GitHub Pages czeka na repozytorium. Podłączona integracja GitHub odrzuciła próbę utworzenia repozytorium (`Resource not accessible by integration`). Ręczną konfigurację zawiera [README.md](README.md).

Następny etap zaczyna się od eksportu i importu pełnej kopii JSON oraz dopracowania kalendarza. Synchronizacja Google jest zaplanowana w [ARCHITECTURE.md](ARCHITECTURE.md).
