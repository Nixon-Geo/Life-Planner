# Architektura Life OS

React, TypeScript, Vite i Dexie składają statyczną aplikację na GitHub Pages. Dane pozostają w IndexedDB na tym samym originie i w tym samym profilu. PWA korzysta z istniejącego manifestu i zakresu Service Workera. Workbox buforuje zasoby aplikacji i po pierwszym uruchomieniu pozwala pracować offline. Zmiana nazwy produktu zachowuje adres, identyfikator PWA i bazę `life-planner`.

## Wspólny harmonogram

`src/data/db.ts` zawiera schemat i operacje transakcyjne. Schemat v2 dodaje tabelę notatek oraz indeks `slot.day`, v3 przechowuje nadpisania kolorów i ikon oraz kategorie użytkownika, a v4 dodaje tabelę importu szkolnego. Pola nowe dla zadań i wydarzeń są opcjonalne, więc zachowujemy dotychczasowe rekordy, identyfikatory oraz dziennik nawyków. Model jest opisany w DATA_CONTRACT.md.

`src/features/calendarLogic.ts` projektuje wydarzenia, bloki zadań i terminy do wspólnej listy. Blok jest polem zadania, dlatego edycja i wykonanie odnoszą się do tego samego rekordu w Dzisiaj, w kalendarzu i na liście zadań. Termin i dzień wykonania mogą być różne. Konflikty porównują zakresy czasowe tego samego dnia, również przy włączonym filtrze kategorii. Bieżące i minione aktywności zależą od czasu Europe/Warsaw. Wykonanie wymaga działania użytkownika. Pierwsze ustawienie okna wolnych godzin to 07:00–22:00. Wydarzenie całodniowe traktujemy tam jako zajęcie dnia, a termin zadania nie rezerwuje czasu.

Szybkie dodawanie rozpoznaje wybrane polskie konstrukcje lokalnie i wypełnia standardowy formularz. Zmiana godziny poleceniem tekstowym wymaga jednego pasującego wydarzenia. Rozpoznawanie nie wysyła tekstu z urządzenia. Systemowe dyktowanie zależy od klawiatury używanej przez użytkownika.

### Odczyty i edycja

`src/features/usePlannerData.ts` czyta plan z jednej transakcji dla zadań i wydarzeń. Osobne zapytania reaktywne dotyczą kategorii, listy nawyków, wykonań z dzisiaj i notatek w otwartym widoku. Historia nawyków pobiera wybrany tydzień po indeksie dnia. `src/data/editorChanges.ts` w jednej transakcji porównuje `updatedAt` z wersją otwartą w edytorze i dopiero potem aktualizuje albo usuwa rekord. Wersja bazy pozostaje 5. Archiwum treści tworzy `src/data/archive.ts` według DATA_CONTRACT.md.

Kalendarz używa zapamiętanej mapy wpisów według dnia. Rozpoznawanie typów aktywności jest wspólne dla szybkiego dodawania i nowo pobieranych wydarzeń Google. Kolejne aktualizacje zachowują kategorię lokalną. Edytor zgłasza potrzebę synchronizacji na podstawie faktycznie zapisanej lub usuniętej pozycji. Pobieranie przerywa się przed uzgadnianiem przy brakującym końcowym znaczniku, powtórzonym znaczniku strony lub brakującym ID. Przy zatwierdzaniu konfliktu sprawdzana jest wersja lokalna i stan konfliktu w IndexedDB. Zapis do Google pozostaje warunkowy przez ETag.

## Graphite Multicolor

Nawigacja, przyciski i wspólne powierzchnie używają neutralnych tokenów obu motywów. Kolor kategorii jest zapisywany jako HEX, a interfejs wyprowadza z niego osobne wartości tła i tekstu dla jasnego i ciemnego motywu. Jedno źródło opisów oraz wspólne komponenty etykiet i ikon obsługują wpisy w harmonogramie, zadaniach, kalendarzu i nawykach. Cele i statystyki skorzystają z tego modelu, gdy powstaną. Koloru do rozpoznania wpisu dopełniają nazwa kategorii i ikona. Domyślny motyw nowych i niezapisanych preferencji to ciemny. Poprzedni jawny wybór motywu jest zachowany.

