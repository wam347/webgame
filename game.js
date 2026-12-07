/* Hosting-Tycoon – ein kleines Lernspiel zum Selbst-Hosten von Webdiensten
   Server (Hetzner) · Portainer · Git · Nginx Proxy Manager · DNS · SSL */
'use strict';

// ---------------------------------------------------------------------------
// Spieldaten
// ---------------------------------------------------------------------------

const DOMAIN = 'jbs-mm.de';
const GAME_HOST = 'webgame.walinski-it.de'; // wo dieses Spiel selbst läuft
const SERVER_IP = '95.217.42.17';
const GAME_SECONDS = 10 * 60;
const SYSTEM_RAM = 0.5; // Portainer + Nginx Proxy Manager
const INCOME_PER_SERVICE = 3;

const TIERS = [
  { id: 'S', name: 'Klein', ram: 2, price: 4, desc: 'Reicht für ein paar kleine Dienste.' },
  { id: 'M', name: 'Mittel', ram: 4, price: 8, desc: 'Genug Platz für mehrere Dienste.' },
  { id: 'L', name: 'Groß', ram: 8, price: 16, desc: 'Viel Luft nach oben, aber teuer.' },
];

const MISSIONS = [
  {
    title: 'Webseite für den Förderverein',
    who: 'Frau Berger, Vorsitzende des Fördervereins',
    text: '„Wir brauchen eine einfache Webseite mit unseren Terminen und einem Spendenaufruf.“',
    app: { name: 'Webseite', icon: '🌍', repo: 'github.com/jbs-mm/foerderverein-webseite', desc: 'Bauplan: kleiner Webserver (nginx) mit den Seiten', port: 80, ram: 0.25 },
    sub: 'foerderverein',
    reward: { score: 20, budget: 5 },
  },
  {
    title: 'Terminumfrage fürs Kollegium',
    who: 'Herr Demir, Personalrat',
    text: '„Ich will den Termin für die Weihnachtsfeier abstimmen lassen, ohne dass die Daten bei einem fremden Anbieter landen.“',
    app: { name: 'Umfrage-Tool', icon: '📊', repo: 'github.com/jbs-mm/umfrage', desc: 'Bauplan: LimeSurvey für Umfragen und Abstimmungen', port: 8080, ram: 0.5 },
    sub: 'umfrage',
    reward: { score: 20, budget: 5 },
  },
  {
    title: 'Wiki für die Fachschaft',
    who: 'Fachschaft Informatik',
    text: '„Unsere Anleitungen liegen in zwanzig verschiedenen Ordnern. Wir wollen ein gemeinsames Wiki.“',
    app: { name: 'Wiki', icon: '📚', repo: 'github.com/jbs-mm/fachschaft-wiki', desc: 'Bauplan: Wiki.js als gemeinsames Nachschlagewerk', port: 3000, ram: 0.75 },
    sub: 'wiki',
    reward: { score: 25, budget: 6 },
  },
  {
    title: 'Ein selbst gebautes Lernspiel',
    who: 'Ein Kollege aus der IT-Abteilung',
    text: '„Ich habe ein Lernspiel programmiert. Der Code liegt auf GitHub – kannst du es für meine Klasse online bringen?“',
    app: { name: 'Lernspiel', icon: '🎮', repo: 'github.com/kollege/lernspiel', desc: 'Bauplan: der selbst programmierte Code des Kollegen', port: 8090, ram: 0.25 },
    sub: 'spiel',
    reward: { score: 25, budget: 6 },
  },
  {
    title: 'Eigene Dateiablage (Cloud)',
    who: 'Die Schulleitung',
    text: '„Arbeitsblätter sollen datenschutzfreundlich geteilt werden – wie eine eigene kleine Dropbox.“',
    app: { name: 'Nextcloud', icon: '☁️', repo: 'github.com/jbs-mm/nextcloud', desc: 'Bauplan: Nextcloud zum Teilen von Dateien', port: 8081, ram: 1.5 },
    sub: 'cloud',
    reward: { score: 30, budget: 8 },
  },
];

// Nach welcher Mission (Index) ein Ereignis kommt
const EVENT_AFTER = [0, 2, 3];

