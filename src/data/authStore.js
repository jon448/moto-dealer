export const AUTH_SESSION_KEY = "motodeal-auth-session";
export const AUTH_USERS_KEY = "motodeal-users";
export const REMEMBERED_IDENTIFIER_KEY = "motodeal-remembered-username";

export const DEMO_ACCOUNT = {
  id: "admin",
  name: "Admin MotoDeal",
  username: "admin",
  email: "admin@motodeal.id",
  password: "admin123",
  phone: "+62 812-3456-7890",
  location: "Jakarta, Indonesia",
  role: "Member MotoDeal",
};

const DEFAULT_USERS = [DEMO_ACCOUNT];

const sanitizeUser = ({ password: _password, ...safeUser }) => safeUser;

const readStoredUsers = () => {
  try {
    const parsed = JSON.parse(localStorage.getItem(AUTH_USERS_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("Could not read MotoDeal users.", error);
    return [];
  }
};

const getAllUsers = () => {
  const storedUsers = readStoredUsers();
  const seen = new Set(DEFAULT_USERS.map((user) => user.username.toLowerCase()));
  const uniqueStored = storedUsers.filter((user) => {
    const key = String(user?.username || "").toLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return [...DEFAULT_USERS, ...uniqueStored];
};

const saveSession = (user, rememberMe) => {
  const serialized = JSON.stringify(sanitizeUser(user));
  if (rememberMe) {
    localStorage.setItem(AUTH_SESSION_KEY, serialized);
    sessionStorage.removeItem(AUTH_SESSION_KEY);
    localStorage.setItem(REMEMBERED_IDENTIFIER_KEY, user.username);
  } else {
    sessionStorage.setItem(AUTH_SESSION_KEY, serialized);
    localStorage.removeItem(AUTH_SESSION_KEY);
    localStorage.removeItem(REMEMBERED_IDENTIFIER_KEY);
  }
};

export const getCurrentUser = () => {
  for (const storage of [sessionStorage, localStorage]) {
    try {
      const raw = storage.getItem(AUTH_SESSION_KEY);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.username) return parsed;
    } catch (error) {
      console.error("Could not read MotoDeal session.", error);
    }
  }
  return null;
};

export const isAuthenticated = () => Boolean(getCurrentUser());

export const getRememberedIdentifier = () => {
  try {
    return localStorage.getItem(REMEMBERED_IDENTIFIER_KEY) || "";
  } catch {
    return "";
  }
};

export const authenticateUser = (identifier, password, rememberMe = true) => {
  const normalizedIdentifier = String(identifier || "").trim().toLowerCase();
  const rawPassword = String(password || "");

  if (!normalizedIdentifier) {
    return { ok: false, error: "Username atau email wajib diisi." };
  }
  if (!rawPassword) {
    return { ok: false, error: "Password wajib diisi." };
  }

  const matchedUser = getAllUsers().find(
    (user) =>
      user.username.toLowerCase() === normalizedIdentifier ||
      user.email.toLowerCase() === normalizedIdentifier,
  );

  if (!matchedUser || matchedUser.password !== rawPassword) {
    return { ok: false, error: "Username/email atau password salah." };
  }

  saveSession(matchedUser, rememberMe);
  return { ok: true, user: sanitizeUser(matchedUser) };
};

export const registerUser = ({
  name,
  username,
  email,
  password,
  confirmPassword,
  rememberMe = true,
}) => {
  const trimmedName = String(name || "").trim();
  const trimmedUsername = String(username || "").trim();
  const trimmedEmail = String(email || "").trim().toLowerCase();
  const rawPassword = String(password || "");
  const rawConfirm = String(confirmPassword || "");

  if (!trimmedName) {
    return { ok: false, error: "Nama lengkap wajib diisi." };
  }
  if (trimmedUsername.length < 3 || !/^[a-zA-Z0-9._-]+$/.test(trimmedUsername)) {
    return {
      ok: false,
      error: "Username minimal 3 karakter (hanya huruf, angka, titik, garis bawah, atau tanda hubung).",
    };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
    return { ok: false, error: "Format email tidak valid." };
  }
  if (rawPassword.length < 6) {
    return { ok: false, error: "Password minimal 6 karakter." };
  }
  if (rawPassword !== rawConfirm) {
    return { ok: false, error: "Konfirmasi password tidak cocok." };
  }

  const allUsers = getAllUsers();
  const usernameTaken = allUsers.some(
    (user) => user.username.toLowerCase() === trimmedUsername.toLowerCase(),
  );
  if (usernameTaken) {
    return { ok: false, error: "Username sudah terdaftar." };
  }

  const emailTaken = allUsers.some(
    (user) => user.email.toLowerCase() === trimmedEmail,
  );
  if (emailTaken) {
    return { ok: false, error: "Email sudah terdaftar." };
  }

  const newUser = {
    id: `user-${Date.now()}`,
    name: trimmedName,
    username: trimmedUsername,
    email: trimmedEmail,
    password: rawPassword,
    phone: "-",
    location: "Indonesia",
    role: "Member MotoDeal",
  };

  const storedUsers = readStoredUsers();
  localStorage.setItem(AUTH_USERS_KEY, JSON.stringify([...storedUsers, newUser]));
  saveSession(newUser, rememberMe);

  return { ok: true, user: sanitizeUser(newUser) };
};

export const logoutUser = () => {
  localStorage.removeItem(AUTH_SESSION_KEY);
  sessionStorage.removeItem(AUTH_SESSION_KEY);
};

export const updateCurrentUserProfile = (updates) => {
  const current = getCurrentUser();
  if (!current) return null;

  const updatedUser = {
    ...current,
    name: String(updates.name ?? current.name).trim() || current.name,
    email: String(updates.email ?? current.email).trim().toLowerCase() || current.email,
    phone: String(updates.phone ?? current.phone).trim() || current.phone,
    location: String(updates.location ?? current.location).trim() || current.location,
    role: String(updates.role ?? current.role).trim() || current.role,
  };

  const serialized = JSON.stringify(updatedUser);
  if (localStorage.getItem(AUTH_SESSION_KEY)) {
    localStorage.setItem(AUTH_SESSION_KEY, serialized);
  } else {
    sessionStorage.setItem(AUTH_SESSION_KEY, serialized);
  }

  const storedUsers = readStoredUsers();
  const nextStored = storedUsers.map((user) =>
    user.username?.toLowerCase() === updatedUser.username?.toLowerCase()
      ? { ...user, ...updatedUser }
      : user,
  );
  if (storedUsers.length) {
    localStorage.setItem(AUTH_USERS_KEY, JSON.stringify(nextStored));
  }

  return updatedUser;
};