## Integracje i zasady zapisu

- Import i wymiana z ChatGPT mają korzystać z jednego walidatora operacji i podglądu zmian. Import transakcyjny, zakres modyfikowanych dat, warunki rewizji, odwracalne paczki i rejestr usunięć powstaną przed synchronizacją zdalną.
- Przyszłe API lub MCP powinny wywoływać tę samą warstwę aplikacji co import. Odczyt ograniczamy do świadomie udostępnionego zakresu, a zapis wykonujemy po zatwierdzeniu podglądu. Statyczna strona GitHub Pages sama nie udostępnia prywatnego API.
- Google Identity Services wydaje krótkotrwały token przeglądarkowy. LifeOS trzyma go w pamięci, używa `openid` do sprawdzenia stałego identyfikatora konta i `calendar.app.created` do obsługi kalendarza utworzonego przez ten klient OAuth. Rozwiązanie nie wymaga sekretu klienta, usługi w tle ani odpytywania w stałych odstępach.
- `src/features/google/api.ts` jest adapterem Google. `sync.ts` uzgadnia wpisy Dexie z Google według ID, migawki wspólnych pól i ETag. Znacznik przyrostowy Google jest zatwierdzany po udanej synchronizacji. Utrata znacznika uruchamia bezpieczne ponowne pobranie kalendarza. Sekcja konfliktów pozwala zatwierdzić wersję jednej strony. Zachowane pola lokalne obejmują kategorię i wykonanie. Dziennik powiązań istnieje także po lokalnym usunięciu, aby przekazać usunięcie do Google.
- Prywatny zdalny MCP byłby kolejnym adapterem po przeniesieniu zatwierdzonych danych do zaplecza z autoryzacją i izolacją użytkowników. Nie ma możliwości dostępu do IndexedDB z prywatnego serwera bez synchronizacji danych. Pierwszymi narzędziami powinny być ograniczony zakres odczytu oraz podgląd i zatwierdzenie operacji zapisu. Zapisy powinny używać stałego klucza operacji i warunku ostatniej znanej rewizji, podobnie jak bieżące uzgadnianie kalendarza.
- Kopie i synchronizacja pozostałych danych mogą używać `drive.appdata` i `appDataFolder`, z kontrolą rewizji i konfliktów. Supabase Free to alternatywa do decyzji, jeśli okażą się potrzebne własne API lub konto wielourządzeniowe. Wymaga oceny limitów, izolacji przez RLS i zgody na zmianę architektury. Podstawowe funkcje pozostaną dostępne bez konta.
- Zachowujemy rozdzielenie dokumentu planu, stanu wykonania i mapowania identyfikatorów zewnętrznych. Przy zmianach przyszłych terminów historia wykonania pozostaje w bazie. Synchronizacja wymagająca OAuth odbywa się w otwartej aplikacji.

## EduVULCAN i Lublin