const EVENTS = [
  {
    icon: '🔄', title: 'Ein Update ist da',
    text: 'Für eines eurer Programme gibt es ein Sicherheits-Update. Was tut ihr?',
    options: [
      { label: 'In Portainer den Dienst neu laden („Pull and redeploy“)', ok: true, explain: 'Genau. Portainer holt die neue Version und startet den Container neu – in wenigen Sekunden.' },
      { label: 'Einen neuen Server mieten und alles neu aufbauen', explain: 'Viel zu aufwendig. Container lassen sich einzeln aktualisieren.' },
      { label: 'Nichts – es läuft doch', explain: 'Gefährlich: Sicherheitslücken bleiben offen. Updates gehören zum Betrieb dazu.' },
    ],
  },
  {
    icon: '⚡', title: 'Stromausfall im Schulhaus',
    text: 'Im Schulgebäude fällt für zwei Stunden der Strom aus. Was passiert mit euren Diensten?',
    options: [
      { label: 'Sie laufen weiter – der Server steht im Rechenzentrum', ok: true, explain: 'Richtig. Der Server ist bei Hetzner gemietet, mit eigener Notstromversorgung. Die Schule ist nur „Besucher“.' },
      { label: 'Alles ist offline, bis der Strom wieder da ist', explain: 'Das wäre so, wenn der Server im Keller der Schule stünde. Er steht aber im Rechenzentrum.' },
      { label: 'Nur die Webseite läuft weiter', explain: 'Alle Dienste laufen auf demselben Server im Rechenzentrum – also laufen alle weiter.' },
    ],
  },
  {
    icon: '🔐', title: 'Die Schulleitung fragt nach',
    text: '„Wo liegen eigentlich unsere Daten?“',
    options: [
      { label: 'Auf unserem gemieteten Server in einem EU-Rechenzentrum – wir haben die Kontrolle', ok: true, explain: 'Genau das ist der große Vorteil vom Selbst-Hosten: Ihr wisst, wo die Daten liegen, und niemand wertet sie aus.' },
      { label: 'Bei Portainer', explain: 'Portainer ist nur die „Fernbedienung“ für die Container. Die Daten liegen auf eurem Server.' },
      { label: 'Im DNS', explain: 'Das DNS ist nur das Telefonbuch – dort steht nur, unter welcher Adresse der Server erreichbar ist.' },
    ],
  },
  {
    icon: '💥', title: 'Etwas ist kaputt',
    text: 'Jemand hat an der Konfiguration des Lernspiels herumgespielt. Jetzt startet es nicht mehr.',
    options: [
      { label: 'In Git die letzte funktionierende Version zurückholen und neu deployen', ok: true, explain: 'Richtig. Git merkt sich jede Änderung – wie ein „Rückgängig“-Knopf für das ganze Projekt.' },
      { label: 'Den Server löschen und von vorne anfangen', explain: 'Damit wären auch alle anderen Dienste weg. Git kann die alte Version einfach wiederherstellen.' },
      { label: 'Den Kollegen fragen, was er genau geändert hat', explain: 'Nett gemeint, aber Git weiß es genauer – dort ist jede Änderung mit Datum und Namen gespeichert.' },
    ],
  },
  {
    icon: '🕵️', title: 'Seltsame Besucher',
    text: 'Im Protokoll seht ihr tausende Anmeldeversuche von fremden Rechnern aus aller Welt.',
    options: [
      { label: 'Firewall: nur die nötigen Türen (Port 80 und 443) öffnen, die Verwaltung nicht öffentlich machen', ok: true, explain: 'Richtig. Das ist im Internet leider normal. Wer nur die nötigen Türen offen lässt, ist gut geschützt.' },
      { label: 'Den Server ausschalten', explain: 'Dann ist er sicher – aber auch nutzlos. Besser: unnötige Türen schließen.' },
      { label: 'Ignorieren', explain: 'Die Versuche hören nicht auf. Eine Firewall und sichere Passwörter sind Pflicht.' },
    ],
  },
  {
    icon: '📜', title: 'Das Zertifikat läuft ab',
    text: 'Eine Mail: „Ihr SSL-Zertifikat läuft in 30 Tagen ab.“',
    options: [
      { label: 'Nichts tun – der Proxy Manager erneuert Let’s-Encrypt-Zertifikate automatisch', ok: true, explain: 'Genau. Let’s-Encrypt-Zertifikate gelten 90 Tage, der Nginx Proxy Manager verlängert sie selbstständig.' },
      { label: 'Ein teures Zertifikat kaufen', explain: 'Nicht nötig – Let’s Encrypt ist kostenlos und wird von allen Browsern akzeptiert.' },
      { label: 'Die Verschlüsselung abschalten', explain: 'Dann zeigt der Browser „Nicht sicher“ und Passwörter wären mitlesbar.' },
    ],
  },
];

const GLOSSARY = [
  ['🏢 Server (Hetzner)', 'Ein Computer in einem Rechenzentrum, der rund um die Uhr läuft. Man mietet ihn monatlich.', 'Wie eine gemietete Wohnung, in die eure Dienste einziehen.'],
  ['🔢 IP-Adresse', 'Die Nummer, unter der ein Computer im Internet erreichbar ist, z. B. ' + SERVER_IP + '.', 'Wie die Telefonnummer des Servers.'],
  ['📖 DNS', 'Übersetzt Namen wie wiki.' + DOMAIN + ' in die IP-Adresse des Servers.', 'Das Telefonbuch des Internets.'],
  ['🏷️ Domain / Subdomain', DOMAIN + ' ist die Domain. wiki.' + DOMAIN + ' ist eine Subdomain – beliebig viele sind möglich.', 'Hausname und Wohnungsnummern im selben Haus.'],
  ['📦 Docker-Container', 'Ein fertig verpacktes Programm mit allem, was es braucht. Startet überall gleich.', 'Wie ein Fertighaus-Modul: anliefern, aufstellen, läuft.'],
  ['🎛️ Portainer', 'Eine Weboberfläche, mit der man Container startet, stoppt und aktualisiert – ohne Kommandozeile.', 'Die Fernbedienung bzw. Hausverwaltung.'],
  ['🗂️ Git / GitHub', 'Speichert Code mit allen Änderungen. Portainer kann Dienste direkt aus Git starten.', 'Ein Bauplan-Archiv mit „Rückgängig“-Knopf.'],
  ['🚪 Nginx Proxy Manager', 'Nimmt alle Anfragen entgegen und leitet sie je nach Subdomain an den richtigen Container weiter.', 'Der Pförtner am Empfang, der Besucher ins richtige Zimmer bringt.'],
  ['🚪 Port', 'Eine Nummer für die „Tür“, an der ein Programm auf dem Server lauscht, z. B. 80 oder 8080.', 'Die Zimmernummer im Haus.'],
  ['🔒 SSL / Let’s Encrypt', 'Verschlüsselt die Verbindung (https, Schloss im Browser). Let’s Encrypt stellt Zertifikate kostenlos aus.', 'Ein versiegelter Briefumschlag statt einer Postkarte.'],
  ['🧠 RAM', 'Arbeitsspeicher. Jeder laufende Dienst braucht etwas davon. Ist er voll, braucht man einen größeren Server.', 'Die Wohnfläche: Jeder Mitbewohner braucht Platz.'],
];

// Reihenfolge wie in echt: Hetzner → Git → Portainer → Nginx Proxy Manager → DNS
// (das SSL-Zertifikat wird nur im ersten Auftrag abgefragt, danach automatisch geholt)
function stepOrder() {
  const base = ['hetzner', 'git', 'portainer', 'proxy', 'dns'];
  return S.missionIdx === 0 ? base.concat('ssl') : base;
}

