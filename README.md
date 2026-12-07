# 🏢 Hosting-Tycoon

Ein kleines Browserspiel (ca. 10 Minuten) als Vorschau auf die SchiLF „Webdienste selbst hosten“.
Es ist für Kolleginnen und Kollegen **ohne IT-Vorkenntnisse** gedacht und kann einzeln oder im Team gespielt werden.

Die Spielenden übernehmen die IT der Schule und bringen fünf Dienste online:
Webseite, Umfrage-Tool, Wiki, ein Lernspiel aus Git und Nextcloud.
Jeder Auftrag hat vier Schritte, also genau den echten Ablauf:

1. 📦 **Container in Portainer starten** (ein Dienst auch direkt aus Git)
2. 📖 **DNS-Eintrag** (Subdomain → öffentliche Server-IP)
3. 🚪 **Proxy Host im Nginx Proxy Manager** (Subdomain → Container-Port)
4. 🔒 **Let's-Encrypt-Zertifikat**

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

Alle Inhalte stehen am Anfang von `game.js`: Domain, Server-IP (fiktiv), Aufträge (`MISSIONS`),
Ereignisse (`EVENTS`), Glossar (`GLOSSARY`) und Spielzeit (`GAME_SECONDS`).
