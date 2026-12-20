# Kontrakt danych Life OS

## Obowiązujący model lokalny · Dexie v5

Baza `life-planner`. Daty w `YYYY-MM-DD` i godziny w `HH:mm` odnoszą się do Europe/Warsaw. Daty wykonania to dzień warszawski, a znaczniki utworzenia i ostatniej zmiany są w UTC w formacie ISO 8601. Przedział godzin jest lewostronnie domknięty. Początek musi poprzedzać koniec w ramach jednego dnia.

| Zbiór | Klucz | Najważniejsze pola |
| --- | --- | --- |
| `tasks` | `id` | `title`, `category`, `priority`, `notes`, opcjonalny termin `due` (`''` oznacza brak), niezależny `slot: {day,start,end}` lub `null`, `completedOn` |
| `events` | `id` | `title`, `category`, `day`, `start`, `end`, `allDay`, `notes`, opcjonalne `activity`, `completedOn`, `schoolStatus` i `shareWithGoogle` |
| `habits` | `id` | `title`, `category`, `weekdays` (0 oznacza niedzielę), `startDay` |
| `habitLogs` | `[habitId,day]` | Wpis oznacza wykonanie w danym dniu, zawiera `updatedAt` |
| `notes` | `id` | `title`, `body`, `category` |
| `categoryStyles` | `id` | Opcjonalne nadpisania kategorii wbudowanych oraz własne definicje. Pola `label`, `color` (`#RRGGBB`), `icon` (klucz katalogu lub `symbol:<tekst>`) i `updatedAt` |
| `schoolEntries` | `key` | Wpis z importu szkolnego, źródło i ostatnia znana rewizja |
| `googleBindings` | `key` | Publiczny Client ID, identyfikator konta i kalendarza, znacznik przyrostowy i data synchronizacji |
| `googleLinks` | `localId` | ID wydarzenia w Google, kalendarz, ETag, ostatnia wspólna migawka i opcjonalny konflikt |
| `settings` | `key` | `value`, m.in. stan fikcyjnych danych startowych |

Identyfikator rekordu jest stały. Wpisy ręczne używają UUID, a szkolne identyfikatora zależnego od źródła. Kategoria użytkownika ma klucz `custom-<UUID>`. Wbudowane klucze kategorii pozostają stabilne, także jeśli użytkownik zmieni ich wygląd. Dane przykładowe używają prefiksu `example-`. Brak pól `slot`, `activity` lub `completedOn` we wcześniejszych rekordach oznacza odpowiednio brak bloku, domyślny typ wydarzenia i brak wykonania. Terminy i bloki zadań wyświetlane w kalendarzu nie są osobnymi rekordami. Wykonanie zapisuje się po świadomym oznaczeniu, niezależnie od godziny zakończenia.

## Archiwum lokalne v1

Plik `life-os-archive-RRRR-MM-DD.json` powstaje na żądanie z transakcji odczytu. Pola główne to `format: "life-os-archive"`, `version: 1`, `schema: 5`, `timeZone: "Europe/Warsaw"`, `exportedAt` (UTC) i `data`. W `data` są tablice `tasks`, `events`, `habits`, `habitLogs`, `notes`, `categoryStyles`, `schoolEntries`, `settings` (tylko `examples-installed` oraz `school-last-import`) i wartość `theme`. Obejmuje także obecne przykłady oraz lokalne wersje wydarzeń z Google.

Eksport pomija `shareWithGoogle`, konta, mapowania, znaczniki synchronizacji i wersje konfliktowe Google. Wersja 1 służy wyłącznie do odczytu. Przywracanie wymaga walidacji, podglądu różnic i ochrony przed duplikatami. Nie wolno automatycznie przywracać zgód na wysyłanie danych.

Osobna opcja kopiowania ustawień Google ma format tekstowy `LifeOS <clientId> <calendarId>`. Nie zawiera danych uwierzytelniających ani treści kalendarza. Wklejenie wyłącznie wypełnia formularz. Google sprawdza uprawnienia po autoryzacji.

## Planowany format zadań dla ChatGPT · projekt v1

Poniższy format jest projektem etapu 2. Interfejs importu i eksportu jeszcze go nie obsługuje. Wersja formatu wymiany jest niezależna od wersji IndexedDB.

```json
{
  "format": "life-os-plan",
  "version": 1,
  "timeZone": "Europe/Warsaw",
  "period": { "from": "2027-01-11", "to": "2027-01-24" },
  "operations": [
    {
      "op": "add",
      "entity": "event",
      "id": "e6aefbfc-dcfb-436c-afbd-9dc81bd68fce",
      "data": {
        "title": "Arkusz olimpijski",
        "category": "study",
        "activity": "studyBlock",
        "day": "2027-01-12",
        "allDay": false,
        "start": "16:00",
        "end": "17:15",
        "notes": ""
      }
    },
    {
      "op": "update",
      "entity": "task",
      "id": "92fe4a22-4e51-46d8-9d06-326dac0b21c1",
      "expectedUpdatedAt": "2027-01-10T09:00:00.000Z",
      "data": { "slot": { "day": "2027-01-13", "start": "16:00", "end": "16:30" } }
    }
  ]
}
```