const TEAM_TIPS = {
  hetzner: 'Teamfrage: Was passiert, wenn in einer Wohnung zu viele Leute wohnen? Und auf einem Server?',
  git: 'Teamfrage: Warum ist es praktisch, wenn der „Bauplan“ eines Dienstes zentral in Git liegt?',
  portainer: 'Teamfrage: Wer erklärt den anderen in einem Satz, was ein Container ist? (Tipp: 📘 oben rechts)',
  dns: 'Teamfrage: Woher weiß euer Browser, wo eine Webseite „wohnt“? Erst besprechen, dann klicken.',
  proxy: 'Teamfrage: Warum braucht man einen „Pförtner“, wenn mehrere Dienste auf einem Server laufen?',
  ssl: 'Teamfrage: Woran erkennt ihr im Browser, dass eine Seite verschlüsselt ist?',
};

// ---------------------------------------------------------------------------
// Zustand
// ---------------------------------------------------------------------------

let S = null;
let timerId = null;

function newState(mode, teamName) {
  return {
    mode, teamName,
    budget: 20,
    score: 0,
    month: 1,
    timeLeft: GAME_SECONDS,
    tier: null,
    services: [],          // { name, icon, sub, ram, live }
    missionIdx: 0,
    stepIdx: 0,
    stepWrong: false,
    answered: null,        // { idx, ok, explain }
    events: shuffle(EVENTS.slice()).slice(0, EVENT_AFTER.length),
    eventCount: 0,
    log: [],
    view: 'pickServer',
    mistakes: 0,
    correct: 0,
  };
}

// ---------------------------------------------------------------------------
// Hilfsfunktionen
// ---------------------------------------------------------------------------

const $ = (sel) => document.querySelector(sel);
const app = () => $('#app');

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function fmtRam(gb) { return (Math.round(gb * 100) / 100).toString().replace('.', ',') + ' GB'; }
function fmtTime(s) { const m = Math.floor(s / 60); const r = s % 60; return m + ':' + String(r).padStart(2, '0'); }

function ramUsed() { return SYSTEM_RAM + S.services.reduce((sum, x) => sum + x.ram, 0); }
function tier() { return TIERS.find((t) => t.id === S.tier); }
function mission() { return MISSIONS[S.missionIdx]; }
function fqdn(m) { return m.sub + '.' + DOMAIN; }

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.remove('hidden');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.add('hidden'), 2600);
}

function addLog(msg) {
  S.log.unshift('Monat ' + S.month + ': ' + msg);
  if (S.log.length > 30) S.log.pop();
}

function updateTopbar() {
  $('#s-budget').textContent = S.budget;
  $('#s-score').textContent = S.score;
  $('#s-month').textContent = S.month;
  $('#s-time').textContent = fmtTime(S.timeLeft);
}

function startTimer() {
  clearInterval(timerId);
  timerId = setInterval(() => {
    S.timeLeft--;
    updateTopbar();
    if (S.timeLeft <= 0) {
      clearInterval(timerId);
      S.view = 'end';
      S.timeUp = true;
      render();
    }
  }, 1000);
}

// ---------------------------------------------------------------------------
// Schritte einer Mission
// ---------------------------------------------------------------------------

