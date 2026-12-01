import { beforeEach, expect, test } from "vitest";
import {
  authenticateUser,
  DEMO_ACCOUNT,
  getCurrentUser,
  getRememberedIdentifier,
  isAuthenticated,
  logoutUser,
  registerUser,
} from "./authStore";

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

test("authenticates with default username and password", () => {
  const result = authenticateUser(DEMO_ACCOUNT.username, DEMO_ACCOUNT.password, true);

  expect(result.ok).toBe(true);
  expect(result.user.username).toBe(DEMO_ACCOUNT.username);
  expect(result.user.password).toBeUndefined();
  expect(isAuthenticated()).toBe(true);
  expect(getRememberedIdentifier()).toBe(DEMO_ACCOUNT.username);
});

test("authenticates with default email case-insensitively", () => {
  const result = authenticateUser("ADMIN@MOTODEAL.ID", DEMO_ACCOUNT.password, false);

  expect(result.ok).toBe(true);
  expect(getCurrentUser()?.email).toBe(DEMO_ACCOUNT.email);
  expect(getRememberedIdentifier()).toBe("");
});

test("rejects empty or invalid credentials", () => {
  expect(authenticateUser("", DEMO_ACCOUNT.password)).toEqual({
    ok: false,
    error: "Username atau email wajib diisi.",
  });
  expect(authenticateUser(DEMO_ACCOUNT.username, "")).toEqual({
    ok: false,
    error: "Password wajib diisi.",
  });
  expect(authenticateUser(DEMO_ACCOUNT.username, "salah")).toEqual({
    ok: false,
    error: "Username/email atau password salah.",
  });
  expect(isAuthenticated()).toBe(false);
});

test("registers a new user and allows login after logout", () => {
  const registered = registerUser({
    name: "Budi Santoso",
    username: "budi.moto",
    email: "budi@example.com",
    password: "rahasia123",
    confirmPassword: "rahasia123",
  });

  expect(registered.ok).toBe(true);
  expect(getCurrentUser()?.username).toBe("budi.moto");

  logoutUser();
  expect(isAuthenticated()).toBe(false);

  const loginAgain = authenticateUser("budi.moto", "rahasia123");
  expect(loginAgain.ok).toBe(true);
  expect(loginAgain.user.name).toBe("Budi Santoso");
});
