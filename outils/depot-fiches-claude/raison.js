// Pourquoi Claude n'a pas fait les fiches, en une phrase que l'app affiche telle quelle (2026-12-31).
// Usage : node raison.js <ce que claude a affiché> → {"erreur":"…"}
// Le 28 décembre 2026, trois analyses ont échoué sur « You've hit your weekly limit · resets Dec 31, 6am (UTC) », et l'app disait seulement
// « son quota est peut-être épuisé ». Le mot « quota » reste dans la phrase : l'app le cherche pour proposer Gemini.
"use strict";
const fs = require("fs"), MOIS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function raison(t, now = new Date()){
  const m = /hit your (?:(\w+) )?limit(?:[^\n]*?resets\s+(?:([A-Z][a-z]{2})[a-z]*\.? (\d{1,2}),?\s*(?:at\s+)?)?(\d{1,2})(?::(\d\d))?\s*([ap]m)\s*\(UTC\))?/i.exec(t);
  if (!m) return /401|authentication|OAuth token|\/login|expired/i.test(t) ? "GitHub n'arrive plus à se connecter à ton abonnement Claude : son jeton a expiré. Refais « claude setup-token », puis remplace le secret CLAUDE_CODE_OAUTH_TOKEN du dépôt."
    : "Claude n'a pas produit de fiches. Le journal de l'action Fiches, sur GitHub, dit pourquoi.";
  let quand = ""; if (m[4]) { const h = +m[4] % 12 + (/pm/i.test(m[6]) ? 12 : 0), d = new Date(now); if (m[2]) { d.setUTCMonth(MOIS.findIndex(x => x.toLowerCase() === m[2].toLowerCase()), +m[3]); } d.setUTCHours(h, +(m[5] || 0), 0, 0); if (d < now) { if (m[2]) d.setUTCFullYear(d.getUTCFullYear() + 1); else d.setUTCDate(d.getUTCDate() + 1); }
    const p = o => new Intl.DateTimeFormat("fr-FR", {timeZone:"Europe/Paris", ...o}).format(d), hm = p({hour:"2-digit", minute:"2-digit", hourCycle:"h23"}).split(":"), jour = z => new Intl.DateTimeFormat("fr-CA", {timeZone:"Europe/Paris"}).format(z);
    quand = `, il repart ${jour(d) === jour(now) ? "" : `le ${p({weekday:"long", day:"numeric", month:"long"})} `}à ${+hm[0]} h${hm[1] === "00" ? "" : " " + hm[1]}`; }
  return `Ton Claude a fini son quota${/week/i.test(m[1] || "") ? " de la semaine" : ""}${quand}.`;
}
module.exports = {raison};
if (require.main === module) { let t = ""; try { t = fs.readFileSync(process.argv[2], "utf8"); } catch {} console.log(JSON.stringify({erreur:raison(t)})); }
