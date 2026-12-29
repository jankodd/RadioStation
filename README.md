<p align="center"><img src="studio/icons/icon-192.png" width="120" alt="RadioStation"></p>

<h1 align="center">RadioStation</h1>
<p align="center">Moderiertes Webradio für laut.fm: Musik aus dem laut.fm-Bestand, eigene Songs und KI-Moderation.</p>

> **Inoffizieller, geänderter Fork.** Basiert auf AnMaCha Cast – ursprünglich entwickelt von Ricardo Ramon Reimer Wiebe / RicoReWi.
> Based on AnMaCha Cast – originally created by Ricardo Ramon Reimer Wiebe / RicoReWi.
> Das Original liegt unter [ricorewioriginal-collab/anmacha_cast](https://github.com/ricorewioriginal-collab/anmacha_cast). Es gelten [LICENSE](LICENSE) und [BRANDING.md](BRANDING.md).

## Zusätzlich in diesem Fork

- **Moderierte Sendung:** fester Ablauf in eigener laut.fm-Playlist, jede Ansage passt zum nächsten Titel
- **Eigene Songs** als jeder n-te Titel, direkt aus den eigenen laut.fm-Uploads
- **Mehrere Moderatoren** mit eigener Art und Stimme, auch im Gespräch zu zweit
- **Aktuelle Themen** aus eigenen Notizen und Nachrichtenfeeds mit Quellenangabe
- **Freigabe:** Ansagen vorher anhören, ändern oder weglassen

Einrichtung: Studio → „KI-Programmchef“ → „Moderierte Sendung“. Einzelheiten in [docs/AI.md](docs/AI.md). Noch nicht gegen das echte laut.fm geprüft.

Start mit Docker: `docker compose up -d`, danach `http://<server>:8750` öffnen.

---

Ab hier folgt die Beschreibung der Grundlage AnMaCha Cast. Neue Änderungen des Originals lassen sich über [docs/ORIGINAL_UPDATE.md](docs/ORIGINAL_UPDATE.md) übernehmen.

## 🎛️ AnMaCha Cast

AnMaCha Cast ist eine eigenständige Radio-Automation und Live-Broadcast-Plattform. Sie verbindet klassische Radioautomation mit einem modernen Studio, mehreren Sendern, Mediathek, Playlists, Sendeplanung, Streaming, Recorder, externen Providern und dem entstehenden senderübergreifenden **MusicHub**.

> **AnMaCha Cast ist für echte Radio-Workflows gedacht:** vom Live-Studio über automatisiertes Playout bis zur gemeinsamen Medienverwaltung mehrerer Stationen.

### ✨ Kernbereiche

| 🎚️ Studio & Playout | 🎵 Medien & Planung | 📡 Betrieb & Integration |
|---|---|---|
| Live Studio, Queue & Cardwall | Mediathek, Playlists, Smart-Blöcke & Sendeplanung | Streaming & externe Provider (laut.fm, Icecast …) |
| Vier Decks mit Wellenform, Loop und Tempo | Voice Studio: schneiden, entrauschen, aufbereiten | Zusatz-Streams & Ausspielwege |
| 24/7 Automation & Playout | MusicHub & Medienfreigaben | Benutzer, Rollen & Rechte, mehrere Sender |
| Recorder, Mitschnitte & Live-Steuerung | Nextcloud-/Storage-Anbindungen | **Offene REST-API** mit OpenAPI-Spezifikation |
| KI-Werkstatt: Texte, Sprache, Spots, Transkription | Nachrichten, Wetter & Sendungsvorbereitung | Windows, Android, Linux/Server & Docker |

> **KI-Roadmap – fal.ai:** Als optionale Erweiterung der KI-Werkstatt ist eine fal.ai-Anbindung vorgesehen. Sie soll vor allem generative Medienfunktionen wie Bildgenerierung/-bearbeitung, Video, Audio/TTS und perspektivisch 3D bereitstellen bzw. als zusätzlicher Provider/Fallback dienen. Der API-Key soll ausschließlich serverseitig verwaltet werden. Die vorhandene Architektur und bestehende Provider bleiben erhalten; der Hinweis beschreibt eine geplante Integration und behauptet nicht, dass fal.ai bereits implementiert ist.

### 📱 Apps

| App | Was sie kann |
|---|---|
| **Android** | **Go Live** (Push-to-Talk, Mikrofonquelle, vier Decks mit Titelzuordnung, laut.fm-Anmeldung, Nextcloud-Musikpool), **Studio** (Fernsteuerung des Servers) und **Sender-Admin** (laut.fm Radioadmin mobil: Playlists, Titel hochladen und verwalten, Sendeplan, Statistik, Benutzer, Automation) |
| **Windows** | Native Anwendung mit eingebauter Engine **oder** Verbindung zu entfernten Servern (Kopplungscode): Studio mit Decks und Warteschlange, Mediathek, Playlists, Planung & Aufnahme, Ausgänge & Quellen, Einstellungen, Podcast, Statistik, Hörer, KI, laut.fm, Server & Geräte und System – ohne Server nutzbar, Installer oder portabel |
| **Browser** | Das komplette Studio unter jeder Server-Adresse, auch als installierbare Web-App |

### 🎙️ Podcast mit echtem öffentlichem Link

Mitschnitte werden zu Episoden mit eigenem RSS-Feed. Damit Apple Podcasts, Spotify & Co. den Feed abrufen können, gibt es zwei kostenlose Wege:
eine **öffentliche Adresse** für den eigenen Server (z. B. per Tailscale Funnel oder Cloudflare Tunnel, mit Erreichbarkeitsprüfung) oder der
**Upload zu Buzzsprout bzw. Podbean**. Details: [docs/PODCAST_HOSTING.md](docs/PODCAST_HOSTING.md).

### 🔌 Offene API

Alles, was Studio und Apps können, steht auch per **REST-API** zur Verfügung – über 330 Endpunkte in 20 Bereichen, mit Rechten je Schlüssel.
Die [**API-Referenz**](docs/API-REFERENCE.md) und die [**OpenAPI-Spezifikation**](docs/openapi.json) werden aus dem Code erzeugt und von Tests geprüft;
auf jedem Server gibt es zusätzlich die interaktive Dokumentation unter `/api-docs.html` und die Spezifikation unter `/api/v1/openapi.json`.
Einstieg, Anmeldung, Rechte, App-Kopplung und Beispiele: [docs/API.md](docs/API.md).

---

## 📸 Oberfläche & Screenshots

<p align="center"><strong>AnMaCha Cast in Bewegung</strong><br><sub>Die Vorschau wird vom bestehenden Screenshot-Workflow aktualisiert. Für Details einfach ein Bild anklicken.</sub></p>
<p align="center"><a href="docs/screenshots/slideshow.gif"><img src="docs/screenshots/slideshow.gif" width="720" alt="AnMaCha Cast UI Vorschau"></a></p>

<table><tr><td align="center" width="33%"><a href="docs/screenshots/view-dashboard.png"><img src="docs/screenshots/view-dashboard.png" width="250" alt="AnMaCha Cast Dashboard"></a><br><strong>🏠 Dashboard</strong></td><td align="center" width="33%"><a href="docs/screenshots/view-studio.png"><img src="docs/screenshots/view-studio.png" width="250" alt="AnMaCha Cast Studio"></a><br><strong>🎚️ Studio</strong></td><td align="center" width="33%"><a href="docs/screenshots/view-mediathek.png"><img src="docs/screenshots/view-mediathek.png" width="250" alt="AnMaCha Cast Mediathek"></a><br><strong>🎵 Mediathek</strong></td></tr></table>

<details><summary><strong>🖼️ Weitere Screenshots anzeigen</strong></summary><br><table><tr><td align="center"><a href="docs/screenshots/view-planning.png"><img src="docs/screenshots/view-planning.png" width="220" alt="Sendeplanung"></a><br>Sendeplanung</td><td align="center"><a href="docs/screenshots/view-playlists.png"><img src="docs/screenshots/view-playlists.png" width="220" alt="Playlists"></a><br>Playlists</td><td align="center"><a href="docs/screenshots/view-recorder.png"><img src="docs/screenshots/view-recorder.png" width="220" alt="Recorder"></a><br>Recorder</td></tr><tr><td align="center"><a href="docs/screenshots/view-nextcloud.png"><img src="docs/screenshots/view-nextcloud.png" width="220" alt="Nextcloud"></a><br>Nextcloud</td><td align="center"><a href="docs/screenshots/view-users.png"><img src="docs/screenshots/view-users.png" width="220" alt="Benutzer"></a><br>Benutzer & Rechte</td><td align="center"><a href="docs/screenshots/handy-sender.png"><img src="docs/screenshots/handy-sender.png" width="220" alt="Mobile Ansicht"></a><br>Mobile Ansicht</td></tr></table></details>

<p align="center"><a href="docs/screenshots/"><strong>Alle Screenshot-Dateien →</strong></a></p>

---

## ⬇️ Herunterladen

Die Links zeigen auf die Releases dieses Repositorys und funktionieren erst, wenn hier ein Release veröffentlicht ist.

<p align="center"><a href="https://github.com/jankodd/RadioStation/releases/latest"><img src="assets/readme/status/version.svg" height="64" alt="Aktuelles AnMaCha-Cast-Release"></a></p>
<p align="center"><a href="CHANGELOG.md"><strong>📝 Changelog & Versionsvergleich</strong></a> · <a href="https://github.com/jankodd/RadioStation/releases"><strong>📦 Alle Releases</strong></a></p>

<p align="center"><a href="https://github.com/jankodd/RadioStation/releases/latest/download/AnMaCha-Cast-Setup.exe"><img src="assets/readme/downloads/windows-installer.svg" width="270" alt="Windows Installer"></a><a href="https://github.com/jankodd/RadioStation/releases/latest/download/AnMaCha-Cast-Windows-Portable.zip"><img src="assets/readme/downloads/windows-portable.svg" width="270" alt="Windows Portable"></a></p>
<p align="center"><a href="https://github.com/jankodd/RadioStation/releases/latest/download/AnMaCha-Cast-Android.apk"><img src="assets/readme/downloads/android.svg" width="270" alt="Android APK"></a><a href="https://github.com/jankodd/RadioStation/releases/latest/download/AnMaCha-Cast-Linux.deb"><img src="assets/readme/downloads/linux.svg" width="270" alt="Linux DEB"></a></p>

---

## 📝 Versionshistorie & Änderungen

AnMaCha Cast führt ein **automatisch gepflegtes Changelog**. Bei neuen offiziellen Veröffentlichungen werden Release, Datum und der Vergleich zur vorherigen Version ergänzt. So lässt sich nachvollziehen, was sich zwischen zwei veröffentlichten AnMaCha-Cast-Versionen geändert hat.

<p align="center"><a href="CHANGELOG.md"><strong>📝 Vollständigen Changelog öffnen →</strong></a><br><a href="https://github.com/jankodd/RadioStation/releases/latest"><strong>🚀 Aktuelle Release Notes öffnen →</strong></a></p>

---

## 📊 Projektstand

AnMaCha Cast befindet sich in aktiver Entwicklung. Funktionen, Oberfläche, Plattformpakete und Dokumentation werden laufend erweitert und getestet.

- **Status:** Version 0.6 „Andromeda“ – erste offizielle Version mit KI-Programmchef für laut.fm, Hörer-Funktionen, Studiomail und Widgets
- **Build:** GitHub Actions
- **Release:** [immer die aktuelle veröffentlichte Version](https://github.com/jankodd/RadioStation/releases/latest)
- **Änderungen:** [automatisch gepflegter Changelog](CHANGELOG.md)
- **Plattformen:** Windows · Android · Linux/Server · Docker

---

## 🧑‍💻 Entwickeln & Mitwirken

AnMaCha Cast kann von Entwicklern geklont und in einer eigenen Entwicklungsumgebung weiterentwickelt werden. Änderungen sollen nachvollziehbar, testbar und sicher bleiben. Vor einer offiziellen Übernahme oder Veröffentlichung werden Anpassungen geprüft und freigegeben.

Bitte vor Beiträgen **[CONTRIBUTING.md](CONTRIBUTING.md)** lesen. Für KI-unterstützte Entwicklung gelten zusätzlich die Hinweise in **[AI_HANDOVER.md](AI_HANDOVER.md)**: KI-generierte bzw. wesentlich KI-unterstützte Änderungen transparent kennzeichnen, Funktionen menschlich prüfen, Bugs beheben und Sicherheitslücken nicht ungeprüft übernehmen.

---

## 📚 Dokumentation

- **[CHANGELOG.md](CHANGELOG.md)** – Versionshistorie und Vergleich veröffentlichter Versionen
- **[API-Einstieg](docs/API.md)** · **[API-Referenz](docs/API-REFERENCE.md)** · **[OpenAPI](docs/openapi.json)** – REST-API für eigene Werkzeuge und Apps
- **[Podcast veröffentlichen](docs/PODCAST_HOSTING.md)** – öffentliche Adresse oder kostenloser Hoster
- **[Brücken & Webhooks](docs/BRIDGE.md)** – Icecast, AzuraCast, laut.fm
- **[Installation](docs/INSTALLATION.md)** – Installation und Plattformhinweise
- **[Docker](docs/DOCKER.md)** – Server-/Containerbetrieb
- **[CONTRIBUTING.md](CONTRIBUTING.md)** – Regeln für Beiträge und Freigaben
- **[AI_HANDOVER.md](AI_HANDOVER.md)** – Empfehlungen für KI-unterstützte Entwicklung

---

## ⚖️ Lizenz & kommerzielle Nutzung

Die normale AnMaCha-Cast-Version soll kostenlos nutzbar bleiben. Der Quellcode ist verfügbar, aber AnMaCha Cast ist **nicht als klassische Open-Source-Lizenz zur uneingeschränkten kommerziellen Weiterverwertung gedacht**. Maßgeblich sind ausschließlich die Bedingungen in **[LICENSE](LICENSE)**.

Wer AnMaCha Cast oder einen Fork kommerziell hosten, als kostenpflichtigen Dienst oder als eigenes Abomodell anbieten möchte, muss die dort beschriebenen Lizenzbedingungen beachten und gegebenenfalls eine kommerzielle Vereinbarung abschließen.

---

---

<p align="center"><strong>AnMaCha Cast</strong><br>Dein Radio. Dein Studio. AnMaCha Cast.</p>
