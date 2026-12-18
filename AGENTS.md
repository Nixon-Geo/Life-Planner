# Life OS

- Zacznij od PROJECT_STATUS.md i zakresu bieżącego zadania. Zajrzyj do ROADMAP.md lub ARCHITECTURE.md w zakresie potrzebnym do zmiany. Przy zmianie danych przeczytaj DATA_CONTRACT.md.
- Używaj React, TypeScript, Vite i Dexie. Projekt pozostaje local-first. Firebase i Supabase wymagają wyraźnej zgody użytkownika.
- Zachowaj polski interfejs, format 24-godzinny i Europe/Warsaw. Testuj kluczowe ścieżki na telefonie i komputerze po zmianach interfejsu.
- Wykonuj małe, logiczne etapy. Po każdym zgłoszonym etapie zaktualizuj PROJECT_STATUS.md i wykonaj logiczny commit. Sprawdź `npm run build` i funkcje, których dotyczy zmiana.
- Zachowuj stabilne identyfikatory i migruj IndexedDB przez kolejne wersje Dexie. Weryfikuj zachowanie offline wersji produkcyjnej po zmianach PWA.
- Nie dodawaj do repozytorium tokenów, sekretów, prywatnych kopii zapasowych ani rzeczywistych danych szkolnych.
- Integracje z Google i eduVULCAN projektuj w oddzielnych modułach. Korzystaj z uprawnień niezbędnych do danego zadania i oficjalnych metod importu. Nie automatyzuj logowania do dziennika ani nie przechowuj danych logowania.

- Zadania z blokiem czasu zapisuj w jednym rekordzie. Zachowuj historię wykonania podczas zmian harmonogramu. Importy i integracje muszą używać zweryfikowanych danych i wymagać potwierdzenia zmian.
