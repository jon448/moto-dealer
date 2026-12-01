import axios from "axios";
import { afterEach, expect, test, vi } from "vitest";

vi.mock("axios", () => ({ default: { get: vi.fn() } }));

afterEach(() => {
  axios.get.mockReset();
  vi.resetModules();
});

test("loads actual motorcycle model records from the database backend", async () => {
  const motor = {
    id: 3214,
    name: "YZF-R1",
    brand: "Yamaha",
    category: "Motorcycle",
    price: null,
    source: "NHTSA vPIC",
  };
  axios.get.mockResolvedValue({ data: { motors: [motor], stale: false } });

  const { fetchMotorData } = await import("./motorData");
  const result = await fetchMotorData();

  expect(axios.get).toHaveBeenCalledTimes(1);
  expect(axios.get.mock.calls[0][0]).toContain("/api/motors");
  expect(result.motors).toEqual([
    { ...motor, price: 420_000_000, priceIsEstimate: true },
  ]);
  expect(result.stale).toBe(false);
});

test("keeps a valid backend price instead of replacing it with an estimate", async () => {
  const motor = {
    id: 4321,
    name: "CRF450X",
    brand: "Honda",
    category: "Trail/Adventure",
    price: 175_000_000,
    source: "NHTSA vPIC",
  };
  axios.get.mockResolvedValue({ data: { motors: [motor], stale: false } });

  const { fetchMotorData } = await import("./motorData");
  const result = await fetchMotorData();

  expect(result.motors[0]).toMatchObject({
    price: 175_000_000,
    priceIsEstimate: false,
  });
});

test("uses a localized estimate for Honda ADV160 instead of the displacement default", async () => {
  axios.get.mockResolvedValue({
    data: {
      motors: [
        {
          id: 501,
          name: "ADV160",
          brand: "Honda",
          category: "Matic",
          price: null,
        },
      ],
      stale: false,
    },
  });

  const { fetchMotorData } = await import("./motorData");
  const result = await fetchMotorData();

  expect(result.motors[0].price).toBe(37_000_000);
  expect(result.motors[0].priceIsEstimate).toBe(true);
});

test("surfaces backend errors instead of displaying sample catalog records", async () => {
  axios.get.mockRejectedValue({
    response: { data: { error: "Database belum siap." } },
  });

  const { fetchMotorData } = await import("./motorData");

  await expect(fetchMotorData()).rejects.toThrow("Database belum siap.");
});