- Publiczny projekt `09kz/eduvulcan-api` ma ostatni push z 1 września 2026 r. Autor deklaruje test planu, zastępstw i ICS w Lublinie z tego dnia i wskazuje dedykowaną infrastrukturę miasta. Dla ocen, prac domowych i sprawdzianów opisano wtedy puste odpowiedzi, więc kompatybilność rzeczywistych wpisów tych typów nadal wymaga potwierdzenia. [Repozytorium i opis testów](https://github.com/09kz/eduvulcan-api)
- Plik licencji zawiera tekst MIT. Obejmuje kod projektu. Warunki dostępu do danych i usług dziennika wymagają osobnego sprawdzenia. [LICENSE](https://github.com/09kz/eduvulcan-api/blob/main/LICENSE)
- Projekt używa nieoficjalnego interfejsu mobilnego, uruchamia serwer Node i przechowuje długotrwałe poświadczenia urządzenia na dysku. Zdalna subskrypcja opisana w README dodatkowo używa klucza w URL. Te ograniczenia wykluczają bezpośrednie włączenie projektu do statycznej aplikacji w tej formie. Ocena opiera się na materiałach publicznych i nie obejmuje prób logowania ani testów na danych ucznia. [Opis architektury i bezpieczeństwa](https://github.com/09kz/eduvulcan-api#bezpieczenstwo-i-prywatnosc)
- Etap szkolny powinien zacząć się od lokalnego importu dozwolonych plików ICS lub CSV oraz ręcznej edycji. Dla integracji automatycznej warunkiem jest stabilny kanał zgodny z zasadami EduVULCAN i szkoły w Lublinie.

### Regulamin i obecny zakres

Regulamin serwisu obowiązujący od 15.08.2026 r., rozdział II ust. 15, ogranicza dostęp do konta eduVULCAN przez inne oprogramowanie niż standardowa przeglądarka. Repozytorium referencyjne używa nieoficjalnego interfejsu urządzenia, a licencja MIT nie udziela uprawnień do korzystania z usługi dziennika. Repozytorium nie ma opublikowanych wydań, a sprawdzona głowa `main` to `1caedeff` z 1.09.2026 r. Dane o kompatybilności w Lublinie pochodzą z opisu autora. [Regulamin eduVULCAN](https://eduvulcan.pl/dokumenty/regulamin) · [Ostatni sprawdzony commit projektu referencyjnego](https://github.com/09kz/eduvulcan-api/commit/1caedeff1a137c103f853959a2509e1b6456410e)

Life OS obsługuje ręczny import dozwolonych plików ICS i własnego szkolnego JSON bez połączenia z dziennikiem ani przekazywania plików na serwer. Biblioteka ical.js jest pobierana wraz z produkcyjną pamięcią podręczną PWA, więc kolejne importy mogą działać bez sieci. Nie sprawdzano logowania, dostępu do danych ucznia ani dostępności eksportu w konkretnym lubelskim koncie. [Format plików](DATA_CONTRACT.md#import-szkolny--obsługiwany-format-v1)

### Propozycja zaplecza po uzyskaniu oficjalnego dostępu

1. Potwierdzić z VULCAN lub szkołą w Lublinie, czy udostępnia zatwierdzony interfejs odczytu lub regularny eksport. Ustalić zakres danych, warunki autoryzacji oraz ograniczenia częstości. Licencja biblioteki ani postawienie serwera nie zastępują tej zgody.
2. Jeśli pojawi się oficjalne API, przetestować je najpierw lokalnie bez kosztów. Dla synchronizacji bez włączonego komputera można ocenić osobny Cloudflare Worker w planie Free z harmonogramem raz na godzinę. GitHub Pages nadal serwuje interfejs. Przed włączeniem zaplecza należy potwierdzić dostępne limity darmowego planu i dopasować harmonogram do limitów dostawcy danych. [Cennik Workers](https://developers.cloudflare.com/workers/platform/pricing/) · [Cron Triggers](https://developers.cloudflare.com/workers/configuration/cron-triggers/)
3. Dane autoryzacyjne dziennika umieścić wyłącznie w magazynie sekretów zaplecza. Zaplecze wymaga logowania i sprawdzenia uprawnienia do konkretnego profilu przy każdym żądaniu. Ograniczony CORS może wspierać konfigurację, ale nie zastępuje uwierzytelnienia. Prywatne odpowiedzi powinny mieć `Cache-Control: no-store`. Wyłączyć logowanie treści, sekretów i identyfikatorów ucznia.
4. Najpierw przetestować ręczne pobranie z kontem użytkownika. Do automatycznego odświeżania potrzebna jest trwała i dozwolona autoryzacja, prywatna izolowana migawka i obsługa błędów oraz limitów. Gdy plan darmowy lub warunki VULCAN na to nie pozwalają, zachować lokalny import.

Zaplecze nie zostało utworzone ani wdrożone.