function buildStep(type, m) {
  const first = S.missionIdx === 0;
  const others = MISSIONS.filter((x) => x !== m);

  if (type === 'hetzner') {
    const free = tier().ram - ramUsed();
    const fits = free >= m.app.ram;
    const info = '„' + m.app.name + '“ braucht ' + fmtRam(m.app.ram) + ', frei sind ' + fmtRam(free) + '.';
    return {
      node: 'hetzner', fits,
      q: '🏢 Hetzner: Hat euer Server genug Platz für „' + m.app.name + '“?',
      hint: info + ' Den Arbeitsspeicher seht ihr auch rechts beim Server.',
      analogy: first ? 'Vergleich: Der Server ist eine gemietete Wohnung, der Arbeitsspeicher (RAM) die Wohnfläche. Jeder Dienst braucht etwas Platz.' : null,
      options: [
        { label: 'Passt – der Server reicht', sub: 'nichts ändern', ok: fits,
          explain: fits ? 'Richtig! ' + info + ' Auf einem Server können viele Dienste nebeneinander laufen.'
                        : 'Leider nein: ' + info + ' Der Dienst würde gar nicht erst starten oder ständig abstürzen.' },
        { label: 'Server bei Hetzner vergrößern', sub: 'mehr RAM, höhere Miete', ok: !fits,
          explain: !fits ? 'Richtig! ' + info + ' Bei Hetzner geht das mit wenigen Klicks – eure Dienste bleiben erhalten. Wählt gleich die neue Größe.'
                         : 'Nicht nötig – ' + info + ' Das würde nur die Miete erhöhen.' },
        { label: 'Einen zweiten Server mieten', sub: 'für jeden Dienst ein eigener Server',
          explain: 'Das geht, ist aber teurer und doppelte Arbeit (zweites Portainer, zweiter Proxy). Auf einem Server laufen viele Container nebeneinander.' },
      ],
    };
  }

  if (type === 'git') {
    const distract = shuffle(others.slice()).slice(0, 2).map((x) => ({
      label: x.app.repo, sub: x.app.desc,
      explain: 'Das ist der Bauplan für „' + x.app.name + '“ – bestellt war aber „' + m.app.name + '“.',
    }));
    return {
      node: 'git',
      q: '🗂️ Git: Wo liegt der Bauplan für „' + m.app.name + '“?',
      hint: 'In einem Git-Repository liegt eine Datei (docker-compose.yml), die genau beschreibt, wie der Dienst gebaut und gestartet wird.',
      analogy: first ? 'Vergleich: Git ist ein Bauplan-Archiv mit „Rückgängig“-Knopf – jede Änderung wird mit Datum und Namen gespeichert.' : null,
      options: shuffle([
        { label: m.app.repo, sub: m.app.desc, ok: true,
          explain: 'Richtig! Dieses Repository enthält den Bauplan. Wird er später geändert, kann Portainer die neue Version mit einem Klick holen.' },
        ...distract,
      ]),
    };
  }

  if (type === 'portainer') {
    return {
      node: 'portainer',
      q: '🎛️ Portainer: Wie bringt ihr den Bauplan auf den Server?',
      hint: 'Portainer ist eine Weboberfläche auf eurem Server, mit der man Container startet – ganz ohne Kommandozeile.',
      analogy: first ? 'Vergleich: Ein Container ist wie ein Fertighaus-Modul. Portainer ist der Kran, der es nach Bauplan aufstellt.' : null,
      options: shuffle([
        { label: 'Stack anlegen → „Repository“ → ' + m.app.repo + ' → Deploy', sub: 'Portainer holt den Bauplan direkt aus Git', ok: true,
          explain: 'Richtig! Portainer lädt den Bauplan aus Git, baut den Container und startet ihn. Laut Bauplan lauscht „' + m.app.name + '“ auf Port ' + m.app.port + ' – das braucht ihr gleich.' },
        { label: 'Dateien auf einen USB-Stick kopieren und ins Rechenzentrum fahren', sub: 'ganz klassisch',
          explain: 'Der Server steht bei Hetzner im Rechenzentrum – da kommt niemand mit dem USB-Stick hin. Alles geht über das Internet.' },
        { label: 'Das Programm auf dem eigenen Laptop installieren', sub: 'geht am schnellsten',
          explain: 'Dann läuft es nur, solange euer Laptop an ist – und nur in eurem Netz. Der Dienst soll aber rund um die Uhr auf dem Server laufen.' },
      ]),
    };
  }

  if (type === 'dns') {
    return {
      node: 'dns',
      q: '📖 Wohin soll ' + fqdn(m) + ' zeigen?',
      hint: 'Ihr legt beim Domain-Anbieter einen DNS-Eintrag (A-Record) an. Euer Server hat die öffentliche IP ' + SERVER_IP + '.',
      analogy: first ? 'Vergleich: DNS ist das Telefonbuch des Internets – es übersetzt Namen in Nummern.' : null,
      options: shuffle([
        { label: fqdn(m) + ' → ' + SERVER_IP, sub: 'öffentliche IP eures Hetzner-Servers', ok: true,
          explain: 'Richtig! Jetzt findet jeder Browser auf der Welt euren Server. Es dauert meist ein paar Minuten, bis sich der Eintrag herumgesprochen hat.' },
        { label: fqdn(m) + ' → 192.168.178.20', sub: 'IP aus dem eigenen WLAN zu Hause',
          explain: 'Das ist eine private Adresse aus einem Heimnetz – von außerhalb ist sie nicht erreichbar. Jeder Router zu Hause benutzt solche Adressen.' },
        { label: fqdn(m) + ' → 127.0.0.1', sub: '„localhost“',
          explain: '127.0.0.1 bedeutet immer „dieser Computer hier“. Jeder Besucher würde auf seinem eigenen Rechner landen.' },
      ]),
    };
  }

  if (type === 'proxy') {
    const wrong = [22, 443, 3306].filter((p) => p !== m.app.port).slice(0, 2);
    const portInfo = { 22: 'SSH – die Wartungstür für Admins', 443: 'die Eingangstür des Proxys selbst (https)', 3306: 'Datenbank-Port' };
    return {
      node: 'proxy',
      q: '🚪 Proxy Host anlegen: Zu welchem Port soll der Nginx Proxy Manager ' + fqdn(m) + ' weiterleiten?',
      hint: 'Alle Besucher kommen am Proxy an. Er muss wissen, hinter welcher „Tür“ der Container „' + m.app.name + '“ wartet.',
      analogy: first ? 'Vergleich: Der Proxy ist der Pförtner am Empfang. Der Port ist die Zimmernummer.' : null,
      options: shuffle([
        { label: 'Port ' + m.app.port, sub: 'laut Anleitung von „' + m.app.name + '“', ok: true,
          explain: 'Richtig! Der Pförtner schickt alle Besucher von ' + fqdn(m) + ' jetzt an Port ' + m.app.port + '.' },
        ...wrong.map((p) => ({ label: 'Port ' + p, sub: portInfo[p],
          explain: 'Port ' + p + ' ist ' + portInfo[p] + '. Dort wartet „' + m.app.name + '“ nicht – der Container lauscht auf Port ' + m.app.port + '.' })),
      ]),
    };
  }

  // ssl
  return {
    node: 'ssl',
    q: '🔒 Und die Verschlüsselung?',
    hint: 'Zurück im Nginx Proxy Manager, Reiter „SSL“. Das klappt erst jetzt, weil Let’s Encrypt über den DNS-Eintrag prüft, dass die Subdomain wirklich zu eurem Server gehört.',
    analogy: first ? 'Vergleich: Ohne SSL ist eine Webseite wie eine Postkarte – jeder unterwegs kann mitlesen.' : null,
    options: shuffle([
      { label: 'Let’s-Encrypt-Zertifikat anfordern', sub: 'kostenlos, mit einem Klick', ok: true,
        explain: 'Richtig! Das Schloss im Browser erscheint, und das Zertifikat wird automatisch verlängert. Ab dem nächsten Auftrag erledigen wir diesen Klick automatisch.' },
      { label: 'Ohne Zertifikat – http reicht', sub: 'spart einen Klick',
        explain: 'Der Browser zeigt dann „Nicht sicher“, und Passwörter wären mitlesbar.' },
      { label: 'Ein selbst gebasteltes Zertifikat', sub: 'selbst unterschrieben',
        explain: 'Das kennt kein Browser – Besucher sehen eine große rote Warnseite.' },
    ]),
  };
}

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------