- `add` niesie komplet pól edytowalnych i stabilne ID, `update` dozwolony wycinek zmian oraz `expectedUpdatedAt`, a `delete` ID i warunek rewizji. Wykluczamy zmianę identyfikatorów, znaczników utworzenia i historii wykonania przez import planu.
- Przed zapisaniem walidator sprawdzi wersję, strukturę i typy, zgodność dat z wybranym okresem, przedziały godzin, limity pól, powtórzone ID i aktualną rewizję. Istniejące ID z identycznym dodatkiem oznacza brak zmiany. Różne dane przy tym samym ID wymagają rozstrzygnięcia.
- Import po podglądzie obejmie jedną transakcję i dziennik zmian umożliwiający cofnięcie bez nadpisania późniejszych edycji. Obsługa celów rozszerzy format po ustaleniu ich modelu.
- Eksport kontekstu ma osobny typ dokumentu. Obejmuje wybrany okres, wpisy, dostępne przedziały, otwarte obowiązki i odpowiednie preferencje oraz agregaty. Wysyłka do ChatGPT jest świadomą akcją użytkownika.
- Pełna kopia odtworzeniowa pozostaje w planie. Obecnie dostępne jest archiwum lokalne v1. ICS dotyczy wydarzeń. `UID` i `RECURRENCE-ID` posłużą do uzgadniania wpisów importowanych ponownie. Zewnętrzne mapowania i rewizje synchronizacji dodamy przed uruchomieniem integracji.

## Import szkolny · obsługiwany format v1

W ustawieniach integracji można wczytać plik UTF-8 o rozmiarze do 2 MB i z maksymalnie 5000 wpisami. Plik jest odczytywany przez przeglądarkę. Szkolny JSON jest formatem Life OS. Dostępność oficjalnych eksportów zależy od szkoły i używanych przez nią narzędzi.

```json
{
  "format": "life-os-school",
  "version": 1,
  "source": "lublin-moj-plan",
  "exportedAt": "2027-01-11T08:30:00Z",
  "entries": [
    { "kind": "lesson", "id": "l-12-1", "day": "2027-01-12", "subject": "Matematyka", "title": "Matematyka · zastępstwo", "start": "08:00", "end": "08:45", "status": "substitution" },
    { "kind": "assessment", "id": "s-12", "day": "2027-01-12", "subject": "Biologia", "title": "Kartkówka z biologii", "type": "quiz" },
    { "kind": "homework", "id": "h-12", "day": "2027-01-13", "subject": "Geografia", "title": "Oddać mapę", "notes": "Format A4" },
    { "kind": "grade", "id": "g-7", "day": "2027-01-11", "subject": "Biologia", "value": "4+" },
    { "kind": "attendance", "id": "f-8", "day": "2027-01-11", "subject": "Matematyka", "status": "excused" }
  ]
}
```

- `source` to stały identyfikator dokumentów tego samego źródła, do 64 znaków z zakresu `a-z`, cyfr, `_` i `-`. `exportedAt` to znacznik UTC. Każdy wpis wymaga stałych wartości `kind` i `id`, przedmiotu i daty. Wyeksportowane później dane z tym samym identyfikatorem aktualizują istniejący wpis.
- `lesson` wymaga tytułu. `status` może być `scheduled`, `substitution` albo `cancelled`. `assessment` wymaga tytułu i typu `exam` lub `quiz`, status opcjonalny `scheduled` albo `cancelled`. Godziny podaje się razem lub pomija obie. `homework` wymaga tytułu, a `day` jest terminem. `grade` wymaga tekstowego `value`. `attendance` przyjmuje `present`, `absent`, `excused`, `late`, `excusedLate` albo `released`. Wszystkie wpisy mogą mieć `notes`.
- ICS obsługuje jednokrotne `VEVENT` o pełnym opisie i stabilnym `UID`, w tym zapis `TZID=Europe/Warsaw`, UTC, godzinę lokalną bez strefy i dzień całodniowy. Można importować pliki z rozpisanymi wystąpieniami. Serie cykliczne i wydarzenia wielodniowe są odrzucane. Odwołanie istniejącego wydarzenia wymaga pełnego wpisu z tym samym UID i `STATUS:CANCELLED`. Nazwa zaczynająca się od „Zastępstwo” oznacza zastępstwo. Tytuły ze słowami „sprawdzian” lub „kartkówka” trafiają do odpowiedniego typu.
- Powtórzenie importu z tym samym źródłem i ID nie tworzy duplikatów. ICS używa źródła `ics-lublin` oraz identyfikatora UID z ewentualnym identyfikatorem wystąpienia. JSON i ICS mają niezależne źródła, więc najlepiej ponawiać import planu w tym samym formacie. Brak wpisu w pliku nie usuwa go z aplikacji. Lekcję odwołuje jawna zmiana statusu.
- W Dexie v4 tabela `schoolEntries` przechowuje migawkę ostatnio odczytanych pól, identyfikator i datę rewizji źródła. Wydarzenia i zadania używają klucza bazującego na źródle, rodzaju i identyfikatorze. Import potwierdzony przez użytkownika jest transakcyjny. Starsza znana wersja jest pomijana. Aktualizacja zachowuje lokalne edycje, zaplanowany blok i status wykonania. Oceny i frekwencja nie tworzą aktywności kalendarzowych.

Synchronizacja Google używa pól `title`, `day`, `start`, `end`, `allDay` i `notes`. Token OAuth jest tylko w pamięci. Powiązanie pozostaje po usunięciu zdarzenia lokalnie aż do potwierdzonego usunięcia po drugiej stronie. Pusty ETag oznacza utrwaloną, oczekującą operację utworzenia.
