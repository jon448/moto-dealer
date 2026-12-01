import { beforeEach, expect, test } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import LoginPage from "./LoginPage";
import { DEMO_ACCOUNT, isAuthenticated } from "../data/authStore";

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

const renderLogin = () =>
  render(
    <MemoryRouter initialEntries={["/login"]}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/dashboard" element={<div>Halaman Dashboard</div>} />
      </Routes>
    </MemoryRouter>,
  );

test("shows validation error when submitting wrong password", () => {
  renderLogin();

  fireEvent.change(screen.getByLabelText(/username atau email/i), {
    target: { value: DEMO_ACCOUNT.username },
  });
  fireEvent.change(screen.getByPlaceholderText(/masukkan password/i), {
    target: { value: "password-salah" },
  });
  fireEvent.click(screen.getByRole("button", { name: /masuk ke motodeal/i }));

  expect(screen.getByRole("alert")).toHaveTextContent(
    "Username/email atau password salah.",
  );
  expect(isAuthenticated()).toBe(false);
});

test("logs in with entered credentials and navigates to dashboard", () => {
  renderLogin();

  expect(screen.queryByText("Akun bawaan")).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /isi otomatis/i })).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText(/username atau email/i), {
    target: { value: DEMO_ACCOUNT.username },
  });
  fireEvent.change(screen.getByPlaceholderText(/masukkan password/i), {
    target: { value: DEMO_ACCOUNT.password },
  });
  fireEvent.click(screen.getByRole("button", { name: /masuk ke motodeal/i }));

  expect(screen.getByText("Halaman Dashboard")).toBeInTheDocument();
  expect(isAuthenticated()).toBe(true);
});

test("switches to register form and creates a new account", () => {
  renderLogin();

  fireEvent.click(screen.getByRole("button", { name: /daftar sekarang/i }));
  fireEvent.change(screen.getByLabelText(/nama lengkap/i), {
    target: { value: "Siti Aminah" },
  });
  fireEvent.change(screen.getByLabelText(/^username$/i), {
    target: { value: "siti.rider" },
  });
  fireEvent.change(screen.getByLabelText(/^email$/i), {
    target: { value: "siti@example.com" },
  });
  fireEvent.change(screen.getByPlaceholderText(/minimal 6 karakter/i), {
    target: { value: "motoku123" },
  });
  fireEvent.change(screen.getByPlaceholderText(/ulangi password/i), {
    target: { value: "motoku123" },
  });
  fireEvent.click(screen.getByRole("button", { name: /daftar & masuk/i }));

  expect(screen.getByText("Halaman Dashboard")).toBeInTheDocument();
  expect(isAuthenticated()).toBe(true);
});
