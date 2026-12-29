// Prüft geschriebene Wörter und eigene Sätze. Läuft im Browser und in Node (Test: _skript/test_pruefung.js).
// Gibt nur Codes zurück ({ok, code, p}), die Texte dazu stehen in sprachen/<code>.js.
(function (w) {
  'use strict';
  const klein = s => s.toLowerCase();
  const falt = s => klein(s).replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');
  const platt = s => klein(s).replace(/ä|ae/g, 'a').replace(/ö|oe/g, 'o').replace(/ü|ue/g, 'u').replace(/ß/g, 'ss');
  const norm = s => String(s).normalize('NFKC').replace(/[„“”"]/g, '').replace(/\s+/g, ' ').replace(/\s+([.,!?])/g, '$1').trim();
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

  function diff(u, a) {
    const n = u.length, m = a.length, L = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = u[i] === a[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    let i = 0, j = 0, h = '', f = 0;
    while (i < n || j < m) {
      if (i < n && j < m && u[i] === a[j]) { h += esc(u[i]); i++; j++; }
      else if (i < n && (j >= m || L[i + 1][j] >= L[i][j + 1])) { h += '<i>' + esc(u[i]) + '</i>'; i++; f++; }
      else { h += '<u>▢</u>'; j++; f++; }
    }
    return { h, f };
  }
  function abstand(a, b) {
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  }

  // ---------- ein Wort oder ein fester Satz ----------
  // loes: Liste richtiger Antworten. mitArtikel: Antwort beginnt mit der/die/das.
  function wort(eingabe, loes) {
    const ohne = s => norm(s).replace(/[.!?]+$/, '');
    const u = ohne(eingabe), l = loes.map(ohne);
    if (!u) return { ok: false, code: 'leer' };
    if (l.includes(u)) return { ok: true };
    const a = l.find(x => falt(x) === falt(u)) || l.slice().sort((x, y) => abstand(klein(u), klein(x)) - abstand(klein(u), klein(y)))[0];
    if (klein(u) === klein(a)) {
      const zuKlein = [...a].map((c, k) => k).filter(k => a[k] !== u[k] && a[k] !== klein(a[k])); // Stellen, an denen ein Großbuchstabe fehlt
      return { ok: false, weich: true, code: zuKlein.length ? (zuKlein[0] === 0 && /^(Ich|Wir|Das|Wie|Was|Haben|Ja|Nein|Er|Sie)\b/.test(a) ? 's_satzgross' : 'f_gross') : 'f_klein' };
    }
    if (falt(u) === falt(a) || platt(u) === platt(a)) return { ok: false, weich: true, code: 'f_umlaut' };
    if (klein(u.replace(/,/g, '')) === klein(a.replace(/,/g, ''))) return { ok: false, weich: true, code: 'f_beistrich' };
    if (u.replace(/ /g, '') === a.replace(/ /g, '')) return { ok: false, weich: true, code: 'f_leer' };
    const A = a.split(' '), U = u.split(' ');
    if (/^(der|die|das|einen|eine|ein)$/.test(A[0])) {
      const rest = A.slice(1).join(' ');
      const best = /^(der|die|das)$/.test(A[0]);
      if (falt(u) === falt(rest)) return { ok: false, weich: true, code: best ? 'f_artfehlt' : 'f_einfehlt' };
      if (/^(der|die|das|den|ein|eine|einen)$/i.test(U[0]) && falt(U.slice(1).join(' ')) === falt(rest)) return { ok: false, code: 'f_artfalsch', p: { x: esc(U[0]) } };
    }
    const d = diff(u, a);
    if (d.f <= Math.max(2, a.length * 0.35)) return { ok: false, code: 'f_nah', p: { d: d.h } };
    return { ok: false, code: 'f_nein' };
  }

  // ---------- eigene Sätze ----------
  const VERB = {
    kaufen: ['kaufe', 'kaufen', 'kaufst', 'kauft'], brauchen: ['brauche', 'brauchen', 'brauchst', 'braucht'],
    nehmen: ['nehme', 'nehmen', 'nimmst', 'nimmt'], möchten: ['möchte', 'möchten', 'möchtest'], holen: ['hole', 'holen', 'holst', 'holt'],
    essen: ['esse', 'essen', 'isst', 'esst'], trinken: ['trinke', 'trinken', 'trinkst', 'trinkt'], mögen: ['mag', 'mögen', 'magst', 'mögt'],
    kommen: ['komme', 'kommen', 'kommst', 'kommt'],
  };
  const FORM = {}; for (const [v, f] of Object.entries(VERB)) f.forEach((x, i) => { FORM[x] = { v, i }; });
  const ZAHL = ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf'];
  const ZAHL24 = ZAHL.concat(['dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn', 'zwanzig', 'einundzwanzig', 'zweiundzwanzig', 'dreiundzwanzig', 'vierundzwanzig']);
  const ADV = new Set(['heute', 'morgen', 'noch', 'auch', 'gern', 'gerne', 'bitte', 'immer', 'sehr', 'nur', 'dann', 'jetzt', 'oft', 'am', 'liebsten', 'später', 'dort', 'hier', 'zuerst', 'wieder', 'ja', 'hallo', 'mia', 'danke']);
  const VORNE = new Set(['heute', 'morgen', 'dann', 'jetzt', 'zuerst', 'dort', 'hier', 'später']);
  const PRAEP = new Set(['im', 'in', 'für', 'zum', 'zur', 'mit', 'beim', 'bei', 'vom', 'von', 'aus', 'auf', 'nach', 'ohne']);
  const MENGE = { Kilo: 'das', Flasche: 'die', Flaschen: 'pl', Packung: 'die', Packungen: 'pl', Liter: 'der', Becher: 'der', Dose: 'die', Dosen: 'pl', Tafel: 'die', Tafeln: 'pl', Glas: 'das', Stück: 'das' };
  const EIN = { der: 'einen', die: 'eine', das: 'ein' }, DEF = { der: 'den', die: 'die', das: 'das' };
  const stamm = d => (/^(kein|mein|dein|unser)/.exec(d) || [])[1];

  // lex: [{a:'der'|'die'|'das'|'der/das', w:'Apfel', pl:'Äpfel'|null, z:zählbar, t:'essen'|'trinken'|''}]
  function satz(eingabe, soll, lex) {
    const roh = norm(eingabe);
    if (!roh) return { ok: false, code: 's_leer' };
    const tok = roh.replace(/[.!?]+/g, ' ').replace(/,/g, ' , ').split(' ').filter(Boolean);
    const low = tok.map(klein), anfang = soll.anfang;
    const erlaubt = soll.verben;
    // Verb
    let vi = low.findIndex(t => FORM[t] && erlaubt.includes(FORM[t].v));
    if (vi < 0) {
      const formen = erlaubt.flatMap(v => VERB[v].slice(0, 2));
      for (let i = 0; i < low.length && vi < 0; i++) if (low[i].length > 3) {
        const f = formen.find(x => x !== low[i] && (platt(x) === platt(low[i]) || abstand(x, low[i]) === 1));
        if (f) return { ok: false, code: 'f_nah', p: { d: diff(low[i], f).h } };
      }
      return { ok: false, code: 's_verb', p: { x: anfang } };
    }
    // Wer?
    let si = -1;
    if (/^(ich|wir)$/.test(low[vi - 1] || '')) si = vi - 1; else if (/^(ich|wir)$/.test(low[vi + 1] || '')) si = vi + 1;
    if (si < 0) si = low.findIndex(t => t === 'ich' || t === 'wir');
    if (si < 0) return { ok: false, code: 's_subj', p: { x: anfang } };
    const f = FORM[low[vi]], richtig = VERB[f.v][low[si] === 'ich' ? 0 : 1];
    if (low[vi] !== richtig) return { ok: false, code: 's_form', p: { x: low[si] + ' ' + richtig } };
    if (si < vi && si > 0 && VORNE.has(low[si - 1])) { const v = low[si - 1]; return { ok: false, code: 's_platz2', p: { x: v[0].toUpperCase() + v.slice(1) + ' ' + richtig + ' ' + low[si] + ' …' } }; }
    if (Math.abs(si - vi) !== 1) return { ok: false, code: 's_platz2', p: { x: anfang } };
    if (tok[vi] !== low[vi] && vi > 0) return { ok: false, code: 's_klein', p: { n: esc(tok[vi]) } };
    // Uhrzeit
    if (soll.art === 'uhr') {
      const u = low.indexOf('um'), r = low.slice(u + 1);
      if (u < 0) return { ok: false, code: 's_um' };
      const z = r[0] || '', halb = z === 'halb' ? r[1] || '' : null;
      const gut = halb !== null ? ZAHL.includes(halb) : (/^\d{1,2}([:.]\d\d)?$/.test(z) && parseInt(z, 10) <= 24) || ZAHL24.includes(z) || z === 'ein';
      if (!gut) { const n = ZAHL24.find(x => z.length > 2 && abstand(x, halb || z) <= 2); return n ? { ok: false, code: 'f_nah', p: { d: diff(halb || z, n).h } } : { ok: false, code: 's_um' }; }
      if (halb === null && z === 'eins' && r[1] === 'uhr') return { ok: false, code: 's_einuhr' };
      if (halb === null) { const k = r.indexOf('uhr'); if (k < 0) return { ok: false, code: 's_um' }; if (tok[u + 1 + k] !== 'Uhr') return { ok: false, code: 's_gross', p: { n: 'uhr' } }; }
      return schluss(roh, tok, { nomen: [], unbekannt: [] });
    }
    // Was? – Wörter ohne Verb, Person, Umstandswörter und Vorwort-Gruppen
    const gruppen = [[]]; let hatGern = low.includes('gern') || low.includes('gerne') || low.includes('liebsten');
    for (let i = 0; i < tok.length; i++) {
      if (i === vi || i === si) continue;
      if (low[i] === ',' || low[i] === 'und') { gruppen.push([]); continue; }
      if (PRAEP.has(low[i])) { while (i + 1 < tok.length && low[i + 1] !== ',' && low[i + 1] !== 'und' && i + 1 !== vi && i + 1 !== si) i++; continue; }
      if (ADV.has(low[i])) continue;
      if (i === tok.length - 1 && FORM[low[i]] && FORM[low[i]].i === 1 && f.v === 'möchten') continue; // Ich möchte einen Saft trinken.
      gruppen[gruppen.length - 1].push(tok[i]);
    }
    const G = gruppen.filter(g => g.length), nomen = [], unbekannt = [];
    if (!G.length) return { ok: false, code: 's_ding' };
    for (const g of G) { const r = ding(g, lex, soll); if (r.code) return { ok: false, ...r }; if (r.nomen) nomen.push(r.nomen); if (r.unbekannt) unbekannt.push(r.unbekannt); }
    if (soll.art === 'gern' && !hatGern && !/^(mag|mögen|möchte|möchten)$/.test(low[vi])) return { ok: false, code: 's_gern', p: { x: anfang } };
    if (soll.min && nomen.length + unbekannt.length < soll.min) return { ok: false, code: 's_zwei' };
    if (soll.essen === 'trinken') { const n = nomen.find(x => x.t !== 'trinken'); if (n) return { ok: false, code: 's_trinken', p: { n: n.w } }; }
    if (soll.essen === 'essen') { const n = nomen.find(x => x.t === 'trinken'); if (n) return { ok: false, code: 's_essen', p: { n: n.w } }; }
    return schluss(roh, tok, { nomen, unbekannt });
  }
  function schluss(roh, tok, r) {
    if (tok[0][0] !== tok[0][0].toUpperCase()) return { ok: false, code: 's_satzgross' };
    if (!/[.!]$/.test(roh)) return { ok: false, code: 's_punkt' };
    if (r.unbekannt.length) return { ok: false, code: 's_unbekannt', p: { n: esc(r.unbekannt[0]) }, frei: true, ...r };
    return { ok: true, ...r };
  }
  function ding(g, lex, soll) {
    let det = null, rest = g.slice(); const d0 = klein(g[0]);
    const zahl = /^\d+$/.test(d0) ? +d0 : ZAHL.indexOf(d0);
    if (/^(ein|eine|einen|einem|einer|den|die|das|der|viel|viele|(kein|mein|dein|unser)(e|en)?)$/.test(d0) || zahl > 0) { det = d0; rest = g.slice(1); }
    if (!rest.length) return { code: 's_ding' };
    // Menge: ein Kilo Kartoffeln, zwei Flaschen Wasser
    const mk = Object.keys(MENGE).find(k => klein(k) === klein(rest[0]));
    if (mk && rest.length > 1) {
      if (rest[0] !== mk) return { code: 's_gross', p: { n: esc(rest[0]) } };
      const ge = MENGE[mk];
      if (ge !== 'pl' && det && /^ein/.test(det) && det !== EIN[ge]) return { code: 's_art', p: { a: ge, n: mk } };
      const r = ding(rest.slice(1), lex, soll); return r.code === 's_artfehlt' ? { code: 's_mz', p: { z: mk } } : r;
    }
    const n = rest[rest.length - 1], extra = rest.slice(0, -1);
    const kand = lex.filter(e => e.w === n || e.pl === n);
    if (!kand.length) {
      const k = lex.find(e => klein(e.w) === klein(n) || (e.pl && klein(e.pl) === klein(n)));
      if (k) return { code: 's_gross', p: { n: esc(n) } };
      let best = null; for (const e of lex) for (const x of [e.w, e.pl]) if (x) { const a = platt(x) === platt(n) ? 0.5 : abstand(klein(x), klein(n)); if (a <= (x.length > 5 ? 2 : 1) && (!best || a < best.a)) best = { a, x }; }
      if (best) return { code: 'f_nah', p: { d: diff(n, best.x).h } };
      if (n[0] === klein(n[0])) return { code: 's_unklar', p: { n: esc(n) } };
      return { unbekannt: n };
    }
    let fehler = null;
    for (const e of kand) {
      const sg = e.w === n, pl = e.pl === n, gs = e.a.split('/');
      const gut = { nomen: { w: n, e, t: e.t, wort: e.z && e.pl ? e.pl : e.w } };
      if (extra.length) return { nomen: gut.nomen, ...(extra.some(x => x !== klein(x)) ? {} : {}) };
      if (det === null) { if (pl || !e.z) return gut; fehler = fehler || (soll.art === 'gern' ? { code: 's_plural', p: { n } } : { code: 's_artfehlt', p: { n } }); continue; }
      if (zahl > 1) { if (pl) return gut; if (!e.pl || !e.z) return gut; fehler = fehler || { code: 's_mz', p: { z: det } }; continue; }
      const st = stamm(det), form = st ? 'ein' + det.slice(st.length) : det;
      if (/^viel/.test(det)) { if ((det === 'viele') === !!pl) return gut; fehler = fehler || { code: 's_mz', p: { z: 'viele' } }; continue; }
      if (sg && gs.some(a => form === EIN[a] || form === DEF[a])) return gut;
      if (pl && (det === 'die' || (st && form === 'eine'))) return gut;
      if (pl && !sg && /^ein/.test(form)) { fehler = { code: 's_ez', p: { x: EIN[gs[0]] + ' ' + e.w, y: e.pl } }; continue; }
      if (sg) fehler = { code: 's_art', p: { a: gs[0], n } };
      else fehler = fehler || { code: 's_mz', p: { z: 'die' } };
    }
    return fehler;
  }

  // ---------- freier Satz im eigenen Text ----------
  // Gibt {ok} oder {code, p, art}: 'hart' muss geändert werden, 'sicher' ist ein klarer Fehler (nach dem zweiten Mal darf das Kind bestätigen), 'frage' nur eine Nachfrage.
  // Lieber einen Fehler übersehen als einen richtigen Satz anstreichen.
  const V = `gehe geht gehen gehst|kaufe kauft kaufen kaufst|brauche braucht brauchen brauchst|nehme nimmt nehmen nimmst|hole holt holen holst|esse isst essen esst|trinke trinkt trinken trinkst|mag mag mögen magst|möchte möchte möchten möchtest|komme kommt kommen kommst|koste kostet kosten|bezahle bezahlt bezahlen bezahlst|zahle zahlt zahlen zahlst|habe hat haben hast habt|bin ist sind bist seid|fahre fährt fahren fährst|suche sucht suchen suchst|finde findet finden findest|sehe sieht sehen siehst|sage sagt sagen sagst|frage fragt fragen fragst|gebe gibt geben gibst|lege legt legen legst|mache macht machen machst|koche kocht kochen kochst|backe backt backen bäckt|schneide schneidet schneiden|spiele spielt spielen spielst|lerne lernt lernen lernst|lese liest lesen|schreibe schreibt schreiben schreibst|schlafe schläft schlafen|helfe hilft helfen hilfst|warte wartet warten|laufe läuft laufen läufst|trage trägt tragen trägst|bringe bringt bringen bringst|will will wollen willst|kann kann können kannst|muss muss müssen musst|darf darf dürfen darfst|soll soll sollen sollst|stehe steht stehen stehst|bleibe bleibt bleiben|treffe trifft treffen|liebe liebt lieben|heiße heißt heißen|wohne wohnt wohnen|arbeite arbeitet arbeiten|packe packt packen|stelle stellt stellen|schaue schaut schauen|freue freut freuen|schmecke schmeckt schmecken|werde wird werden wirst|weiß weiß wissen|denke denkt denken|teile teilt teilen|feiere feiert feiern|putze putzt putzen|wasche wäscht waschen|höre hört hören|rede redet reden|spreche spricht sprechen|besuche besucht besuchen|vergesse vergisst vergessen|bekomme bekommt bekommen|verkaufe verkauft verkaufen|öffne öffnet öffnen|zeige zeigt zeigen|steige steigt steigen|bestelle bestellt bestellen|kriege kriegt kriegen|sitze sitzt sitzen|liege liegt liegen|fange fängt fangen|reise reist reisen|wünsche wünscht wünschen|grille grillt grillen|probiere probiert probieren|danke dankt danken|lache lacht lachen|renne rennt rennen|ziehe zieht ziehen|nenne nennt nennen`.split('|').map(x => x.split(' '));
  const ICHF = new Set(V.map(v => v[0])), ERF = new Set(V.map(v => v[1])), WIRF = new Set(V.map(v => v[2]));
  const FIN = new Set([...V.flat(), ...'war waren hatte hatten ging gingen kaufte kauften kostete kosteten nahm nahmen kam kamen aß tranken trank fuhr fuhren machte machten wollte wollten musste mussten konnte konnten gab sah bezahlte bezahlten wäre hätte würde heißt'.split(' ')]);
  const AKKV = new Set(V.filter(v => /^(kaufen|brauchen|nehmen|holen|essen|trinken|möchten|suchen|finden|bekommen|bestellen)$/.test(v[2])).flat());
  const DE_WORT = new Set(`ich du er sie es wir ihr mir mich dir dich ihm ihn ihnen uns euch sich man der die das den dem des ein eine einen einem einer eines kein keine keinen keinem keiner mein meine meinen meinem meiner dein deine deinen deinem deiner sein seine seinen seinem seiner ihre ihren ihrem ihrer unser unsere unseren unserem unserer und oder aber denn weil wenn dass ob als wie so auch noch nur nicht nichts sehr viel viele vielen mehr wenig wenige etwas alles alle allen jeder jede jeden jedes immer nie oft manchmal heute morgen gestern jetzt dann danach später zuerst zuletzt dort hier da daheim zurück wieder schon bald gleich zusammen allein gern gerne lieber liebsten besten am im in ins an ans auf aus bei beim mit nach vor für ohne um von vom zu zum zur über unter neben zwischen durch bis gegen seit wer was wo wann warum woher wohin wen wem welche welcher welches ja nein bitte danke hallo tschüss einkaufen eingekauft gekauft gegangen gegessen getrunken gekommen gewesen bezahlt gemacht gekostet gut gute guten gutes guter besser groß große großen großes großer klein kleine kleinen kleines kleiner neu neue neuen neues neuer alt alte frisch frische frischen frisches süß süße süßen teuer teure teuren billig billige billigen lecker leckere leckeren leckeres schön schöne schönen schönes schnell langsam müde froh glücklich hungrig durstig fertig voll leer rot rote roten roter grün grüne grünen gelb gelbe gelben blau weiß schwarz kalt kalte kaltes warm warme früh spät zuhause lang lange kurz kurze halb eins zwei drei vier fünf sechs sieben acht neun zehn elf zwölf dreizehn vierzehn fünfzehn sechzehn siebzehn achtzehn neunzehn zwanzig dreißig vierzig fünfzig hundert erste ersten zweite letzte letzten nächste nächsten paar beide beiden andere anderen genug ganz ganze ganzen weg rein raus los mal ihm oben unten links rechts nah weit draußen drinnen zufrieden wichtig gesund gesunde gesundes richtig falsch schade toll super nett nette laut leise fast ungefähr ziemlich zirka genau dafür damit davon dazu deshalb darum trotzdem sonst außerdem endlich plötzlich`.split(/\s+/));
  const NOMEN = new Set(`Supermarkt Geschäft Geschäfte Markt Montag Dienstag Mittwoch Donnerstag Freitag Samstag Sonntag Wochenende Vormittag Mittag Nachmittag Abend Nacht Tag Tage Woche Uhr Euro Cent Geld Geldtasche Mama Papa Mutter Vater Bruder Schwester Oma Opa Freund Freundin Freunde Freunden Freundinnen Familie Eltern Kind Kinder Schule Kassa Kasse Zettel Einkaufszettel Einkaufsliste Einkaufswagen Einkauf Sackerl Verkäuferin Verkäufer Bus Auto Fahrrad Zug Stadt Straße Kilo Flasche Flaschen Packung Packungen Liter Becher Dose Dosen Tafel Stück Frühstück Abendessen Mittagessen Hunger Durst Tasche Taschen Regal Regale Obst Gemüse Fleisch Küche Tisch Party Geburtstag Haus Wohnung Hause Jause Zucker Mehl Preis Rechnung Hund Katze Lehrer Lehrerin Klasse Sachen Bäcker Park Kino`.split(/\s+/));
  const NKLEIN = new Map([...NOMEN].map(x => [klein(x), x]));
  const TAGE = 'montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag|wochenende|vormittag|nachmittag|abend';
  const VORFELD = new RegExp(`^(heute|morgen|gestern|dann|danach|jetzt|zuerst|später|manchmal|oft|dort|zu hause|im supermarkt|nach der schule|am (?:${TAGE})(?: abend| nachmittag| vormittag)?|heute (?:abend|nachmittag|vormittag)|um \\S+ uhr) (ich|wir|er|es|mama|papa) (\\S+)`);
  function frei(eingabe, { schon = [], lex = [], dialekt = [], mappe = [] } = {}) {
    const roh = norm(eingabe).replace(/…/g, '...'), F = (art, code, p) => ({ ok: false, art, code, p });
    if (!roh) return F('hart', 's_leer');
    const tok = roh.replace(/[.!?,:;()]+/g, m => (/,/.test(m) ? ' , ' : ' ')).split(' ').filter(Boolean), W = tok.filter(x => x !== ','), low = W.map(klein), n = W.length;
    if (n < 3 || /\.\.\./.test(roh)) return F('hart', 't_kurz');
    if (schon.some(x => klein(norm(x)) === klein(roh))) return F('hart', 't_doppelt');
    if (W[0][0] !== W[0][0].toUpperCase()) return F('hart', 's_satzgross');
    if (!/[.!?]$/.test(roh)) return F('hart', 's_punkt');
    const lexw = new Map(); for (const e of lex) for (const x of [e.w, e.pl]) if (x) lexw.set(klein(x), x);
    const kennt = l => DE_WORT.has(l) || FIN.has(l) || NKLEIN.has(l) || lexw.has(l) || mappe.includes(l) || /^\d+([.:]\d+)?$/.test(l);
    if (!low.some(l => DE_WORT.has(l) || FIN.has(l))) return F('sicher', 't_deutsch');
    const zitat = /[:„“"]/.test(eingabe);
    // klare Fehler
    for (let i = 0; i < n; i++) {
      const w = W[i], l = low[i], v = low[i - 1] || '', h = low[i + 1] || '', gross = lexw.get(l) || NKLEIN.get(l);
      if (i && w === 'Ich' && !zitat) return F('sicher', 's_klein', { n: 'Ich' });
      if (gross && w === l && !DE_WORT.has(l) && !FIN.has(l)) return F('sicher', 's_gross', { n: esc(w) });
      const wir = v === 'und' || h === 'und'; // Mama und ich gehen
      if (l === 'ich' && !wir && !zitat && !low.some(x => ICHF.has(x) || /^(war|hatte|ging|kaufte|wollte|musste|konnte|kam|aß|trank|nahm|fuhr|machte|würde|hätte|wäre|bezahlte|gab|sah)$/.test(x))) for (const x of [h, v]) if (ERF.has(x) || WIRF.has(x)) { const b = V.find(y => y[1] === x || y[2] === x); return F('sicher', 's_form', { x: 'ich ' + b[0] }); }
      if (l === 'wir' && !low.some(x => WIRF.has(x) || /en$/.test(x) && FIN.has(x))) for (const x of [h, v]) if (ICHF.has(x) || ERF.has(x)) { const b = V.find(y => y[0] === x || y[1] === x); return F('sicher', 's_form', { x: 'wir ' + b[2] }); }
      if (l === 'kosten' && /^(das|es)$/.test(v)) return F('sicher', 's_form', { x: v + ' kostet' });
      // Artikel, der in keinem Fall passt
      const m = lex.find(y => y.pl && y.pl !== y.w && klein(y.pl) === l && !y.a.includes('/')); if (m && /^(ein|eine|einen)$/.test(v)) return F('sicher', 's_ez', { x: EIN[m.a] + ' ' + m.w, y: m.pl });
      const e = lex.find(y => klein(y.w) === l); if (!e || !v || tok[tok.indexOf(w) - 1] === ',') continue;
      const a = e.a, mz = e.pl === e.w; if (a.includes('/') || dialekt.includes(e.w)) continue;
      const st = stamm(v), f = st ? 'ein' + v.slice(st.length) : v, nachV = FIN.has(low[i - 2] || '');
      const nie = { der: ['eine', ...(mz ? [] : ['die']), ...(nachV ? [] : ['das'])], die: ['ein', 'einen', 'einem', 'den', 'dem', ...(nachV ? [] : ['das'])], das: ['eine', 'einen', 'der', 'den', 'einer', ...(mz ? [] : ['die'])] }[a];
      const akk = AKKV.has(low[i - 2] || '') || /^(ich|wir)$/.test(low[i - 2] || '') && AKKV.has(low[i - 3] || '');
      if (nie.includes(f) || a === 'der' && f === 'ein' && akk && !mz) return F('sicher', akk ? 's_art' : 't_art', { a, n: e.w });
      const z = ZAHL.indexOf(v); if (e.z && e.pl && !mz && (z > 1 || /^\d+$/.test(v) && +v > 1)) return F('sicher', 's_mz', { z: esc(v) });
      if (e.z && e.pl && !mz && (AKKV.has(v) || /^(ich|wir)$/.test(v) && AKKV.has(low[i - 2] || ''))) return F('sicher', 's_artfehlt', { n: e.w });
    }
    const vf = roh.endsWith('?') ? null : VORFELD.exec(low.join(' '));
    if (vf && FIN.has(vf[3])) { const k = vf[1].split(' ').length, wer = W[k]; return F('sicher', 's_platz2', { x: esc(`${W.slice(0, k).join(' ')} ${vf[3]} ${klein(wer) === 'mama' || klein(wer) === 'papa' ? wer : klein(wer)} …`) }); }
    // Nachfragen: vielleicht verschrieben, vielleicht fehlt das Verb
    const alle = [...DE_WORT, ...FIN, ...NOMEN, ...lexw.values()];
    for (const w of W) { const l = klein(w); if (kennt(l) || l.length < 3) continue;
      const u = alle.find(x => platt(x) === platt(w)); if (u) return F('frage', 't_nah', { x: esc(w), y: u });
      if (l.length < 5) continue;
      const nah = alle.filter(x => x.length > 4 && abstand(klein(x), l) === 1 && !/^(e|n|s|en|es|er|st|t|r|m)$/.test(l.startsWith(klein(x)) ? l.slice(x.length) : klein(x).startsWith(l) ? x.slice(l.length) : '') && !(w[0] !== l[0] && x[0] === klein(x)[0] && w !== W[0]));
      if (nah.length === 1 || nah.length && nah.every(x => klein(x).slice(0, 4) === klein(nah[0]).slice(0, 4))) return F('frage', 't_nah', { x: esc(w), y: nah[0] }); }
    if (!low.some((x, i) => FIN.has(x) || (W[i] === x || !i) && !DE_WORT.has(x) && !lexw.has(x) && !NKLEIN.has(x) && /(t|en|e|ern|eln)$/.test(x))) return F('frage', 't_verb');
    return { ok: true };
  }
  const api = { wort, satz, frei, diff, norm, esc, falt };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else w.PRUEF = api;
})(typeof window !== 'undefined' ? window : globalThis);