function render() {
  const inGame = S && S.view !== 'start';
  $('#topbar').classList.toggle('hidden', !inGame);
  if (inGame) updateTopbar();

  const v = S ? S.view : 'start';
  const key = S ? v + S.missionIdx + '-' + S.stepIdx : 'start';
  if (key !== render.lastKey) { window.scrollTo(0, 0); render.lastKey = key; }
  if (v === 'start') return renderStart();
  if (v === 'pickServer') return renderPickServer(false);
  if (v === 'shop') return renderPickServer(true);
  if (v === 'mission') return renderMission();
  if (v === 'done') return renderDone();
  if (v === 'event') return renderEvent();
  if (v === 'end') return renderEnd();
}

function buildChainHtml(doneNodes, active) {
  const nodes = [
    ['hetzner', '🏢', 'Hetzner<br>(Server)'],
    ['git', '🗂️', 'Git<br>(Bauplan)'],
    ['portainer', '🎛️', 'Portainer<br>(Container)'],
    ['proxy', '🚪', 'Nginx Proxy<br>Manager'],
    ['dns', '📖', 'DNS<br>(Adresse)'],
  ];
  return '<div class="chain">' + nodes.map(([id, ico, label], i) => {
    let cls = 'node';
    if (doneNodes.includes(id)) cls += ' done';
    if (active === id || (active === 'ssl' && id === 'proxy')) cls += ' active';
    const lock = id === 'proxy' && (doneNodes.includes('ssl') || active === 'ssl') ? ' 🔒' : '';
    return (i ? '<span class="arrow">➜</span>' : '') +
      '<div class="' + cls + '" data-node="' + id + '"><span class="ico">' + ico + lock + '</span>' + label + '</div>';
  }).join('') + '</div>';
}

function chainHtml(doneNodes, active) {
  const nodes = [
    ['browser', '💻', 'Browser'],
    ['dns', '📖', 'DNS'],
    ['server', '🏢', 'Server<br>(Hetzner)'],
    ['proxy', '🚪', 'Proxy<br>(NPM)'],
    ['container', '📦', 'Container<br>(Portainer)'],
  ];
  return '<div class="chain">' + nodes.map(([id, ico, label], i) => {
    let cls = 'node';
    if (doneNodes.includes(id)) cls += ' done';
    if (active === id) cls += ' active';
    const lock = id === 'browser' && doneNodes.includes('ssl') ? ' 🔒' : '';
    return (i ? '<span class="arrow">➜</span>' : '') +
      '<div class="' + cls + '" data-node="' + id + '"><span class="ico">' + ico + lock + '</span>' + label + '</div>';
  }).join('') + '</div>';
}

function renderStart() {
  $('#topbar').classList.add('hidden');
  app().innerHTML = `
    <div class="card start">
      <div style="font-size:4rem">🏢🚀</div>
      <h1>Hosting-Tycoon</h1>
      <p class="lead">Ihr seid ab heute die IT-Abteilung der Schule. Das Kollegium wünscht sich eigene Webdienste –
      datenschutzfreundlich und selbst betrieben. Mietet einen Server, startet Dienste und bringt sie unter
      <b>*.${DOMAIN}</b> online.</p>
      ${buildChainHtml([], null)}
      <p class="muted">Diese fünf Stationen durchlauft ihr bei jedem Auftrag – genau wie in echt. Keine Vorkenntnisse nötig, alle Begriffe werden erklärt.</p>
      <div class="mode-pick">
        <button class="ghost active" data-mode="solo">🙋 Einzeln spielen</button>
        <button class="ghost" data-mode="team">👥 Im Team spielen</button>
      </div>
      <div id="team-name" class="hidden" style="margin-bottom:1rem">
        <input type="text" id="team-input" maxlength="30" placeholder="Teamname, z. B. Die Serverflüsterer">
      </div>
      <button id="btn-start" style="font-size:1.2rem">Los geht’s ▶</button>
      <p class="muted mt">⏱️ ca. 10 Minuten · 5 Aufträge · 📘 Erklärungen jederzeit oben rechts</p>
    </div>`;

  let mode = 'solo';
  app().querySelectorAll('[data-mode]').forEach((b) => b.onclick = () => {
    mode = b.dataset.mode;
    app().querySelectorAll('[data-mode]').forEach((x) => x.classList.toggle('active', x === b));
    $('#team-name').classList.toggle('hidden', mode !== 'team');
  });
  $('#btn-start').onclick = () => {
    const name = mode === 'team' ? ($('#team-input').value.trim() || 'Team Server') : '';
    S = newState(mode, name);
    startTimer();
    render();
  };
}

