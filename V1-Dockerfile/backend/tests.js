const test = require("node:test");
const assert = require("node:assert/strict");
const {Catalogue, AppleProvider, DeezerProvider} = require("./providers");
const c = new Catalogue([new AppleProvider(), new DeezerProvider()]);
test("conversion des réponses", async () => {
  const groupes = await c.getTop("Tous",true);
  assert.equal(groupes.length, 2);
  assert.equal(groupes[0].pistes[0].titre,"Atlas bleu");
  assert.equal(groupes[1].pistes[0].artiste,"Studio fictif B");
});
test("filtrage et validation",async ()=>{
  assert.equal((await c.getTop("Apple",true)).length,1);
  await assert.rejects(c.getTop("Inconnu",true),RangeError);
});
test("panne partielle",async ()=>{
  const panne = {nom:"Erreur", async charger(){throw Error()}};
  const r = await new Catalogue([panne,new DeezerProvider()]).getTop("Tous",true);
  assert.ok(r[0].erreur);
  assert.equal(r[1].pistes.length,1);
});


const MusicController = require("./MusicController");

function reponseTest() {
  return {
    code: 200,
    headers: {},
    status(code) { this.code = code; return this; },
    set(key, value) { this.headers[key] = value; return this; },
    json(body) { this.body = body; return this; }
  };
}

test("MusicController : valeurs par défaut et filtre de démonstration", async () => {
  const appels = [];
  const groupes = [{ source: "Apple", pistes: [] }];
  const controller = new MusicController({
    async getTop(source, demo) {
      appels.push([source, demo]);
      return groupes;
    }
  });
  for (const query of [{}, { source: "Apple", demo: "1" }]) {
    const res = reponseTest();
    await controller.getTop({ query }, res);
    assert.equal(res.code, 200);
    assert.equal(res.headers["Cache-Control"], "no-store");
    assert.deepEqual(res.body, groupes);
  }
  assert.deepEqual(appels, [["Tous", false], ["Apple", true]]);
});

for (const [erreur, code] of [[new RangeError(), 400], [new Error(), 500]]) {
  test("MusicController : HTTP " + code, async () => {
    const controller = new MusicController({ async getTop() { throw erreur; } });
    const res = reponseTest();
    await controller.getTop({ query: {} }, res);
    assert.equal(res.code, code);
    assert.deepEqual(res.body, { message: "Chargement impossible" });
  });
}

const {CachePistes} = require("./CachePistes");

test("Redis : séparation Apple, Deezer et démo, TTL et requêtes simultanées", async () => {
  const valeurs = new Map();
  const client = {
    isReady:true, get: cle => valeurs.get(cle),
    setEx(cle, ttl, data) { valeurs.set(cle, data); this.ttl = ttl; }
  };
  let appels = 0;
  const fournisseurs = ["Apple","Deezer"].map(nom => ({
    nom, async charger() { appels++; return [{source:nom, titre:nom}]; }
  }));
  const service = new Catalogue(fournisseurs, new CachePistes(client, 12));
  const [premier] = await Promise.all([service.getTop("Tous",false), service.getTop("Tous",false)]);
  assert.deepEqual(premier.map(g=>g.cache), ["MISS","MISS"]);
  assert.equal(client.ttl, 12);
  const second = await service.getTop("Tous",false);
  assert.deepEqual(second.map(g=>g.cache), ["HIT","HIT"]);
  assert.equal(appels,2);
  assert.equal((await service.getTop("Apple",true))[0].cache,"MISS");
  assert.equal(valeurs.size,3);
});

test("Redis : panne de lecture ou écriture, réponse du fournisseur conservée", async () => {
  for (const client of [
    {isReady:false},
    {isReady:true, get(){throw Error("indisponible");}},
    {isReady:true, get(){return null;},setEx(){throw Error("indisponible");}}
  ]) {
    const r = await new CachePistes(client).charger(new AppleProvider(),true);
    assert.equal(r.cache,"BYPASS");
    assert.equal(r.pistes[0].titre,"Atlas bleu");
  }
});

test("Redis : aucun stockage en cas de panne du fournisseur", async () => {
  let ecritures=0;
  const cache=new CachePistes({isReady:true,get:()=>null,setEx(){ecritures++;}});
  await assert.rejects(cache.charger({nom:"Apple",async charger(){throw Error("503");}},false));
  assert.equal(ecritures,0);
});
