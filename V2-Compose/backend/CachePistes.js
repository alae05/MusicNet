const { createClient } = require("redis");

function connecterRedis(url) {
  if (!url) return null;
  const client = createClient({
    url,
    disableOfflineQueue: true,
    commandOptions: { timeout: 600 },
    socket: { connectTimeout: 1000, reconnectStrategy: n => Math.min(500 * (n + 1), 5000) }
  });
  client.on("error", err => console.warn("Redis indisponible", err.code || err.message));
  client.connect().catch(err => console.warn("Connexion Redis", err.message));
  return client;
}

class CachePistes {
  constructor(client, ttl = 300) {
    this.client = client;
    this.ttl = Number.isSafeInteger(ttl) && ttl > 0 ? ttl : 300;
    this.enCours = new Map();
  }

  charger(provider, demo) {
    const cle = "portail:v2:top:" + provider.nom + (demo ? ":demo" : ":live");
    if (!this.enCours.has(cle)) {
      const travail = this.lire(cle, provider, demo).finally(() => this.enCours.delete(cle));
      this.enCours.set(cle, travail);
    }
    return this.enCours.get(cle);
  }

  async lire(cle, provider, demo) {
    const valide = pistes => Array.isArray(pistes) && pistes.length > 0 &&
      pistes.every(p => p?.source === provider.nom && typeof p.titre === "string");
    let cache = "BYPASS";
    if (this.client?.isReady) {
      try {
        const donnees = await this.client.get(cle);
        cache = "MISS";
        if (donnees) {
          const pistes = JSON.parse(donnees);
          if (valide(pistes)) return { pistes, cache: "HIT" };
        }
      } catch (e) {
        console.warn("Lecture du cache impossible", cle, e.message);
      }
    }
    const pistes = await provider.charger(demo);
    if (cache === "MISS" && valide(pistes)) {
      try {
        await this.client.setEx(cle, this.ttl, JSON.stringify(pistes));
      } catch (e) {
        console.warn("Écriture du cache impossible", cle, e.message);
        cache = "BYPASS";
      }
    }
    return { pistes, cache };
  }
}

module.exports = { CachePistes, connecterRedis };
