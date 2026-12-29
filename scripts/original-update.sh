#!/usr/bin/env bash
# Holt neue Änderungen des Originalprojekts und legt sie als Pull Request im EIGENEN Repository ab.
# Das Original wird nur gelesen (git fetch ohne Anmeldung, ohne Tags). Übernommen wird nichts von selbst.
# Aufruf durch .github/workflows/original-update.yml. Erwartet: Klon von main mit vollem Verlauf, GH_TOKEN, GITHUB_REPOSITORY.
set -euo pipefail

ORIGINAL_URL="${ORIGINAL_URL:-https://github.com/ricorewioriginal-collab/anmacha_cast.git}"
BRANCH=original-update
OUT="${GITHUB_STEP_SUMMARY:-/dev/stdout}"
say() { echo "$*" | tee -a "$OUT"; }

# Zugangsdaten aus dem Checkout gelten für github.com – beim Lesen des Originals nicht mitschicken
git -c "http.https://github.com/.extraheader=" fetch --quiet --no-tags "$ORIGINAL_URL" main
NEW="$(git rev-parse FETCH_HEAD)"

if git merge-base --is-ancestor "$NEW" HEAD; then say "Keine neuen Änderungen beim Original."; exit 0; fi
if ! git merge-base "$NEW" HEAD >/dev/null; then say "::error::Kein gemeinsamer Verlauf mit dem Original."; exit 1; fi

OPEN="$(gh pr list --repo "$GITHUB_REPOSITORY" --head "$BRANCH" --base main --state open --json number --jq '.[0].number // empty')"
if [ -n "$OPEN" ]; then say "Pull Request #$OPEN mit einem früheren Stand ist noch offen – erst übernehmen oder schließen, dann folgt der nächste."; exit 0; fi

COUNT="$(git rev-list --count --no-merges HEAD.."$NEW")"
BODY="$(mktemp)"; ERR="$(mktemp)"
git config user.name 'RadioStation CI'; git config user.email 'actions@users.noreply.github.com'
git switch --quiet -C "$BRANCH"
if git merge --quiet --no-edit -m "Änderungen des Originals übernehmen (${NEW:0:7})" "$NEW" >"$ERR" 2>&1; then
  STATE="Lässt sich ohne Konflikte übernehmen. Bitte trotzdem prüfen und testen."
else
  CONFLICTS="$(git diff --name-only --diff-filter=U)"
  [ -n "$CONFLICTS" ] || { cat "$ERR" >&2; exit 1; }
  git merge --abort
  git reset --quiet --hard "$NEW"   # unveränderter Stand des Originals; GitHub zeigt die Konflikte im Pull Request
  STATE="$(printf '**Konflikte** in diesen Dateien, bitte vor dem Übernehmen lösen:\n\n'; sed 's/^/- `/;s/$/`/' <<<"$CONFLICTS")"
fi

# Betreffzeilen als Code: keine Erwähnungen (@name) und keine Verweise auf fremde Nummern (#12) auslösen
{
  printf '%s\n\n' "$STATE"
  printf 'Bitte mit **Create a merge commit** übernehmen, nicht mit „Squash“ – sonst kommen dieselben Änderungen beim nächsten Mal wieder.\n\n'
  printf '%s neue Änderungen, Stand `%s`:\n\n' "$COUNT" "${NEW:0:7}"
  git log --no-merges --format=%s main.."$NEW" | head -60 | tr -d '`' | sed 's/^/- `/;s/$/`/'
  [ "$COUNT" -le 60 ] || printf '\n… und %s weitere\n' "$((COUNT - 60))"
} >"$BODY"

if ! git push --quiet --force origin "$BRANCH" 2>"$ERR"; then
  cat "$ERR" >&2
  if grep -q 'workflow' "$ERR"; then
    say "::error::Das Original hat GitHub-Abläufe geändert. Dafür braucht es das Secret ORIGINAL_UPDATE_TOKEN (siehe docs/ORIGINAL_UPDATE.md)."
  fi
  exit 1
fi
if ! gh pr create --repo "$GITHUB_REPOSITORY" --base main --head "$BRANCH" --title "Neues vom Original: $COUNT Änderungen" --body-file "$BODY" >"$ERR" 2>&1; then
  cat "$ERR" >&2
  say "::error::Der Branch $BRANCH ist hochgeladen, aber der Pull Request ließ sich nicht anlegen. In den Einstellungen unter Actions → General „Allow GitHub Actions to create and approve pull requests“ einschalten."
  exit 1
fi
say "Pull Request angelegt: $(tail -1 "$ERR")"
