import "dotenv/config";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import mysql from "mysql2/promise";
import { categorizeMotorcycle } from "../src/data/motorCategories.js";

const PORT = Number(process.env.PORT || 3001);
const WEB_ROOT = path.resolve("dist");
const MODEL_YEAR = 2024;
const CACHE_MAX_AGE_MS = 24 * 60 * 60 * 1000;
const IMAGE_CACHE_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;
const MOTOR_API_BASE =
  "https://vpic.nhtsa.dot.gov/api/vehicles/getmodelsformakeyear";
const MOTOR_MAKES = ["HONDA", "YAMAHA", "KAWASAKI", "SUZUKI"];
const EXCLUDED_MOTOR_MODELS = new Set([
  "HONDA:CRF450X",
  "SUZUKI:BURGMAN 400",
]);
const MOTOR_IMAGE_OVERRIDES = {
  "HONDA:CB300R": {
    imageUrl:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b5/2022_Honda_CB300R.png/960px-2022_Honda_CB300R.png",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:2022_Honda_CB300R.png",
    credit: "Chanokchon",
    license: "CC BY-SA 4.0",
  },
};
const COMMONS_API_URL = "https://commons.wikimedia.org/w/api.php";

const pool = mysql.createPool({
  host: process.env.DB_HOST || process.env.MYSQLHOST || "127.0.0.1",
  port: Number(process.env.DB_PORT || process.env.MYSQLPORT || 3306),
  user: process.env.DB_USER || process.env.MYSQLUSER || "root",
  password: process.env.DB_PASSWORD || process.env.MYSQLPASSWORD || "",
  database: process.env.DB_NAME || process.env.MYSQLDATABASE || "motodeal_db",
  waitForConnections: true,
  connectionLimit: 10,
});

const setCorsHeaders = (response) => {
  response.setHeader("Access-Control-Allow-Origin", "*");
  response.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  response.setHeader("Access-Control-Allow-Headers", "Content-Type");
  response.setHeader("Content-Type", "application/json; charset=utf-8");
  response.setHeader("X-Content-Type-Options", "nosniff");
};

const sendJson = (response, status, payload) => {
  response.statusCode = status;
  response.end(JSON.stringify(payload));
};

