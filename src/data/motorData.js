import axios from "axios";

export const categories = ["Motorcycle"];

const API_BASE_URL = (
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? "http://localhost:3001" : "")
).replace(/\/+$/, "");

let cachedMotors = null;
let motorRequest = null;

const PRICE_BY_DISPLACEMENT = [
  { maximum: 125, price: 28_000_000 },
  { maximum: 250, price: 55_000_000 },
  { maximum: 400, price: 110_000_000 },
  { maximum: 650, price: 190_000_000 },
  { maximum: 900, price: 280_000_000 },
  { maximum: 1200, price: 420_000_000 },
  { maximum: Infinity, price: 550_000_000 },
];

const PRICE_BY_CATEGORY = {
  "ATV/UTV": 180_000_000,
  "Elektrik/Hybrid": 220_000_000,
  Matic: 35_000_000,
  "Sport": 100_000_000,
  "Trail/Adventure": 125_000_000,
  Cruiser: 150_000_000,
  Touring: 250_000_000,
  "Naked/Standard": 75_000_000,
  Lainnya: 75_000_000,
};

const MODEL_PRICE_ESTIMATES = new Map([
  ["HONDA:ADV160", 37_000_000],
]);

const ENGINE_SIZE_ALIASES = [
  [/\b(?:YZF-)?R1\b/i, 1000],
  [/\bR3\b/i, 321],
  [/\bR6\b/i, 600],
  [/\bR7\b/i, 689],
  [/\bR9\b/i, 890],
  [/\bMT-03\b/i, 321],
  [/\bMT-07\b/i, 689],
  [/\bMT-09\b/i, 890],
  [/\bMT-10\b/i, 998],
];

const getEngineDisplacement = (name = "") => {
  const alias = ENGINE_SIZE_ALIASES.find(([pattern]) => pattern.test(name));
  if (alias) return alias[1];

  const numericModelSize = name.match(/\d{2,4}/);
  const displacement = numericModelSize ? Number(numericModelSize[0]) : 0;
  return displacement >= 50 && displacement <= 2500 ? displacement : 0;
};

export const estimateMotorPrice = (motor) => {
  const modelKey = `${motor.brand.trim().toUpperCase()}:${motor.name
    .replace(/[^a-z0-9]/gi, "")
    .toUpperCase()}`;
  if (MODEL_PRICE_ESTIMATES.has(modelKey)) {
    return MODEL_PRICE_ESTIMATES.get(modelKey);
  }

  const displacement = getEngineDisplacement(motor.name);
  if (!displacement) {
    return PRICE_BY_CATEGORY[motor.category] || PRICE_BY_CATEGORY.Lainnya;
  }

  return (
    PRICE_BY_DISPLACEMENT.find(({ maximum }) => displacement <= maximum)?.price ||
    PRICE_BY_CATEGORY.Lainnya
  );
};

export const fetchMotorData = () => {
  if (cachedMotors) return Promise.resolve(cachedMotors);
  if (motorRequest) return motorRequest;

  motorRequest = axios
    .get(`${API_BASE_URL}/api/motors`)
    .then(({ data: payload }) => {
      if (!Array.isArray(payload.motors)) {
        throw new Error("Format data katalog dari backend tidak valid.");
      }

      return {
        motors: payload.motors.map((motor) => ({
          ...motor,
          price: motor.price ?? estimateMotorPrice(motor),
          priceIsEstimate: motor.price == null,
        })),
        stale: payload.stale === true,
        lastSyncedAt: payload.lastSyncedAt || null,
      };
    })
    .then((result) => {
      cachedMotors = result;
      return result;
    })
    .catch((error) => {
      motorRequest = null;
      if (error.response?.data?.error) {
        throw new Error(error.response.data.error);
      }
      if (error.code === "ERR_NETWORK") {
        throw new Error(
          `Backend MotoDeal tidak dapat diakses di ${API_BASE_URL}. Pastikan layanan backend sedang berjalan.`,
        );
      }
      throw error;
    });

  return motorRequest;
};
