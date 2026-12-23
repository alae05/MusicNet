const grille = document.querySelector("#grille-chansons");
const compteur = document.querySelector("#compteur");
const source = document.querySelector("#source");
const demo = document.querySelector("#demo");
const actualiser = document.querySelector("#actualiser");
const etat = document.querySelector("#etat");

function ajouter(parent, tag, classe, texte) {
  const node = document.createElement(tag);
  node.className = classe;
  node.textContent = texte ?? "";
  parent.append(node);
  return node;
}

function carte(p, rang) {
  const bloc = ajouter(grille, "article", "song-card");
  const haut = ajouter(bloc, "div", "card-top");
  ajouter(haut, "span", "rank-badge", p.source + " · " + rang);
  if (p.prix) ajouter(haut, "span", "price-badge", p.prix);
  if (p.photo?.startsWith("https://")) {
    const img = ajouter(haut, "img", "");
    img.alt = p.titre;
    img.src = p.photo;
  } else ajouter(haut, "span", "initiale", p.titre[0]);
  const corps = ajouter(bloc, "div", "card-body");
  ajouter(corps, "h3", "song-title", p.titre);
  ajouter(corps, "p", "song-artist", p.artiste);
  const infos = ajouter(corps, "ul", "meta-list");
  for (const [cle,val] of Object.entries({Album:p.album, Genre:p.genre, Sortie:p.sortie, Droits:p.droits}))
    if (val) ajouter(infos, "li", "", cle + " · " + val);
  if (p.lien?.startsWith("https://")) {
    const actions = ajouter(corps, "div", "card-actions");
    const lien = ajouter(actions, "a", "btn btn-apple", "Voir sur " + p.source);
    lien.href = p.lien;
    lien.target = "_blank";
    lien.rel = "noopener noreferrer";
    const video = ajouter(actions, "a", "btn btn-youtube", "YouTube");
    video.href = "https://www.youtube.com/results?search_query=" + encodeURIComponent(p.titre+" "+p.artiste);
    video.target = "_blank";
    video.rel = "noopener noreferrer";
  }
}

async function charger() {
  actualiser.disabled = demo.disabled = source.disabled = true;
  grille.replaceChildren();
  compteur.textContent = "Chargement…";
  etat.textContent = "";
  try {
    const params = new URLSearchParams({source:source.value, demo:demo.checked?"1":"0"});
    const reponse = await fetch("/api/pistes?" + params);
    if (!reponse.ok) throw new Error();
    for (const g of await reponse.json()) {
      ajouter(etat, "span", g.erreur?"erreur":"badge", g.source+" · "+(g.erreur || g.pistes.length + (g.cache ? " · Cache " + g.cache : "")));
      g.pistes.forEach((p,i) => carte(p,i+1));
    }
    compteur.textContent = grille.children.length + " fiche(s)";
  } catch {
    compteur.textContent = "Serveur inaccessible";
  } finally {
    actualiser.disabled = demo.disabled = source.disabled = false;
  }
}
source.onchange = demo.onchange = actualiser.onclick = charger;
charger();
