// Art gallery - loads data/artworks.json (the list of ids), then data/<id>.json
// for each piece, and shows them newest first as: image, title, description, links.
//
// Descriptions come live from Pinterest: the page asks Pinterest's public
// widget endpoint (the one its embed buttons use - it allows requests from any
// site, so this works on GitHub Pages) for every pin linked in the JSON files.
// The JSON "description" is only a fallback if Pinterest doesn't answer.
//
// Search: a word that is a tag (color / style / type) shows only pieces with that
// tag - "black" shows everything tagged black. Other words search titles and
// descriptions. Every word must match, so "black sketch" = black AND sketch.

const SECTIONS = ["color", "tags", "type"];
const PINTEREST_API = "https://widgets.pinterest.com/v3/pidgets/pins/info/?pin_ids=";

let artworks = [];
let allTags = new Set();

const $ = (id) => document.getElementById(id);

// ---------- Loading ----------

async function loadJSON(url) {
  const res = await fetch(url, { cache: "no-cache" });
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return res.json();
}

async function loadArtworks() {
  const manifest = await loadJSON("data/artworks.json");
  const results = await Promise.allSettled(
    manifest.artworks.map((id) => loadJSON(`data/${encodeURIComponent(id)}.json`))
  );
  return results
    .filter((r) => {
      if (r.status === "rejected") console.warn("Skipped artwork:", r.reason);
      return r.status === "fulfilled";
    })
    .map((r) => normalize(r.value));
}

function normalize(a) {
  const tags = SECTIONS.flatMap((s) => (a.tags?.[s] || []).map((t) => String(t).trim().toLowerCase()).filter(Boolean));
  const pinterest = a.pinterest || "";
  return {
    id: String(a.id ?? ""),
    title: a.title || "Untitled",
    image: a.image || "",
    date: a.date || "",
    description: a.description || "",
    pinterest,
    pinId: (pinterest.match(/\/pin\/(?:[^/]*--)?(\d+)/) || [])[1] || "",
    instagram: a.instagram || "",
    tags,
    node: null, // the rendered <article>
  };
}

// Fetch descriptions (and a fallback image) for every linked pin, 50 per request.
async function loadPinterest() {
  const withPins = artworks.filter((a) => a.pinId);
  const ids = [...new Set(withPins.map((a) => a.pinId))];
  const pins = new Map();

  for (let i = 0; i < ids.length; i += 50) {
    try {
      const res = await fetch(PINTEREST_API + ids.slice(i, i + 50).join(","));
      const json = await res.json();
      for (const pin of json.data || []) if (pin?.id) pins.set(String(pin.id), pin);
    } catch (err) {
      console.warn("Pinterest request failed:", err);
    }
  }

  for (const art of withPins) {
    const pin = pins.get(art.pinId);
    const desc = pin?.description?.trim();
    if (desc) art.description = desc;
    if (!art.image && pin?.images) {
      const best = pin.images.orig || pin.images["564x"] || Object.values(pin.images).pop();
      if (best?.url) art.image = best.url;
    }
    updatePiece(art);
  }
  applySearch(); // descriptions are searchable, so re-run once they arrive
}

// ---------- Rendering ----------

function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") node.className = v;
    else if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v);
  }
  for (const c of children) if (c != null) node.append(c);
  return node;
}

function renderPiece(art) {
  const links = el("div", { class: "piece-links" });
  if (art.pinterest) links.append(el("a", { class: "btn", href: art.pinterest, target: "_blank", rel: "noopener" }, "Pinterest"));
  if (art.instagram) links.append(el("a", { class: "btn", href: art.instagram, target: "_blank", rel: "noopener" }, "Instagram"));

  art.node = el(
    "article",
    { class: "piece", id: `art-${art.id}` },
    el("figure", { class: "piece-media", onclick: () => openLightbox(art) },
      el("img", {
        alt: art.title,
        loading: "lazy",
        decoding: "async",
        // Missing/broken image file: hide the frame instead of a broken-image icon.
        onerror: (e) => { e.target.closest("figure").hidden = true; console.warn(`Image not found for #${art.id}: ${art.image}`); },
        onload: (e) => { e.target.closest("figure").hidden = false; },
      })),
    el("h2", {}, art.title),
    el("p", { class: "piece-desc" }),
    links
  );
  updatePiece(art, true);
  return art.node;
}

