const express = require("express");

const app = express();
const PORT = Number(process.env.PORT || 3002);


const MusicController = require("./MusicController");
const { Catalogue, AppleProvider, DeezerProvider } = require("./providers");
const { CachePistes, connecterRedis } = require("./CachePistes");
const cache = new CachePistes(connecterRedis(process.env.REDIS_URL), Number(process.env.CACHE_TTL_SECONDS));
const catalogue = new Catalogue([new AppleProvider(), new DeezerProvider()], cache);

const musicController = new MusicController(catalogue);
app.get("/api/pistes", (req, res) => musicController.getTop(req, res));

// Démarrage du serveur
app.listen(PORT, () => {
  console.log(`Serveur Node.js démarré sur http://localhost:${PORT}`);
});