function renderPickServer(isShop) {
  const used = isShop ? ramUsed() : SYSTEM_RAM;
  const started = isShop && S.services.some((s) => s.sub === mission().sub);
  const needed = isShop ? used + (started ? 0 : mission().app.ram) : 0;
  app().innerHTML = `
    <div class="card">
      <h2>${isShop ? '🛒 Server wechseln' : '🏢 Schritt 0: Einen Server mieten'}</h2>
      <p>${isShop
        ? `Für „${mission().app.name}“ braucht ihr insgesamt <b>${fmtRam(needed)}</b> Arbeitsspeicher. Bei Hetzner lässt sich ein Server mit wenigen Klicks vergrößern – eure Dienste bleiben erhalten.`
        : `Eure Dienste brauchen ein Zuhause, das rund um die Uhr läuft. Ihr mietet einen Server bei <b>Hetzner</b> im Rechenzentrum.
           Darauf laufen schon <b>Portainer</b> (die Fernbedienung für Container) und der <b>Nginx Proxy Manager</b> (der Pförtner) – zusammen ${fmtRam(SYSTEM_RAM)}.`}</p>
      <div class="analogy">Vergleich: Der Server ist wie eine gemietete Wohnung. Der Arbeitsspeicher (RAM) ist die Wohnfläche – jeder Dienst braucht etwas Platz. Die Miete wird jeden Monat fällig.</div>
      <p class="muted">Budget: <b>${S.budget} €</b> · Die Schulleitung zahlt euch pro laufendem Dienst ${INCOME_PER_SERVICE} € im Monat (Spielgeld).</p>
      <div class="tiers">
        ${TIERS.map((t) => {
          const cur = isShop && t.id === S.tier;
          const tooSmall = isShop && t.ram < needed;
          return `<button class="tier ${cur ? 'current' : ''}" data-tier="${t.id}" ${cur || tooSmall ? 'disabled' : ''}>
            <h3>${t.name} – ${t.ram} GB RAM</h3>
            <div class="price">${t.price} € / Monat</div>
            <div class="muted">${cur ? 'Euer aktueller Server' : tooSmall ? 'Zu klein für den neuen Dienst' : t.desc}</div>
          </button>`;
        }).join('')}
      </div>
      ${isShop ? '<button class="secondary" id="btn-back">Zurück zum Auftrag</button>' : ''}
    </div>`;

  app().querySelectorAll('[data-tier]').forEach((b) => b.onclick = () => {
    const t = TIERS.find((x) => x.id === b.dataset.tier);
    const old = S.tier;
    S.tier = t.id;
    if (!S.answered) S.currentStep = null; // Platz neu berechnen
    if (isShop) {
      addLog('Server auf „' + t.name + '“ (' + t.ram + ' GB) gewechselt.');
      toast('Server vergrößert auf ' + t.ram + ' GB RAM');
    } else {
      addLog('Server „' + t.name + '“ bei Hetzner gemietet (IP ' + SERVER_IP + ').');
      toast('Server gemietet! IP-Adresse: ' + SERVER_IP);
      if (t.id === 'L') toast('Server gemietet – viel Platz, aber auch hohe Miete.');
    }
    if (old === null || isShop) { S.view = 'mission'; render(); }
  });
  const back = $('#btn-back');
  if (back) back.onclick = () => { S.view = 'mission'; render(); };
}

function serverPanel() {
  const t = tier();
  const used = ramUsed();
  const pct = Math.min(100, (used / t.ram) * 100);
  return `
    <div class="card server">
      <h3>🏢 Euer Server <span class="ip">${SERVER_IP}</span></h3>
      <div class="muted">Hetzner · „${t.name}“ · ${t.price} €/Monat</div>
      <div class="rambar ${used > t.ram ? 'full' : ''}"><div style="width:${pct}%"></div></div>
      <div class="ramtext">RAM: ${fmtRam(used)} von ${t.ram} GB belegt</div>
      <div class="containers">
        <div class="ctr sys"><span>🎛️ Portainer</span><span>läuft</span></div>
        <div class="ctr sys"><span>🚪 Proxy Manager</span><span>läuft</span></div>
        ${S.services.map((s) => `<div class="ctr ${s.live ? 'live' : ''}"><span>${s.icon} ${s.name}</span><span>${s.live ? '<span class="dot">●</span> online' : 'startet …'}</span></div>`).join('')}
      </div>
      <button class="secondary" id="btn-shop">🛒 Server wechseln</button>
      ${S.teamName ? `<p class="muted mt">👥 ${esc(S.teamName)}</p>` : ''}
      <div class="log">${S.log.map((l) => `<div>${esc(l)}</div>`).join('')}</div>
    </div>`;
}

