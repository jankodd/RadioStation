# Änderungen des Originals übernehmen

RadioStation ist ein eigenständiges Repository. Der Ablauf „Original-Update“ (`.github/workflows/original-update.yml`) schaut jeden Samstag nach neuen Änderungen in AnMaCha Cast und legt sie als Pull Request im eigenen Repository ab. Das Original wird nur gelesen, dort entsteht nichts. In `main` kommt nur, was von Hand übernommen wird.

## Einmal einrichten

1. Der Ablauf muss auf `main` liegen, sonst startet GitHub ihn nicht.
2. Settings → Actions → General → Workflow permissions: „Allow GitHub Actions to create and approve pull requests“ einschalten.
3. Empfohlen: Secret `ORIGINAL_UPDATE_TOKEN` anlegen. Das eingebaute Token von GitHub darf keine Änderungen an Dateien unter `.github/workflows` hochladen, und das Original ändert sie öfter. Dafür unter GitHub → Settings → Developer settings → Fine-grained tokens ein Token nur für dieses Repository erstellen, mit Schreibrecht für Contents, Pull requests und Workflows. Danach im Repository unter Settings → Secrets and variables → Actions eintragen.

## Benutzen

- Sofort starten: Actions → „Original-Update“ → Run workflow.
- Pull Request prüfen, Konflikte lösen, testen, dann mit **Create a merge commit** übernehmen. Bei „Squash“ fehlt Git der gemeinsame Verlauf, und dieselben Änderungen kommen wieder.
- Solange ein solcher Pull Request offen ist, legt der Ablauf keinen neuen an und überschreibt ihn nicht.
- Vor dem Übernehmen auch auf Änderungen an `LICENSE` und `BRANDING.md` achten.
