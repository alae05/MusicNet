// Contrat commun et objet transmis au navigateur.
class Piste {
  constructor(source, titre, artiste, details = {}) {
    this.source = source;
    this.titre = titre || "Titre inconnu";
    this.artiste = artiste || "Artiste inconnu";
    Object.assign(this, details);
  }
}

class Provider {
  constructor(nom) { this.nom = nom; }
  async charger(demo) { throw new Error("Méthode à implémenter"); }
}

async function lireJSON(url) {
  const reponse = await fetch(url, { signal: AbortSignal.timeout(7000) });
  if (!reponse.ok) throw new Error("HTTP " + reponse.status);
  return reponse.json();
}

class AppleProvider extends Provider {
  constructor() { super("Apple"); }
  async charger(demo) {
    const json = demo ? { feed: { entry: [
      {"im:name":{label:"Atlas bleu"}, "im:artist":{label:"Studio fictif A"}}
    ] } } : await lireJSON("https://itunes.apple.com/us/rss/topsongs/limit=10/json");
    return json.feed.entry.map(p => new Piste(this.nom, p["im:name"]?.label, p["im:artist"]?.label, {
      photo: p["im:image"]?.at(-1)?.label,
      album: p["im:collection"]?.["im:name"]?.label,
      genre: p.category?.attributes?.term,
      prix: p["im:price"]?.label,
      sortie: p["im:releaseDate"]?.attributes?.label,
      droits: p.rights?.label,
      lien: p.link?.[0]?.attributes?.href
    }));
  }
}

class DeezerProvider extends Provider {
  constructor() { super("Deezer"); }
  async charger(demo) {
    const json = demo ? { data: [
      {title:"Atlas rouge", artist:{name:"Studio fictif B"}, album:{title:"Exemple"}}
    ] } : await lireJSON("https://api.deezer.com/chart/0/tracks?limit=10");
    return json.data.slice(0,10).map(p => new Piste(this.nom, p.title, p.artist?.name, {
      photo: p.album?.cover_medium, album: p.album?.title, lien: p.link
    }));
  }
}


class Catalogue {
  constructor(providers, cache = null) { this.providers = providers; this.cache = cache; }

  async getTop(source, demo) {
    const actifs = this.providers.filter(p => source === "Tous" || source === p.nom);
    if (!actifs.length) throw new RangeError("Source inconnue");
    // Les appels commencent ensemble. Un échec ne masque pas les autres.
    const reponses = await Promise.allSettled(actifs.map(async p =>
      this.cache ? this.cache.charger(p, demo) : { pistes: await p.charger(demo) }
    ));
    return reponses.map((r, i) => r.status === "fulfilled"
      ? { source: actifs[i].nom, ...r.value }
      : { source: actifs[i].nom, pistes: [], erreur: "Source indisponible ou données invalides." });
  }
}

module.exports = { Catalogue, AppleProvider, DeezerProvider };
