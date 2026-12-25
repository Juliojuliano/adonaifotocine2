const crypto = require("crypto");
const { put, head } = require("@vercel/blob");

// A Cloudinary bloqueia a listagem pública de fotos por tag nesta conta
// (erro "Resources of type list are restricted"), então guardamos aqui —
// num único arquivo JSON no Vercel Blob — a lista de eventos publicados
// pelo painel do fotógrafo. O site (assets/js/main.js) lê esse arquivo
// para montar a galeria; o painel (admin/js/upload.js) escreve nele
// depois que as fotos já foram enviadas ao Cloudinary com sucesso.
const MANIFEST_PATHNAME = "adonai-gallery-manifest.json";
const MAX_BODY_BYTES = 64 * 1024;
const MAX_PHOTOS_PER_EVENT = 100;
const MAX_EVENTS = 500;
const ALLOWED_CATEGORIES = new Set(["casamento", "pre-wedding", "making-of", "eventos"]);
const ALLOWED_FORMATS = new Set(["jpg", "jpeg", "png", "webp", "avif", "gif"]);

async function readManifest() {
  try {
    const blob = await head(MANIFEST_PATHNAME, {
      token: process.env.BLOB_READ_WRITE_TOKEN
    });
    const response = await fetch(blob.url, { cache: "no-store" });
    if (!response.ok) return { events: [] };
    const data = await response.json();
    return { events: Array.isArray(data.events) ? data.events.slice(0, MAX_EVENTS) : [] };
  } catch (err) {
    return { events: [] };
  }
}

async function writeManifest(manifest) {
  await put(MANIFEST_PATHNAME, JSON.stringify(manifest), {
    access: "public",
    contentType: "application/json",
    addRandomSuffix: false,
    allowOverwrite: true,
    token: process.env.BLOB_READ_WRITE_TOKEN
  });
}

function isAuthorized(req) {
  const expected = process.env.ADMIN_PASSWORD_SHA256 || "";
  const provided = String(req.headers["x-admin-password"] || "");
  if (!expected || provided.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(provided), Buffer.from(expected));
}

function bodyTooLarge(req) {
  const length = Number(req.headers["content-length"] || 0);
  return Number.isFinite(length) && length > MAX_BODY_BYTES;
}

function cleanPhotos(photos) {
  if (!Array.isArray(photos) || photos.length === 0 || photos.length > MAX_PHOTOS_PER_EVENT) {
    return null;
  }
  const cleaned = [];
  for (const photo of photos) {
    const publicId = String((photo && photo.publicId) || "").trim();
    const format = String((photo && photo.format) || "jpg").toLowerCase();
    // publicId do Cloudinary: letras, números, hífen, sublinhado e barras de pasta.
    if (!/^[A-Za-z0-9][A-Za-z0-9/_-]{0,299}$/.test(publicId) || publicId.includes("..")) return null;
    if (!ALLOWED_FORMATS.has(format)) return null;
    cleaned.push({ publicId, format });
  }
  return cleaned;
}

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");

  try {
    if (req.method === "GET") {
      const manifest = await readManifest();
      res.status(200).json(manifest);
      return;
    }

    if (req.method !== "POST" && req.method !== "DELETE") {
      res.setHeader("Allow", "GET, POST, DELETE");
      res.status(405).json({ error: "Método não suportado." });
      return;
    }

    if (bodyTooLarge(req)) {
      res.status(413).json({ error: "Requisição muito grande." });
      return;
    }

    if (!isAuthorized(req)) {
      res.status(401).json({ error: "Acesso não autorizado." });
      return;
    }

    if (req.method === "POST") {
      const { eventName, eventDate, category, photos } = req.body || {};
      const name = String(eventName || "").trim();
      const date = String(eventDate || "").trim();
      const cleanedPhotos = cleanPhotos(photos);

      if (
        name.length < 2 ||
        name.length > 200 ||
        !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        Number.isNaN(Date.parse(`${date}T00:00:00Z`)) ||
        !ALLOWED_CATEGORIES.has(category) ||
        !cleanedPhotos
      ) {
        res.status(400).json({ error: "Dados do evento inválidos." });
        return;
      }

      const manifest = await readManifest();
      manifest.events.unshift({
        id: `${Date.now()}`,
        eventName: name,
        eventDate: date,
        category,
        photos: cleanedPhotos,
        createdAt: new Date().toISOString()
      });
      manifest.events = manifest.events.slice(0, MAX_EVENTS);

      await writeManifest(manifest);
      res.status(200).json({ ok: true, totalEvents: manifest.events.length });
      return;
    }

    // DELETE
    const { eventId, publicId } = req.body || {};
    if (!/^\d{1,20}$/.test(String(eventId || "")) || !String(publicId || "").trim()) {
      res.status(400).json({ error: "Dados incompletos para excluir a foto." });
      return;
    }

    const manifest = await readManifest();
    const event = manifest.events.find((e) => e.id === String(eventId));
    if (!event || !Array.isArray(event.photos)) {
      res.status(404).json({ error: "Evento não encontrado." });
      return;
    }

    const beforeCount = event.photos.length;
    event.photos = event.photos.filter((p) => p.publicId !== publicId);
    if (event.photos.length === beforeCount) {
      res.status(404).json({ error: "Foto não encontrada neste evento." });
      return;
    }
    if (event.photos.length === 0) {
      manifest.events = manifest.events.filter((e) => e.id !== event.id);
    }

    await writeManifest(manifest);
    res.status(200).json({ ok: true, totalEvents: manifest.events.length });
  } catch (err) {
    console.error("[api/gallery] erro interno");
    res.status(500).json({ error: "Erro interno. Tente novamente." });
  }
};