function renderMission() {
  const m = mission();
  const order = stepOrder();
  const type = order[S.stepIdx];

  // Schritt einmal pro Aufruf erzeugen und merken
  if (!S.currentStep || S.currentStep.key !== S.missionIdx + '-' + S.stepIdx) {
    S.currentStep = { key: S.missionIdx + '-' + S.stepIdx, data: buildStep(type, m) };
  }
  const step = S.currentStep.data;

  const done = order.slice(0, S.stepIdx);
  if (S.answered && S.answered.ok) done.push(step.node);

  // Passt der Container noch auf den Server?
  const ramProblem = type === 'portainer' && !S.answered && ramUsed() + m.app.ram > tier().ram;

  let body;
  if (ramProblem) {
    body = `
      <div class="feedback bad">
        <b>🧠 Der Arbeitsspeicher reicht nicht!</b><br>
        „${m.app.name}“ braucht ${fmtRam(m.app.ram)}, frei sind nur noch ${fmtRam(tier().ram - ramUsed())}.
        Ein größerer Server muss her – das geht bei Hetzner mit wenigen Klicks.
        <div class="actions"><button id="btn-shop2">🛒 Server vergrößern</button></div>
      </div>`;
  } else {
    body = `
      <div class="step">
        <div class="q">${step.q}</div>
        <div class="hint">${step.hint}</div>
        ${step.analogy ? `<div class="analogy">💡 ${step.analogy}</div>` : ''}
        ${S.mode === 'team' && !S.answered ? `<div class="team-tip">💬 ${TEAM_TIPS[type]}</div>` : ''}
        <div class="options">
          ${step.options.map((o, i) => {
            let cls = 'opt';
            if (S.answered && S.answered.idx === i && o.ok) cls += ' right';
            if ((S.tried || []).includes(i)) cls += ' wrong';
            return `<button class="${cls}" data-opt="${i}" ${(S.answered && S.answered.ok) || (S.tried || []).includes(i) ? 'disabled' : ''}>
              <b>${esc(o.label)}</b>${o.sub ? `<small>${esc(o.sub)}</small>` : ''}</button>`;
          }).join('')}
        </div>
        ${S.answered ? `
          <div class="feedback ${S.answered.ok ? 'ok' : 'bad'}">
            ${S.answered.ok ? '✅ ' : '❌ '}${S.answered.explain}
            <div class="actions">${S.answered.ok
              ? `<button id="btn-next">${S.stepIdx < stepOrder().length - 1 ? 'Nächster Schritt ▶' : 'Dienst freischalten 🚀'}</button>`
              : '<span class="muted">Probiert eine andere Antwort.</span>'}</div>
          </div>` : ''}
      </div>`;
  }

  app().innerHTML = `
    <div class="layout">
      <div class="card">
        <div class="mission-head">
          <div>
            <span class="mission-tag">Auftrag ${S.missionIdx + 1} von ${MISSIONS.length} · Schritt ${S.stepIdx + 1}/${order.length}</span>
            <h2>${m.app.icon} ${m.title}</h2>
            <div class="requester">${m.who}: ${m.text}</div>
          </div>
          <div class="reward">Belohnung: ⭐ ${m.reward.score} · 💶 ${m.reward.budget} €</div>
        </div>
        <p class="muted" style="margin-top:.8rem">Ziel: <b>https://${fqdn(m)}</b></p>
        ${buildChainHtml(done, ramProblem ? 'hetzner' : step.node)}
        ${body}
      </div>
      ${serverPanel()}
    </div>`;

  $('#btn-shop').onclick = () => { S.view = 'shop'; render(); };
  const shop2 = $('#btn-shop2');
  if (shop2) shop2.onclick = () => { S.view = 'shop'; render(); };

  app().querySelectorAll('[data-opt]').forEach((b) => b.onclick = () => {
    const i = +b.dataset.opt;
    const o = step.options[i];
    S.answered = { idx: i, ok: !!o.ok, explain: o.explain };
    if (o.ok) {
      S.score += S.stepWrong ? 5 : 10;
      S.correct++;
      if (type === 'portainer') {
        S.services.push({ name: m.app.name, icon: m.app.icon, sub: m.sub, ram: m.app.ram, live: false });
        addLog('Portainer: „' + m.app.name + '“ aus Git gestartet.');
      }
      if (type === 'git') addLog('Git: Bauplan ' + m.app.repo + ' gefunden.');
      if (type === 'dns') addLog('DNS: ' + fqdn(m) + ' → ' + SERVER_IP);
      if (type === 'proxy') addLog('Proxy: ' + fqdn(m) + ' → Port ' + m.app.port);
    } else {
      S.stepWrong = true;
      S.tried = (S.tried || []).concat(i);
      S.mistakes++;
      S.score = Math.max(0, S.score - 3);
    }
    render();
  });

  const next = $('#btn-next');
  if (next) next.onclick = () => {
    S.answered = null;
    S.stepWrong = false;
    S.tried = [];
    if (S.stepIdx < stepOrder().length - 1) {
      S.stepIdx++;
      if (type === 'hetzner' && !step.fits) S.view = 'shop';
      render();
    } else {
      finishMission();
    }
  };
}

function finishMission() {
  const m = mission();
  const svc = S.services.find((s) => s.sub === m.sub);
  svc.live = true;
  const live = S.services.filter((s) => s.live).length;
  const income = live * INCOME_PER_SERVICE + m.reward.budget;
  const rent = tier().price;
  S.budget += income - rent;
  S.score += m.reward.score;
  S.lastMonth = { income, rent, live, m };
  if (S.missionIdx > 0) addLog('NPM: Let’s-Encrypt-Zertifikat für ' + fqdn(m) + ' geholt.');
  addLog(fqdn(m) + ' ist online! (+' + income + ' €, Miete −' + rent + ' €)');
  S.view = 'done';
  render();
  animatePacket();
}

function animatePacket() {
  const order = ['browser', 'dns', 'server', 'proxy', 'container'];
  order.forEach((id, i) => {
    setTimeout(() => {
      const n = document.querySelector('.node[data-node="' + id + '"]');
      if (!n) return;
      n.classList.add('done', 'flash');
      setTimeout(() => n.classList.remove('flash'), 500);
    }, 250 + i * 380);
  });
}

function renderDone() {
  const { income, rent, live, m } = S.lastMonth;
  const isLast = S.missionIdx === MISSIONS.length - 1;
  app().innerHTML = `
    <div class="layout">
      <div class="card center">
        <div style="font-size:3.5rem">🎉</div>
        <h2>https://${fqdn(m)} ist online!</h2>
        <p>So kommt jetzt jeder Besucher zu „${m.app.name}“:</p>
        ${chainHtml(['ssl'], null)}
        <p class="muted">Browser fragt DNS nach der Adresse → landet beim Server → der Pförtner (Proxy) leitet weiter → der Container antwortet. Alles verschlüsselt 🔒.</p>
        <div class="card" style="text-align:left;background:#f8fafc;box-shadow:none;margin:1rem 0">
          <h3>📅 Monatsabschluss – Monat ${S.month}</h3>
          <div>➕ Schulleitung: ${live} Dienst(e) × ${INCOME_PER_SERVICE} € + Auftragsprämie ${m.reward.budget} € = <b>${income} €</b></div>
          <div>➖ Servermiete Hetzner („${tier().name}“): <b>${rent} €</b></div>
          <div>⭐ Zufriedenheit: <b>+${m.reward.score}</b></div>
          ${S.budget < 0 ? '<div class="feedback bad mt">⚠️ Euer Budget ist im Minus! Die Schulleitung runzelt die Stirn. Vielleicht ist der Server zu groß?</div>' : ''}
        </div>
        <button id="btn-cont">${isLast ? 'Zur Auswertung 🏆' : 'Weiter ▶'}</button>
      </div>
      ${serverPanel()}
    </div>`;
  $('#btn-shop').onclick = () => toast('Erst weiter zum nächsten Auftrag.');
  $('#btn-cont').onclick = () => {
    S.month++;
    if (isLast) { S.view = 'end'; render(); return; }
    if (EVENT_AFTER.includes(S.missionIdx)) {
      S.view = 'event';
      S.eventAnswered = null;
    } else {
      S.missionIdx++;
      S.stepIdx = 0;
      S.view = 'mission';
    }
    render();
  };
}

