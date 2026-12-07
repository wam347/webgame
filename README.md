# 🏢 Hosting-Tycoon

Ein kleines Browserspiel (ca. 10 Minuten) als Vorschau auf die SchiLF „Webdienste selbst hosten“.
Es ist für Kolleginnen und Kollegen **ohne IT-Vorkenntnisse** gedacht und kann einzeln oder im Team gespielt werden.

Die Spielenden übernehmen die IT der Schule und bringen fünf Dienste online:
Webseite, Umfrage-Tool, Wiki, ein Lernspiel aus Git und Nextcloud.
Jeder Auftrag folgt dem echten Ablauf, im Spiel unter der Domain `jbs-mm.de`:

1. 🏢 **Hetzner** – reicht der Server (RAM) oder muss er vergrößert werden?
2. 🗂️ **Git** – das passende Repository mit dem Bauplan (`docker-compose.yml`) wählen
3. 🎛️ **Portainer** – Stack aus dem Repository deployen
4. 🚪 **Nginx Proxy Manager** – Proxy Host: Subdomain → Container-Port
5. 📖 **DNS** – A-Record: Subdomain → öffentliche Server-IP

Im ersten Auftrag folgt danach noch das Let's-Encrypt-Zertifikat. Das klappt erst, wenn der DNS-Eintrag steht.
In den weiteren Aufträgen holt das Spiel das Zertifikat automatisch.

Dazu kommen ein Server-Tarif mit Arbeitsspeicher und Miete (Tycoon-Teil), Ereignisse zwischen den Aufträgen
(Update, Stromausfall, Datenschutz, Git-Rollback, Firewall, Zertifikat) und ein Glossar mit Alltagsvergleichen.

Reines HTML/CSS/JavaScript, ohne Datenbank und ohne Build-Schritt.

## Deployment mit Portainer

1. Portainer → **Stacks** → **Add stack** → **Repository**
2. Repository-URL: `https://github.com/wam347/webgame`, Referenz: `refs/heads/main`, Compose-Pfad: `docker-compose.yml`
3. Optional: **GitOps updates** aktivieren, damit Änderungen im Repo automatisch übernommen werden
4. **Deploy the stack** – der Container lauscht dann auf Port **8090** des Servers

## DNS

Beim Domain-Anbieter einen A-Record anlegen:

```
webgame.walinski-it.de   A   <öffentliche IP des Hetzner-Servers>
```

## Nginx Proxy Manager

**Proxy Hosts** → **Add Proxy Host**:

| Feld | Wert |
|---|---|
| Domain Names | `webgame.walinski-it.de` |
| Scheme | `http` |
| Forward Hostname / IP | IP des Servers (oder `172.17.0.1`, wenn NPM selbst als Container läuft) |
| Forward Port | `8090` |
| SSL | „Request a new SSL Certificate“, „Force SSL“ |

Alternative: Wenn NPM in einem eigenen Docker-Netzwerk läuft, kann der Container stattdessen diesem Netzwerk beitreten
(`networks:` in `docker-compose.yml`). Dann trägt man als Forward Host `webgame` und als Port `80` ein, und die
Portfreigabe `8090:80` kann entfallen.

## Lokal testen

`index.html` einfach im Browser öffnen, oder:

```
docker compose up --build
```

und `http://localhost:8090` aufrufen.

## Anpassen

Alle Inhalte stehen am Anfang von `game.js`: Spiel-Domain (`DOMAIN`), Adresse des Spiels (`GAME_HOST`), Server-IP (fiktiv), Aufträge (`MISSIONS`),
Ereignisse (`EVENTS`), Glossar (`GLOSSARY`) und Spielzeit (`GAME_SECONDS`).

## Icons

- `icons/apple-touch-icon.png` (180 × 180, zusätzlich `icon-1024.png` in voller Auflösung): wird automatisch verwendet, wenn man das Spiel auf dem iPhone über „Teilen → Zum Home-Bildschirm“ ablegt
- `icons/heimdall.png` (512 × 512, transparenter Hintergrund): für Heimdall, direkt abrufbar unter `https://webgame.walinski-it.de/icons/heimdall.png`
- `icons/*.svg`: Vektorvorlagen zum Weiterbearbeiten
