class MusicController {
  constructor(catalogue) {
    this.catalogue = catalogue;
  }

  async getTop(req, res) {
    const source = req.query.source ?? "Tous";
    const demo = req.query.demo === "1";

    try {
      const groupes = await this.catalogue.getTop(source, demo);
      return res.set("Cache-Control", "no-store").json(groupes);
    } catch (error) {
      const status = error instanceof RangeError ? 400 : 500;
      return res.status(status).json({ message: "Chargement impossible" });
    }
  }
}

module.exports = MusicController;
