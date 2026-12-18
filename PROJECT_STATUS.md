# Stan projektu · Life OS

## Etap 1 · codzienne korzystanie

- Life OS rozwija istniejącą aplikację pod tym samym adresem i zachowuje bazę użytkownika. IndexedDB v3 obejmuje dotychczasowe wpisy, bloki czasu zadań, typy wydarzeń, notatki oraz konfigurację kategorii.
- Dzisiaj pokazuje datę, postęp dnia, zadania bez godziny, nawyki, terminy i wspólną oś czasu. Bieżące i najbliższe aktywności mają oznaczenia. Minione bloki są widoczne w historii, a wykonanie można zaznaczyć i przywrócić ręcznie.
- Kalendarz udostępnia dzień, tydzień, miesiąc i 30-dniową listę, filtr kategorii, godziny wolne i wykrywanie konfliktów. Zaplanowanie zadania nie tworzy duplikatu. Termin i godziny wykonania mogą być niezależne.
- Szybkie dodawanie obsługuje formularz oraz wybrane polskie polecenia z potwierdzeniem. Dostępne są wydarzenia, lekcje, sprawdziany, kartkówki, spotkania, nauka, zadania, nawyki i notatki. Szkoła wyświetla wspólny harmonogram szkolny. Nawyki domyślnie pokazują dzisiejszą listę, a historię w osobnym widoku.
- Graphite Multicolor używa grafitowych podstaw i kolorów kategorii. Motyw jasny jest dostępny w ustawieniach, a oba motywy wykorzystują zmienione bezpośrednio w ustawieniach barwy i ikony. Własne kategorie obsługują kolor HEX oraz ikony z katalogu lub własne symbole.

## Weryfikacja

`npm run build` generuje statyczną stronę i pliki PWA. Testy Chromium potwierdziły migrację przykładowej bazy etapu Life Planner bez utraty zadań, wydarzeń i wykonania nawyku. Sprawdzono wspólny harmonogram, konflikty, rozpoznanie i potwierdzanie poleceń, ustawienia kategorii offline, odświeżanie bez sieci oraz jasny i ciemny motyw w widoku telefonu i komputera. Ręczne sprawdzenie instalacji na urządzeniu pozostaje do wykonania.

## Wdrożenie i następne etapy

Domyślna gałąź publikuje przez GitHub Actions pod istniejącym adresem [GitHub Pages](https://nixon-geo.github.io/Life-Planner/). Zmodyfikowany kod i dokumentacja pozostają w jednym repozytorium.

Pierwsze zadania etapu 2 to pełna kopia JSON, import i eksport planu oraz cykliczność. Pełny moduł szkoły, rozbudowane cele i statystyki, synchronizacja Google i bezpośrednie integracje mają oddzielne etapy w [ROADMAP.md](ROADMAP.md). Wstępna ocena EduVULCAN dla Lublina jest w [ARCHITECTURE.md](ARCHITECTURE.md).
