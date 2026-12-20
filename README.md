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

### Testy przeglądarkowe

Po kompilacji uruchom `npm run preview -- --port 4173 --strictPort`. W osobnym terminalu z Pythonem 3.10+ i Playwright uruchom `python tests/daily.py` i `python tests/google.py`. Testy wymagają Chromium z Playwright lub ścieżki do zainstalowanego Chromium w zmiennej `CHROMIUM`. Zmienna `LIFE_OS_URL` pozwala wskazać inny lokalny adres zakończony ukośnikiem. Testy tworzą osobne profile i symulują Google. Aplikacja nie wymaga Pythona.

## Plan dnia i archiwum

W **Dzisiaj** przycisk **Dodaj zadanie** podpowiada dzisiejszy termin. Możesz go wyczyścić. Ikona zegara przy zaległym zadaniu pozwala wybrać nowy blok bez zmiany terminu. W kalendarzu przejdź do wybranej daty za pomocą pola daty. Na telefonie przycisk **+** jest na końcu dolnego paska.

W **Więcej → Ustawienia i integracje → Archiwum danych** wybierz **Pobierz dane JSON**. Archiwum działa offline i zawiera prywatne informacje, w tym notatki oraz dane szkolne. Plik jest niezaszyfrowany. Przechowuj go w bezpiecznym miejscu. Automatyczne przywracanie archiwum jeszcze nie jest dostępne. Nie czyść danych przeglądarki.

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

## Połączenie z Google Calendar

1. W [Google Cloud Console](https://console.cloud.google.com/) wybierz lub utwórz projekt i włącz **Google Calendar API**. Skonfiguruj Google Auth Platform. Jeśli zgoda jest w trybie **Testing**, dodaj swoje konto Google jako użytkownika testowego.
2. Utwórz klienta OAuth typu **Web application**. W **Authorized JavaScript origins** wpisz `https://nixon-geo.github.io` bez ścieżki `/Life-Planner/`. Do testu lokalnego użyj dokładnego originu lokalnego, np. `http://localhost:5173`. LifeOS potrzebuje tylko publicznego **Client ID**, bez sekretu klienta.
3. W LifeOS wybierz **Więcej → Ustawienia i integracje → Google Calendar**. Wklej Client ID, przygotuj logowanie i połącz konto. Pierwsze połączenie może utworzyć osobny kalendarz **LifeOS**. Na pierwszym urządzeniu rozwiń **Połącz drugie urządzenie → Kopiuj konfigurację**. Na drugim wybierz **Kalendarz → Połącz Google Calendar**, wklej skopiowany tekst w pole klienta OAuth i sprawdź, czy zaznaczone jest użycie istniejącego kalendarza. Możesz też wpisać oba identyfikatory ręcznie. Zaloguj się na to samo konto. Konfiguracja zawiera tylko dwa identyfikatory, zachowaj ją dla siebie.
4. Wpisy z Google pojawiają się w kalendarzu LifeOS. Przy dodawaniu albo edycji własnego wydarzenia w LifeOS zaznacz **Synchronizuj z kalendarzem LifeOS w Google**, jeśli ma być przesłane. Lokalny wpis, którego nie wybrano, zostanie tylko na urządzeniu. Przycisk **Synchronizuj z Google** służy do ręcznego odświeżenia. Podczas aktywnej sesji synchronizacja uruchamia się także po zapisaniu wydarzenia i przy powrocie do aplikacji. Jeśli zmiany się pokrywają, wybierz wersję w ustawieniach.
5. W ChatGPT połącz [aplikację Google Calendar](https://chatgpt.com/apps/google-calendar) z tym samym kontem. Jeśli Twoje konto ma dostęp do zapisu, wskaż w poleceniu nazwę **LifeOS** i sprawdź kalendarz przed potwierdzeniem operacji. LifeOS pobierze zmiany z Google. Dostęp do akcji ChatGPT zależy od aplikacji, konta i przyznanych uprawnień.

Wymiana dotyczy pojedynczych wydarzeń trwających w obrębie jednego dnia, również całodniowych. Zadania, nawyki, cele, wpisy szkolne z importu i dane przykładowe zostają na urządzeniu. Sesja Google trwa do wygaśnięcia tokenu lub zamknięcia strony. **Rozłącz sesję** usuwa token z pamięci i zachowuje lokalne dane oraz powiązanie kalendarza. Dostęp całego klienta OAuth można cofnąć osobno na [koncie Google](https://myaccount.google.com/connections). Nie ma synchronizacji przy zamkniętej aplikacji.
