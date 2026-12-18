# Architektura

## Etap 1

React i Vite składają statyczną aplikację. `src/App.tsx` obejmuje nawigację opartą o fragment URL, wspólny edytor, motyw i odczyt danych. `src/features` zawiera ekrany dziedzinowe, `src/components` współdzielone kontrolki, a `src/data/db.ts` schemat Dexie i operacje wymagające transakcji.

| Tabela | Pola dziedzinowe |
| --- | --- |
| `tasks` | Nazwa, termin opcjonalny, priorytet, kategoria, notatka i dzień wykonania |
| `events` | Nazwa, data, zakres godzin lub całodniowość, kategoria i notatka |
| `habits` | Nazwa, kategoria, dni tygodnia i data rozpoczęcia |
| `habitLogs` | Klucz złożony `[habitId, day]` i znacznik zmiany |
| `settings` | Stan przykładowych danych |

Encje mają niezmienny identyfikator UUID oraz znaczniki utworzenia i ostatniej zmiany w UTC. Fikcyjne wpisy mają osobne identyfikatory z prefiksem `example-`. Zapis dziennych faktów w formacie `YYYY-MM-DD` i godzin w formacie `HH:mm` reprezentuje miejscowy czas warszawski. Operacje na dniach są niezależne od strefy urządzenia. Usuwanie nawyku i jego historii oraz przełączanie rejestru wykonania odbywają się transakcyjnie. Schemat v1 stanowi punkt startowy dla migracji.

Wydarzenie etapu 1 obejmuje jeden dzień. Najprostszy konflikt zachodzi, gdy dwa wydarzenia godzinowe jednego dnia mają wspólną część. Zmiana daty lub godziny odbywa się w edytorze. Zaplanowane dni nawyku można zmienić, wcześniejsze zaznaczenia pozostają w bazie. Postęp tygodnia uwzględnia bieżący rozkład oraz dni, które już nastąpiły.

Vite PWA i Workbox przechowują statyczne zasoby, w tym fonty, w pamięci podręcznej przeglądarki. Service Worker daje możliwość ponownego otwarcia offline po pierwszej zakończonej instalacji pamięci podręcznej. Dane użytkownika nie trafiają do cache Service Workera. Aktualizację wersji zatwierdza użytkownik. Zapis zależy od originu i profilu przeglądarki. Wyczyszczenie danych witryny usuwa lokalną bazę.

## Przyszłe integracje

Wydziel adaptery Google i importu szkolnego od widoków i zapisu lokalnego. Integracje mają uzupełniać lokalny zapis i pozwalać na pracę bez konta.

- Google Identity Services w modelu tokenowym OAuth 2.0. Krótkotrwałe tokeny w pamięci, ponowienie autoryzacji po wygaśnięciu i obsługa 401. Dodawaj zakresy uprawnień przy włączaniu poszczególnych integracji.
- Google Calendar API. Zaplanuj dedykowany kalendarz Life Planner i zweryfikuj zakres `calendar.app.created` dla kalendarza tworzonego przez aplikację. Zachowuj powiązanie lokalnego ID z ID kalendarza i wydarzenia, ETag oraz token synchronizacji. Obsłuż ponawianie, reset tokenu i uzgadnianie usunięć. Wydarzenia wprowadzane przez ChatGPT mogą trafić przez Google Calendar, jeśli połączenie ChatGPT ma uprawnienia do zapisu w wybranym kalendarzu.
- Google Drive API. Użyj `drive.appdata` dla wersjonowanych dokumentów w `appDataFolder`. Uzgadniaj rewizje, usunięcia i zmiany wprowadzone niezależnie na różnych urządzeniach. Konflikty zachowuj do rozstrzygnięcia zamiast bezwarunkowo nadpisywać dane.
- Przed synchronizacją dodaj wersjonowany eksport i walidowany import całej kopii JSON. Modyfikacje modelu synchronizacji obejmą migrację danych v1 i rejestr usunięć.
- Synchronizacja zdalna wymaga otwartej aplikacji i aktywnej autoryzacji. EduVULCAN obsłuż przez udostępnione pliki ICS lub CSV albo przyszłe oficjalne API.