function renderEvent() {
  const ev = S.events[S.eventCount];
  if (!S.eventOptions || S.eventOptions.key !== S.eventCount) {
    S.eventOptions = { key: S.eventCount, list: shuffle(ev.options.slice()) };
  }
  const opts = S.eventOptions.list;
  const a = S.eventAnswered;

  app().innerHTML = `
    <div class="layout">
      <div class="card event">
        <div class="row"><span class="big">${ev.icon}</span><div><span class="mission-tag">Ereignis</span><h2>${ev.title}</h2></div></div>
        <p style="font-size:1.2rem">${ev.text}</p>
        ${S.mode === 'team' && !a ? '<div class="team-tip">💬 Jede Person im Team tippt kurz auf eine Antwort – dann gemeinsam entscheiden.</div>' : ''}
        <div class="options">
          ${opts.map((o, i) => {
            let cls = 'opt';
            if (a && a.idx === i) cls += o.ok ? ' right' : ' wrong';
            if (a && !a.ok && o.ok) cls += ' right';
            return `<button class="${cls}" data-ev="${i}" ${a ? 'disabled' : ''}><b>${esc(o.label)}</b></button>`;
          }).join('')}
        </div>
        ${a ? `
          <div class="feedback ${a.ok ? 'ok' : 'bad'}">
            ${a.ok ? '✅ ' : '❌ '}${opts[a.idx].explain}
            ${a.ok ? '' : '<br><br>✅ ' + opts.find((o) => o.ok).explain}
            <div class="actions"><button id="btn-evnext">Weiter zum nächsten Auftrag ▶</button></div>
          </div>` : ''}
      </div>
      ${serverPanel()}
    </div>`;

  $('#btn-shop').onclick = () => toast('Erst das Ereignis klären.');
  app().querySelectorAll('[data-ev]').forEach((b) => b.onclick = () => {
    const i = +b.dataset.ev;
    const ok = !!opts[i].ok;
    S.eventAnswered = { idx: i, ok };
    if (ok) { S.score += 15; S.correct++; addLog('Ereignis „' + ev.title + '“ gemeistert.'); }
    else { S.budget -= 3; S.mistakes++; addLog('Ereignis „' + ev.title + '“ kostete 3 €.'); }
    render();
  });
  const n = $('#btn-evnext');
  if (n) n.onclick = () => {
    S.eventCount++;
    S.missionIdx++;
    S.stepIdx = 0;
    S.view = 'mission';
    render();
  };
}

function renderEnd() {
  clearInterval(timerId);
  const live = S.services.filter((s) => s.live);
  const timeBonus = S.timeUp ? 0 : Math.round(S.timeLeft / 10);
  const budgetBonus = Math.max(0, S.budget);
  const total = S.score + timeBonus + budgetBonus;

  let medal = '🌱', title = 'Hosting-Neuling';
  if (total >= 200) { medal = '🥉'; title = 'Server-Azubi'; }
  if (total >= 300) { medal = '🥈'; title = 'Container-Kapitän'; }
  if (total >= 380) { medal = '🥇'; title = 'Cloud-Chefin / Cloud-Chef'; }

  app().innerHTML = `
    <div class="card end">
      <div class="medal">${medal}</div>
      <div class="muted">${S.timeUp ? '⏱️ Die Zeit ist um!' : 'Alle Aufträge erledigt!'}${S.teamName ? ' · 👥 ' + esc(S.teamName) : ''}</div>
      <div class="title"><b>${title}</b></div>
      <h2>${total} Punkte</h2>
      <p class="muted">⭐ Zufriedenheit ${S.score} + 💶 Restbudget ${budgetBonus} + ⏱️ Zeitbonus ${timeBonus}</p>

      ${live.length ? `<div class="livelist">${live.map((s) => `<span>${s.icon} ${s.sub}.${DOMAIN}</span>`).join('')}</div>` : ''}

      <div class="summary card" style="box-shadow:none;background:#f8fafc">
        <h3>Das habt ihr gerade gemacht – in echt genauso:</h3>
        <ol>
          <li>🏢 Einen <b>Server bei Hetzner</b> gemietet und bei Bedarf vergrößert.</li>
          <li>🗂️ Den Bauplan jedes Dienstes in einem <b>Git</b>-Repository gefunden.</li>
          <li>🎛️ Mit <b>Portainer</b> daraus <b>Docker-Container</b> gestartet.</li>
          <li>🚪 Im <b>Nginx Proxy Manager</b> jede Subdomain an den richtigen Port weitergeleitet.</li>
          <li>📖 Im <b>DNS</b> die Subdomains auf die Server-IP zeigen lassen – und dann kostenlose <b>Let’s-Encrypt</b>-Zertifikate geholt 🔒.</li>
        </ol>
        <p class="muted">Übrigens: Dieses Spiel läuft genau so – als Container aus Git, über Portainer, hinter dem Nginx Proxy Manager unter <b>${GAME_HOST}</b>. Mehr dazu in der SchiLF!</p>
      </div>
      <p class="muted">${S.correct} richtige Entscheidungen · ${S.mistakes} Umwege · Server „${tier() ? tier().name : '–'}“</p>
      <button id="btn-again">Nochmal spielen 🔄</button>
    </div>`;
  $('#btn-again').onclick = () => { S = null; render(); };
}

// ---------------------------------------------------------------------------
// Glossar
// ---------------------------------------------------------------------------

function initGlossary() {
  $('#glossar-list').innerHTML = GLOSSARY.map(([t, d, v]) =>
    `<div class="gl"><b>${t}</b><div>${d}</div><div class="vgl">💡 ${v}</div></div>`).join('');
  $('#btn-glossar').onclick = () => $('#glossar').classList.remove('hidden');
  $('#btn-glossar-close').onclick = () => $('#glossar').classList.add('hidden');
}

initGlossary();
render();