const createSchemaIfMissing = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS motorcycle_models (
      make_id INT UNSIGNED NOT NULL,
      model_id INT UNSIGNED NOT NULL,
      make_name VARCHAR(120) NOT NULL,
      model_name VARCHAR(150) NOT NULL,
      model_year SMALLINT UNSIGNED NOT NULL,
      vehicle_type VARCHAR(80) NOT NULL,
      source VARCHAR(60) NOT NULL DEFAULT 'NHTSA vPIC',
      synced_at DATETIME(3) NOT NULL,
      image_url TEXT NULL,
      image_source_url TEXT NULL,
      image_credit VARCHAR(500) NULL,
      image_license VARCHAR(120) NULL,
      image_checked_at DATETIME(3) NULL,
      PRIMARY KEY (make_id, model_id, model_year),
      INDEX idx_motorcycle_brand_year (make_name, model_year),
      INDEX idx_motorcycle_name (model_name)
    ) ENGINE=InnoDB
  `);
};

const CONTENT_TYPES = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webmanifest": "application/manifest+json",
  ".webp": "image/webp",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

const serveFrontend = async (request, response, pathname) => {
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.statusCode = 405;
    response.setHeader("Allow", "GET, HEAD");
    response.end();
    return;
  }

  let decodedPath;
  try {
    decodedPath = decodeURIComponent(pathname);
  } catch {
    response.statusCode = 400;
    response.end("Invalid URL path");
    return;
  }

  const requestedPath = path.resolve(WEB_ROOT, `.${decodedPath}`);
  if (
    requestedPath !== WEB_ROOT &&
    !requestedPath.startsWith(`${WEB_ROOT}${path.sep}`)
  ) {
    response.statusCode = 403;
    response.end("Forbidden");
    return;
  }

  let filePath = requestedPath;
  let content;
  try {
    content = await readFile(filePath);
  } catch (error) {
    if (error.code !== "ENOENT" && error.code !== "EISDIR") throw error;

    if (path.extname(decodedPath)) {
      response.statusCode = 404;
      response.end("Not found");
      return;
    }

    filePath = path.join(WEB_ROOT, "index.html");
    content = await readFile(filePath);
  }

  response.statusCode = 200;
  response.setHeader(
    "Content-Type",
    CONTENT_TYPES[path.extname(filePath).toLowerCase()] || "application/octet-stream",
  );
  const isVersionedAsset =
    path.relative(WEB_ROOT, filePath).startsWith(`assets${path.sep}`) &&
    /-[\w-]{8,}\./.test(path.basename(filePath));
  response.setHeader(
    "Cache-Control",
    isVersionedAsset ? "public, max-age=31536000, immutable" : "no-cache",
  );
  response.end(request.method === "HEAD" ? undefined : content);
};

const getCachedModels = async () => {
  const [rows] = await pool.query(
    `SELECT make_id AS makeId,
            model_id AS id,
            make_name AS brand,
            model_name AS name,
            model_year AS year,
            vehicle_type AS category,
            source,
            synced_at AS syncedAt,
            image_url AS imageUrl,
            image_source_url AS imageSourceUrl,
            image_credit AS imageCredit,
            image_license AS imageLicense
     FROM motorcycle_models
     WHERE model_year = ?
     ORDER BY make_name, model_name`,
    [MODEL_YEAR],
  );
  return rows;
};

const syncModelsFromNhtsa = async () => {
  const responses = await Promise.all(
    MOTOR_MAKES.map(async (make) => {
      const url = `${MOTOR_API_BASE}/make/${encodeURIComponent(make.toLowerCase())}/modelyear/${MODEL_YEAR}/vehicletype/motorcycle?format=json`;
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`NHTSA vPIC merespons ${response.status} untuk ${make}.`);
      }

      const payload = await response.json();
      if (!Array.isArray(payload.Results)) {
        throw new Error(`Format data NHTSA vPIC untuk ${make} tidak valid.`);
      }
      return payload.Results;
    }),
  );

  const modelsById = new Map();
  responses.flat().forEach((model) => {
    if (
      Number.isInteger(model.Make_ID) &&
      Number.isInteger(model.Model_ID) &&
      model.Make_Name &&
      model.Model_Name
    ) {
      modelsById.set(`${model.Make_ID}:${model.Model_ID}`, model);
    }
  });
  const models = Array.from(modelsById.values());
  if (models.length === 0) {
    throw new Error("NHTSA vPIC tidak mengembalikan data model motor.");
  }

  const syncedAt = new Date();
  const values = models.flatMap((model) => [
    model.Make_ID,
    model.Model_ID,
    model.Make_Name,
    model.Model_Name,
    MODEL_YEAR,
    model.VehicleTypeName || "Motorcycle",
    "NHTSA vPIC",
    syncedAt,
  ]);
  const valueGroups = models.map(() => "(?, ?, ?, ?, ?, ?, ?, ?)").join(", ");
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();
    await connection.query(
      `INSERT INTO motorcycle_models
         (make_id, model_id, make_name, model_name, model_year, vehicle_type, source, synced_at)
       VALUES ${valueGroups}
       ON DUPLICATE KEY UPDATE
         make_name = VALUES(make_name),
         model_name = VALUES(model_name),
         vehicle_type = VALUES(vehicle_type),
         source = VALUES(source),
         synced_at = VALUES(synced_at)`,
      values,
    );
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

const isDisplayablePhoto = (model) => {
  const photoReferences = [
    model.imageUrl,
    model.imageSourceUrl,
    model.imageCredit,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  return Boolean(model.imageUrl) && !/\.pdf(?:[/?#]|$)|\.djvu(?:[/?#]|$)|legislation\.gov\.uk/.test(photoReferences);
};

const toMotorDto = (model) => {
  const makeSlug = model.brand.toLowerCase().replace(/\s+/g, "");
  const imageOverride =
    MOTOR_IMAGE_OVERRIDES[
      `${model.brand.trim().toUpperCase()}:${model.name.trim().toUpperCase()}`
    ];
  const hasDisplayablePhoto = imageOverride || isDisplayablePhoto(model);
  return {
    id: model.id,
    makeId: model.makeId,
    name: model.name,
    brand: model.brand.charAt(0) + model.brand.slice(1).toLowerCase(),
    year: model.year,
    price: null,
    category: categorizeMotorcycle(model.name),
    vehicleType: model.category,
    image: imageOverride?.imageUrl || (hasDisplayablePhoto ? model.imageUrl : ""),
    imageSourceUrl: imageOverride?.sourceUrl || (hasDisplayablePhoto ? model.imageSourceUrl : null),
    imageCredit: imageOverride?.credit || (hasDisplayablePhoto ? model.imageCredit : null),
    imageLicense: imageOverride?.license || (hasDisplayablePhoto ? model.imageLicense : null),
    description: `${model.name} tercatat di katalog NHTSA vPIC untuk model year ${model.year}.`,
    source: model.source,
    sourceUrl: `${MOTOR_API_BASE}/make/${encodeURIComponent(makeSlug)}/modelyear/${model.year}/vehicletype/motorcycle?format=json`,
  };
};

const stripMarkup = (value) =>
  String(value || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, "\"")
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 500);

const normalizeSearchText = (value) =>
  String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

const findCommonsImage = async (model) => {
  const spacedModelName = model.name
    .replace(/([a-z])(\d)/gi, "$1 $2")
    .replace(/(\d)([a-z])/gi, "$1 $2");
  const searchTerms = new Set([
    `${model.brand} ${spacedModelName} motorcycle`,
    `${model.brand} ${spacedModelName} scooter`,
    `${model.brand} ${model.name}`,
  ]);
  const brandKey = normalizeSearchText(model.brand);
  const modelKey = normalizeSearchText(model.name);
  const modelTokens = model.name
    .match(/[a-z0-9]+/gi)
    .filter((token) => token.length >= 3);

  for (const searchTerm of searchTerms) {
    const searchUrl = new URL(COMMONS_API_URL);
    searchUrl.search = new URLSearchParams({
      action: "query",
      generator: "search",
      gsrsearch: searchTerm,
      gsrnamespace: "6",
      gsrlimit: "10",
      prop: "imageinfo",
      iiprop: "url|extmetadata",
      iiurlwidth: "640",
      format: "json",
    }).toString();

    const response = await fetch(searchUrl, {
      headers: {
        "Api-User-Agent": "MotoDealIonic/1.0 (educational motorcycle catalog)",
      },
    });
    if (!response.ok) {
      throw new Error(`Wikimedia Commons merespons ${response.status}.`);
    }

    const payload = await response.json();
    const pages = Object.values(payload.query?.pages || {})
      .filter(
        (page) =>
          page.imageinfo?.[0]?.thumburl &&
          page.imageinfo?.[0]?.mime?.startsWith("image/"),
      )
      .map((page) => {
        const info = page.imageinfo[0];
        const metadata = info.extmetadata || {};
        const identityText = normalizeSearchText(
          [page.title, metadata.ObjectName?.value].map(stripMarkup).join(" "),
        );
        const searchableText = normalizeSearchText(
          [
            identityText,
            metadata.ImageDescription?.value,
          ]
            .map(stripMarkup)
            .join(" "),
        );
        const brandMatches = searchableText.includes(brandKey);
        const exactModelMatch = identityText.includes(modelKey);
        const matchingTokens = modelTokens.filter((token) =>
          searchableText.includes(normalizeSearchText(token)),
        ).length;
        const minimumMatches = Math.min(2, modelTokens.length);
        const score = !brandMatches
          ? -1
          : exactModelMatch
            ? 100
            : modelTokens.length > 0 && matchingTokens >= minimumMatches
              ? matchingTokens
              : -1;

        return { info, score };
      })
      .filter((candidate) => candidate.score >= 0)
      .sort((left, right) => right.score - left.score);

    if (pages.length) return pages[0].info;
  }

  return null;
};

const getMotorImage = async (makeId, modelId) => {
  const [rows] = await pool.query(
    `SELECT make_id AS makeId,
            model_id AS id,
            make_name AS brand,
            model_name AS name,
            image_url AS imageUrl,
            image_source_url AS imageSourceUrl,
            image_credit AS imageCredit,
            image_license AS imageLicense,
            image_checked_at AS imageCheckedAt
     FROM motorcycle_models
     WHERE make_id = ? AND model_id = ? AND model_year = ?
     LIMIT 1`,
    [makeId, modelId, MODEL_YEAR],
  );
  const model = rows[0];
  if (!model) return null;

  const recentlyChecked =
    model.imageCheckedAt &&
    Date.now() - new Date(model.imageCheckedAt).getTime() < IMAGE_CACHE_MAX_AGE_MS;
  if (model.imageUrl) {
    if (isDisplayablePhoto(model)) {
      return {
        image: model.imageUrl,
        imageSourceUrl: model.imageSourceUrl,
        imageCredit: model.imageCredit,
        imageLicense: model.imageLicense,
      };
    }

    await pool.execute(
      `UPDATE motorcycle_models
       SET image_url = NULL, image_source_url = NULL, image_credit = NULL,
           image_license = NULL, image_checked_at = NOW(3)
       WHERE make_id = ? AND model_id = ? AND model_year = ?`,
      [makeId, modelId, MODEL_YEAR],
    );
    return { image: null };
  }
  if (recentlyChecked) return { image: null };

  let imageInfo;
  try {
    imageInfo = await findCommonsImage(model);
  } catch (error) {
    await pool.execute(
      `UPDATE motorcycle_models
       SET image_checked_at = NOW(3)
       WHERE make_id = ? AND model_id = ? AND model_year = ?`,
      [makeId, modelId, MODEL_YEAR],
    );
    throw error;
  }
  const metadata = imageInfo?.extmetadata || {};
  const image = imageInfo?.thumburl || null;
  const imageSourceUrl = imageInfo?.descriptionurl || null;
  const imageCredit =
    stripMarkup(metadata.Artist?.value || metadata.Credit?.value) || null;
  const imageLicense = stripMarkup(metadata.LicenseShortName?.value) || null;

  await pool.execute(
    `UPDATE motorcycle_models
     SET image_url = ?, image_source_url = ?, image_credit = ?, image_license = ?, image_checked_at = NOW(3)
     WHERE make_id = ? AND model_id = ? AND model_year = ?`,
    [image, imageSourceUrl, imageCredit, imageLicense, makeId, modelId, MODEL_YEAR],
  );

  if (image) {
    return { image, imageSourceUrl, imageCredit, imageLicense };
  }
  return { image: null };
};

const getMotors = async () => {
  let models = await getCachedModels();
  const latestSyncTime = models.reduce(
    (latest, model) => Math.max(latest, new Date(model.syncedAt).getTime()),
    0,
  );
  const cacheIsFresh =
    models.length > 0 && Date.now() - latestSyncTime < CACHE_MAX_AGE_MS;
  let stale = false;

  if (!cacheIsFresh) {
    try {
      await syncModelsFromNhtsa();
      models = await getCachedModels();
    } catch (error) {
      if (models.length === 0) throw error;
      stale = true;
      console.error("NHTSA sync failed; serving previously synced database records.", error);
    }
  }

  return {
    motors: models
      .filter(
        (model) =>
          !EXCLUDED_MOTOR_MODELS.has(
            `${model.brand.trim().toUpperCase()}:${model.name.trim().toUpperCase()}`,
          ),
      )
      .map(toMotorDto),
    stale,
    lastSyncedAt: models[0]?.syncedAt || null,
  };
};

const server = createServer(async (request, response) => {
  setCorsHeaders(response);
  if (request.method === "OPTIONS") {
    response.statusCode = 204;
    response.end();
    return;
  }

  const pathname = new URL(request.url, `http://${request.headers.host || "localhost"}`).pathname;
  const imageRoute = pathname.match(/^\/api\/motors\/(\d+)\/(\d+)\/image$/);
  try {
    if (request.method === "GET" && pathname === "/api/health") {
      await pool.query("SELECT 1");
      sendJson(response, 200, { status: "ok", database: "connected" });
      return;
    }

    if (request.method === "GET" && pathname === "/api/motors") {
      sendJson(response, 200, await getMotors());
      return;
    }

    if (request.method === "GET" && imageRoute) {
      const image = await getMotorImage(Number(imageRoute[1]), Number(imageRoute[2]));
      sendJson(
        response,
        image ? 200 : 404,
        image || { error: "Model motor tidak ditemukan." },
      );
      return;
    }

    if (pathname.startsWith("/api/")) {
      sendJson(response, 404, { error: "Endpoint tidak ditemukan." });
      return;
    }

    await serveFrontend(request, response, pathname);
  } catch (error) {
    console.error("API request failed.", error);
    if (pathname.startsWith("/api/")) {
      sendJson(response, 500, {
        error: imageRoute
          ? "Foto motor gagal dimuat dari Wikimedia Commons."
          : "Katalog gagal dimuat. Periksa koneksi backend dan database.",
      });
    } else {
      response.statusCode = 500;
      response.end("Application failed to load");
    }
  }
});

const startServer = async () => {
  await pool.query("SELECT 1");
  await createSchemaIfMissing();
  server.listen(PORT, "0.0.0.0", () => {
    console.log(`MotoDeal berjalan di port ${PORT}`);
  });
};

startServer().catch(async (error) => {
  console.error("Tidak dapat memulai MotoDeal API. Pastikan MySQL aktif dan schema sudah diimpor.", error);
  await pool.end();
  process.exitCode = 1;
});

const shutdown = async () => {
  server.close();
  await pool.end();
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
