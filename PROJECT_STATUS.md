# Stan projektu · Life OS

## Etap 1 · codzienne korzystanie

- Life OS rozwija istniejącą aplikację pod tym samym adresem i zachowuje bazę użytkownika. IndexedDB v3 obejmuje dotychczasowe wpisy, bloki czasu zadań, typy wydarzeń, notatki oraz konfigurację kategorii.
- Dzisiaj pokazuje datę, postęp dnia, zadania bez godziny, nawyki, terminy i wspólną oś czasu. Bieżące i najbliższe aktywności mają oznaczenia. Minione bloki są widoczne w historii, a wykonanie można zaznaczyć i przywrócić ręcznie.
- Kalendarz udostępnia dzień, tydzień, miesiąc i 30-dniową listę, filtr kategorii, godziny wolne i wykrywanie konfliktów. Zaplanowanie zadania nie tworzy duplikatu. Termin i godziny wykonania mogą być niezależne.
- Szybkie dodawanie obsługuje formularz oraz wybrane polskie polecenia z potwierdzeniem. Dostępne są wydarzenia, lekcje, sprawdziany, kartkówki, spotkania, nauka, zadania, nawyki i notatki. Szkoła wyświetla wspólny harmonogram szkolny. Nawyki domyślnie pokazują dzisiejszą listę, a historię w osobnym widoku.
- Graphite Multicolor używa grafitowych podstaw i kolorów kategorii. Motyw jasny jest dostępny w ustawieniach, a oba motywy wykorzystują zmienione bezpośrednio w ustawieniach barwy i ikony. Własne kategorie obsługują kolor HEX oraz ikony z katalogu lub własne symbole.

## Import szkolny · eduVULCAN Lublin

- **Więcej → Ustawienia i integracje → eduVULCAN · Lublin** obsługuje podgląd i ręczne zatwierdzenie pliku ICS lub szkolnego pliku Life OS JSON. Można wybrać rodzaje importowanych danych.
- Lekcje, zastępstwa, odwołania, sprawdziany i kartkówki są widoczne w kalendarzu. Zadania domowe trafiają na listę zadań, a oceny i frekwencja do zakładki Szkoła. Dane są lokalne i dostępne offline.
- Dexie v4 zachowuje historię identyfikatorów źródłowych i rewizji, odrzuca starsze znane migawki, zapobiega duplikatom oraz zachowuje lokalne edycje i wykonanie. Odwołana lekcja pozostaje widoczna i nie blokuje czasu.
- Połączenie na żywo oraz automatyczne odświeżanie co godzinę zależą od zatwierdzonego dostępu dostawcy. Obecne wdrożenie nie uruchamia zaplecza ani nie używa poświadczeń dziennika. [Regulamin, ocena projektu referencyjnego i propozycja zaplecza](ARCHITECTURE.md#eduvulcan-i-lublin)

## Google Calendar i ChatGPT

- Integracja używa GIS i dedykowanego kalendarza LifeOS. Obejmuje dwukierunkowe dodawanie, aktualizowanie i usuwanie pojedynczych wydarzeń jednodniowych. Własne wpisy wysyłane do Google wymagają świadomego oznaczenia. Zadania, nawyki, cele, wpisy szkolne z importu i przykłady nie są wysyłane.
- Dexie v5 dodaje mapowanie identyfikatorów, zapis znacznika przyrostowego i wykrywanie równoczesnej zmiany po obu stronach. Token jest tylko w pamięci, a kalendarz wiąże się z identyfikatorem konta Google.
- Akcje zapisu we własnym serwerze MCP wymagają według dokumentacji OpenAI planu Business lub Enterprise/Edu. W ChatGPT Plus ścieżka Google wymaga dostępnych funkcji zapisu w oficjalnej aplikacji Google Calendar. Konfiguracja klienta OAuth i dostęp faktycznego konta wymagają sprawdzenia po stronie użytkownika. [Instrukcja połączenia](README.md#połączenie-z-google-calendar) · [Dokumentacja MCP OpenAI](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt)

## Weryfikacja

`npm run build` generuje statyczną stronę i pliki PWA. Testy Chromium potwierdziły migrację przykładowej bazy etapu Life Planner bez utraty zadań, wydarzeń i wykonania nawyku. Sprawdzono wspólny harmonogram, konflikty, rozpoznanie i potwierdzanie poleceń, ustawienia kategorii offline, odświeżanie bez sieci oraz jasny i ciemny motyw w widoku telefonu i komputera. Ręczne sprawdzenie instalacji na urządzeniu pozostaje do wykonania. Testy importu używały fikcyjnych rekordów w Chromium. Zweryfikowano migrację v3 → v4, wybór zakresu, powtórzenie importu, aktualizowanie, zachowanie danych użytkownika, odwołania, oceny, frekwencję i pierwszy import ICS już bez sieci. Nie testowano połączenia z kontem eduVULCAN. Testy mobilnego Chromium z symulowanym Google Calendar objęły dodawanie, edycje i usuwanie po obu stronach, konflikt ETag, brak duplikatów, odzyskanie znacznika synchronizacji i blokadę innego konta. Nie wykonano operacji na prywatnym koncie Google.

## Wdrożenie i następne etapy

Domyślna gałąź publikuje przez GitHub Actions pod istniejącym adresem [GitHub Pages](https://nixon-geo.github.io/Life-Planner/). Zmodyfikowany kod i dokumentacja pozostają w jednym repozytorium.

Pierwsze zadania etapu 2 to pełna kopia JSON, import i eksport planu oraz cykliczność. Pełny moduł szkoły, rozbudowane cele i statystyki, synchronizacja pozostałych danych i bezpośrednie integracje mają oddzielne etapy w [ROADMAP.md](ROADMAP.md). Wdrożenie kolejnych metod szkolnych wymaga potwierdzonego formatu eksportu albo oficjalnego dostępu.