// Fill in the parts that can change once Pinterest answers.
function updatePiece(art, waiting = false) {
  const img = art.node.querySelector("img");
  const fig = art.node.querySelector(".piece-media");
  if (art.image && img.getAttribute("src") !== art.image) img.src = art.image;
  fig.hidden = !art.image;

  const p = art.node.querySelector(".piece-desc");
  const pending = waiting && art.pinId && !art.description;
  p.classList.toggle("loading", pending);
  p.textContent = pending ? "Loading description…" : art.description;
  p.hidden = !pending && !art.description;
}

// ---------- Search ----------

const words = (text) => text.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);

// Split a query into tag terms (including multi-word tags like "line art")
// and plain text words.
function parseQuery(query) {
  let rest = " " + query.toLowerCase().trim().replace(/\s+/g, " ") + " ";
  const tagTerms = [];
  // Longest tags first, so "line art" wins over "art".
  for (const tag of [...allTags].sort((a, b) => b.length - a.length)) {
    const needle = " " + tag + " ";
    while (rest.includes(needle)) {
      tagTerms.push(tag);
      rest = rest.replace(needle, " ");
    }
  }
  return { tagTerms, textWords: words(rest) };
}

function matches(art, { tagTerms, textWords }) {
  if (!tagTerms.every((t) => art.tags.includes(t))) return false;
  if (!textWords.length) return true;
  const haystack = words(`${art.id} ${art.title} ${art.description} ${art.tags.join(" ")}`);
  return textWords.every((w) => haystack.some((h) => h.startsWith(w)));
}

function applySearch() {
  const query = $("search").value;
  const parsed = parseQuery(query);
  let shown = 0;
  for (const art of artworks) {
    const ok = matches(art, parsed);
    art.node.hidden = !ok;
    if (ok) shown++;
  }
  $("count").textContent = shown === artworks.length ? `${shown} pieces` : `${shown} of ${artworks.length}`;
  $("empty").hidden = shown > 0;

  // Keep the search in the URL (?q=black) so a search can be shared.
  const url = query.trim() ? `?q=${encodeURIComponent(query.trim())}` : location.pathname;
  history.replaceState(null, "", url);
}

// ---------- Lightbox ----------

function openLightbox(art) {
  const box = $("lightbox");
  const img = box.querySelector("img");
  img.src = art.image;
  img.alt = art.title;
  box.hidden = false;
}

// ---------- Init ----------

async function init() {
  const search = $("search");
  search.value = new URLSearchParams(location.search).get("q") || "";

  let timer;
  search.addEventListener("input", () => {
    clearTimeout(timer);
    timer = setTimeout(applySearch, 120);
  });
  $("lightbox").addEventListener("click", () => ($("lightbox").hidden = true));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") $("lightbox").hidden = true;
    if (e.key === "/" && document.activeElement !== search) {
      e.preventDefault();
      search.focus();
    }
  });

  try {
    artworks = await loadArtworks();
  } catch (err) {
    console.error(err);
    $("count").textContent = "Could not load artwork.";
    return;
  }

  const byNewest = (a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id, undefined, { numeric: true });
  artworks.sort(byNewest);
  allTags = new Set(artworks.flatMap((a) => a.tags));

  // Tag suggestions for the search box (browser autocomplete, no filter buttons).
  $("tag-list").replaceChildren(...[...allTags].sort().map((t) => el("option", { value: t })));

  $("gallery").replaceChildren(...artworks.map(renderPiece));
  applySearch();
  loadPinterest();
}

init();
