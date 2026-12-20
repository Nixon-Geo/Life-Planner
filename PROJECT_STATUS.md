# Life OS · stan po przeglądzie codziennej obsługi

**Punkt wyjścia dla kolejnej sesji** — [GitHub Pages](https://nixon-geo.github.io/Life-Planner/), gałąź `main`, poprzednia wersja `bf4c689`. React, TypeScript, Vite, PWA, Dexie v5. Brak migracji, nowych zależności aplikacji, serwera i zmian dostawców. Lokalny profil przeglądarki jest podstawowym magazynem. Nie usuwaj danych witryny przy aktualizacji. W PWA wybierz „Odśwież”, gdy pojawi się informacja o nowej wersji.

## Wynik przeglądu i wprowadzone zmiany

| Problem i rozwiązanie | Wpływ | Trudność | Utrzymanie |
| --- | --- | --- | --- |
| Starszy formularz mógł zapisać albo usunąć nowszy rekord. Kontrola wersji w transakcji dla zadań, wydarzeń, nawyków i notatek. Kontrola wersji podczas rozstrzygania konfliktu Google. | wysoki | średnia | niskie |
| „+” rozpoczynał jako zadanie, więc zmiana typu na wydarzenie omijała synchronizację. Teraz decyduje zapisany wpis i zgoda. Prywatne zmiany nie wyzwalają zapytań. | wysoki | mała | niskie |
| Niepełne pobranie przy odbudowie kalendarza groziło interpretacją braków jako usunięć. Walidacja stron i znacznika przed uzgodnieniem, wskazanie konfliktów i wygaśnięcia sesji, wznowienie po odzyskaniu sieci. | wysoki | średnia | niskie |
| Brak eksportu danych lokalnych. Dodano prywatne archiwum JSON w ustawieniach, bez uprawnień i mapowań Google. Plik jest jawny, przywracanie pozostaje do wdrożenia. | wysoki | mała | niskie |
| Niewykonane zadanie z minionym blokiem i bez terminu znikało z Dzisiaj. Teraz wraca z możliwością przełożenia. Dodanie zadania z tej karty sugeruje dzisiejszą datę. | wysoki | mała | niskie |
| Przycisk „+” zasłaniał listę na telefonie. Jest w dolnym pasku. Widoczne akcje formularza, wybór daty w kalendarzu i skrót do ustawień Google. | wysoki | mała | niskie |
| Łączenie telefonu wymagało przepisywania dwóch ID. Kopiowanie konfiguracji i wklejenie jej w pole klienta OAuth ustawia istniejący kalendarz. Logowanie nadal wymagane. | wysoki | mała | niskie |
| Zmiana nawyku przeładowywała cały plan i historię. Niezależne zapytania, dzienny i tygodniowy zakres wykonań, notatki na żądanie, zapamiętane grupy kalendarza. Synchronizacja pomija osobne odczyty niezmienionych wydarzeń. | średni | średnia | niskie |

## Działające moduły i granice

- Dzisiaj pokazuje plan, postęp, nawyki, zadania, terminy i historię. Zakończenie bloku nie oznacza wykonania. Kalendarz ma dzień, tydzień, miesiąc, listę 30 dni, kategorie, konflikty i wolne godziny. Zadanie i jego blok to jeden rekord. Rozwój obejmuje nawyki i historię. Więcej zawiera zadania, notatki i ustawienia. Graphite Multicolor zachowuje oba motywy i własne kategorie.
- `src/features/capture.ts` rozpoznaje wybrane polskie polecenia. Nowe wydarzenia z Google, np. „Szkoła”, sprawdzian i kartkówka, korzystają z tych samych reguł. Wcześniejsze kategorie pozostają bez zmian.
- Google Calendar działa w otwartej aplikacji dla jednego dedykowanego kalendarza, pojedynczych wydarzeń jednodniowych i całodniowych. Brak synchronizacji zadań, historii wykonania, nawyków i szkolnego importu. Sesja OAuth jest w pamięci, zamknięcie lub wygaśnięcie wymaga ponownego połączenia. Poprzednia sesja potwierdziła połączenie z rzeczywistym kontem i zapis z ChatGPT do Google. W tej iteracji testy używały symulowanego API. Bezpośredniego MCP nie wdrożono. Dostęp do zapisu zależy od aplikacji, planu i uprawnień. [Konfiguracja](README.md#połączenie-z-google-calendar) · [MCP](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt)
- Szkoła obsługuje podgląd i zatwierdzenie lokalnego ICS oraz Life OS School JSON, zastępstwa, odwołania, sprawdziany, zadania, oceny i frekwencję. Brak połączenia na żywo z eduVULCAN. Wcześniejsza analiza regulaminu i nieoficjalnego API jest w [ARCHITECTURE.md](ARCHITECTURE.md#eduvulcan-i-lublin). Nie uruchamiać automatycznego logowania.
- Utrzymanie pozostaje w obecnym modelu bez dodatkowych opłat. [Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) ma limity rozmiaru i transferu, publikacja korzysta z Actions. [Google Calendar](https://developers.google.com/workspace/calendar/api/guides/quota) stosuje limity zapytań na użytkownika i projekt. Zachować pobieranie przyrostowe bez stałego odpytywania. Nie mierzono wykorzystania limitów konta. IndexedDB zależy od miejsca i polityki przeglądarki. Aplikacje na tym samym originie GitHub Pages współdzielą granicę bezpieczeństwa, więc na tej domenie publikować tylko zaufany kod.

## Weryfikacja

- `npm run build` i generowanie PWA zakończone powodzeniem. Brak wcześniejszego skryptu `npm test`. Do repozytorium dodano [testy Chromium](README.md#testy-przeglądarkowe) uruchamiane oddzielnie. CI buduje aplikację.
- `tests/daily.py` przeszedł dla 320, 390 i 1440 px. Sprawdzono pominięty blok, przeniesienie zadania, dwie karty, odrzucony zapis i usunięcie, cztery widoki, wybór daty, skrót Google oraz eksport offline. `tests/google.py` przeszedł z atrapą GIS i Calendar API, w tym operacje w obie strony, izolacja konta, błędy 410 i 412, prywatność eksportu i szybkie dodawanie.
- Dodatkowe testy z roboczego środowiska potwierdziły migracje v1 i v3, motywy, niestandardowe kategorie, nawyki, notatki, import szkolny, pracę PWA bez sieci, konfigurację drugiego urządzenia i ponowne połączenie. Użyto emulacji dotyku. Test instalacji na fizycznym Androidzie oraz Safari nadal otwarty.

## Priorytety kolejnej sesji

| Kolejność | Zadanie i kryterium ukończenia | Wpływ | Trudność | Utrzymanie |
| --- | --- | --- | --- | --- |
| 1 | Bezpieczny odczyt archiwum v1, walidacja i podgląd różnic. Najpierw test na pustym profilu. Nadpisanie lub usuwanie istniejących danych wymaga zgody. | wysoki | duża | niskie |
| 2 | Zbiorcze plany ChatGPT według DATA_CONTRACT.md. Podgląd, potwierdzenie, wykrycie powtórki i cofanie bez nadpisywania nowszych edycji. | wysoki | duża | niskie |
| 3 | Cykliczność lekcji i bloków z wyjątkami, zachowanie historii. Dopiero potem rozszerzenie synchronizacji serii Google. | wysoki | duża | średnie |
| 4 | Pomiar dla dużych planów. Obecnie zmiana zadania lub wydarzenia wczytuje cały harmonogram. Ocenić zapytania zakresowe i zbiorcze zapisy pierwszego pobrania. Dodać testy do CI. | średni | średnia | niskie |
| 5 | Synchronizacja pozostałych danych, MCP i szkolny odczyt online dopiero po potwierdzeniu uprawnień, izolacji, warunków i kosztów. Nowy dostawca lub płatna usługa wymaga zgody. | wysoki | duża | zależne od usługi |

Szczegóły dalszych modułów w [ROADMAP.md](ROADMAP.md), formaty w [DATA_CONTRACT.md](DATA_CONTRACT.md). Zacznij od odpowiedniej funkcji i jej testu.
