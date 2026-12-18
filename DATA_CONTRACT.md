# Kontrakt danych Life OS

## Obowiązujący model lokalny · Dexie v3

Baza `life-planner`. Daty w `YYYY-MM-DD` i godziny w `HH:mm` odnoszą się do Europe/Warsaw. Daty wykonania to dzień warszawski, a znaczniki utworzenia i ostatniej zmiany są w UTC w formacie ISO 8601. Przedział godzin jest lewostronnie domknięty. Początek musi poprzedzać koniec w ramach jednego dnia.

| Zbiór | Klucz | Najważniejsze pola |
| --- | --- | --- |
| `tasks` | `id` | `title`, `category`, `priority`, `notes`, opcjonalny termin `due` (`''` oznacza brak), niezależny `slot: {day,start,end}` lub `null`, `completedOn` |
| `events` | `id` | `title`, `category`, `day`, `start`, `end`, `allDay`, `notes`, opcjonalne `activity` i `completedOn` |
| `habits` | `id` | `title`, `category`, `weekdays` (0 oznacza niedzielę), `startDay` |
| `habitLogs` | `[habitId,day]` | Wpis oznacza wykonanie w danym dniu, zawiera `updatedAt` |
| `notes` | `id` | `title`, `body`, `category` |
| `categoryStyles` | `id` | Opcjonalne nadpisania kategorii wbudowanych oraz własne definicje. Pola `label`, `color` (`#RRGGBB`), `icon` (klucz katalogu lub `symbol:<tekst>`) i `updatedAt` |
| `settings` | `key` | `value`, m.in. stan fikcyjnych danych startowych |

UUID rekordu jest stały. Kategoria użytkownika ma klucz `custom-<UUID>`. Wbudowane klucze kategorii pozostają stabilne, także jeśli użytkownik zmieni ich wygląd. Dane przykładowe używają prefiksu `example-`. Brak pól `slot`, `activity` lub `completedOn` we wcześniejszych rekordach oznacza odpowiednio brak bloku, domyślny typ wydarzenia i brak wykonania. Terminy i bloki zadań wyświetlane w kalendarzu nie są osobnymi rekordami. Wykonanie zapisuje się po świadomym oznaczeniu, niezależnie od godziny zakończenia.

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
- Kopia zapasowa ma osobny format z wersją schematu oraz pełnym zestawem tabel. ICS dotyczy wydarzeń. `UID` i `RECURRENCE-ID` posłużą do uzgadniania wpisów importowanych ponownie. Zewnętrzne mapowania i rewizje synchronizacji dodamy przed uruchomieniem integracji.
