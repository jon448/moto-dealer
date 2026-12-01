import { useEffect, useState } from "react";
import {
  AlertCircle,
  Bike,
  CheckCircle2,
  Eye,
  EyeOff,
  Info,
  LockKeyhole,
  Mail,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  authenticateUser,
  DEMO_ACCOUNT,
  getRememberedIdentifier,
  isAuthenticated,
  registerUser,
} from "../data/authStore";

const LoginPage = () => {
  const navigate = useNavigate();
  const [mode, setMode] = useState("login");
  const [identifier, setIdentifier] = useState(() => getRememberedIdentifier());
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [infoMessage, setInfoMessage] = useState("");

  useEffect(() => {
    if (isAuthenticated()) {
      navigate("/dashboard", { replace: true });
    }
  }, [navigate]);

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setErrorMessage("");
    setInfoMessage("");
    setPassword("");
    setConfirmPassword("");
  };

  const handleForgotPassword = () => {
    setErrorMessage("");
    setInfoMessage(
      "Silakan hubungi layanan pelanggan MotoDeal untuk reset password atau buat akun baru.",
    );
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setErrorMessage("");
    setInfoMessage("");
    setIsSubmitting(true);

    if (mode === "register") {
      const result = registerUser({
        name,
        username,
        email,
        password,
        confirmPassword,
        rememberMe,
      });

      setIsSubmitting(false);
      if (!result.ok) {
        setErrorMessage(result.error);
        return;
      }

      navigate("/dashboard", { replace: true });
      return;
    }

    const result = authenticateUser(identifier, password, rememberMe);
    setIsSubmitting(false);
    if (!result.ok) {
      setErrorMessage(result.error);
      return;
    }

    navigate("/dashboard", { replace: true });
  };

  const isRegister = mode === "register";

  return (
    <div className="motodeal-auth">
      <div className="auth-shell">
        <aside className="auth-visual" aria-label="Showroom MotoDeal">
          <span className="visual-badge">MotoDeal Customer App</span>

          <div className="visual-card">
            <div className="login-showcase">
              <div className="login-showcase-illustration">
                <div>
                  <Bike size={62} strokeWidth={1.6} />
                  <p style={{ marginTop: 10, fontSize: "0.86rem", color: "#e2e8f0" }}>
                    Honda · Yamaha · Kawasaki · Suzuki
                  </p>
                </div>
              </div>
            </div>

            <h2>Temukan dan pesan motor impianmu langsung dari genggaman.</h2>
            <p>
              Jelajahi katalog model resmi, bandingkan spesifikasi dan estimasi cicilan,
              simpan favorit, dan pantau pesananmu secara real-time.
            </p>
          </div>

          <div className="auth-visual-metrics">
            <div className="auth-visual-metric">
              <strong>Katalog Resmi</strong>
              <span>Model 2024 Terverifikasi</span>
            </div>
            <div className="auth-visual-metric">
              <strong>Simulasi Kredit</strong>
              <span>Estimasi Transparan</span>
            </div>
            <div className="auth-visual-metric">
              <strong>Pesan Mudah</strong>
              <span>Layanan Sales Cepat</span>
            </div>
          </div>
        </aside>

        <div className="auth-card">
          <div className="auth-form-wrap">
            <div className="brand-row">
              <img className="brand-logo-large" src="/motodeal-logo.png" alt="MotoDeal" />
              <div className="brand-copy">
                <strong>MotoDeal</strong>
                <span className="brand-prefix">Showroom Motor Terpercaya</span>
              </div>
            </div>

            <div className="auth-intro">
              <h1>{isRegister ? "Daftar akun baru" : "Selamat datang kembali"}</h1>
              <p>
                {isRegister
                  ? "Buat akun customer untuk menyimpan favorit dan memesan motor."
                  : "Masuk dengan username dan password untuk menjelajahi katalog motor."}
              </p>
            </div>

            {errorMessage && (
              <div className="auth-alert error" role="alert">
                <AlertCircle size={16} />
                <span>{errorMessage}</span>
              </div>
            )}

            {infoMessage && (
              <div className="auth-alert info" role="status">
                <Info size={16} />
                <span>{infoMessage}</span>
              </div>
            )}

            <form className="auth-form" onSubmit={handleSubmit} noValidate>
              {isRegister ? (
                <>
                  <label className="input-group">
                    <span>Nama lengkap</span>
                    <div className="input-wrap">
                      <UserRound size={18} />
                      <input
                        type="text"
                        autoComplete="name"
                        placeholder="contoh: Budi Santoso"
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                      />
                    </div>
                  </label>

                  <label className="input-group">
                    <span>Username</span>
                    <div className="input-wrap">
                      <UserRound size={18} />
                      <input
                        type="text"
                        autoComplete="username"
                        placeholder="contoh: budi.moto"
                        value={username}
                        onChange={(event) => setUsername(event.target.value)}
                      />
                    </div>
                  </label>

                  <label className="input-group">
                    <span>Email</span>
                    <div className="input-wrap">
                      <Mail size={18} />
                      <input
                        type="email"
                        autoComplete="email"
                        placeholder="contoh: budi@email.com"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                      />
                    </div>
                  </label>
                </>
              ) : (
                <label className="input-group">
                  <span>Username atau email</span>
                  <div className="input-wrap">
                    <UserRound size={18} />
                    <input
                      type="text"
                      autoComplete="username"
                      placeholder={`contoh: ${DEMO_ACCOUNT.username}`}
                      value={identifier}
                      onChange={(event) => setIdentifier(event.target.value)}
                    />
                  </div>
                </label>
              )}

              <label className="input-group">
                <span>Password</span>
                <div className="input-wrap password-wrap">
                  <LockKeyhole size={18} />
                  <input
                    type={showPassword ? "text" : "password"}
                    autoComplete={isRegister ? "new-password" : "current-password"}
                    placeholder={isRegister ? "Minimal 6 karakter" : "Masukkan password"}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowPassword((prev) => !prev)}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </label>

              {isRegister && (
                <label className="input-group">
                  <span>Konfirmasi password</span>
                  <div className="input-wrap password-wrap">
                    <LockKeyhole size={18} />
                    <input
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      placeholder="Ulangi password"
                      value={confirmPassword}
                      onChange={(event) => setConfirmPassword(event.target.value)}
                    />
                  </div>
                </label>
              )}

              {!isRegister && (
                <div className="auth-row">
                  <label className="checkbox-wrap">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={() => setRememberMe((prev) => !prev)}
                    />
                    <span>Ingat saya</span>
                  </label>

                  <button
                    type="button"
                    className="text-button"
                    onClick={handleForgotPassword}
                  >
                    Lupa password?
                  </button>
                </div>
              )}

              <button
                type="submit"
                className="primary-button large-button"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  "Memproses..."
                ) : isRegister ? (
                  <>
                    <CheckCircle2 size={18} />
                    Daftar & Masuk
                  </>
                ) : (
                  "Masuk ke MotoDeal"
                )}
              </button>
            </form>

            <p className="register-prompt">
              {isRegister ? (
                <>
                  Sudah punya akun?{" "}
                  <button
                    type="button"
                    className="text-button inline"
                    onClick={() => switchMode("login")}
                  >
                    Masuk di sini
                  </button>
                </>
              ) : (
                <>
                  Belum punya akun?{" "}
                  <button
                    type="button"
                    className="text-button inline"
                    onClick={() => switchMode("register")}
                  >
                    Daftar sekarang
                  </button>
                </>
              )}
            </p>
            <p className="auth-security-note">
              <ShieldCheck size={15} /> Data akunmu terlindungi dengan aman
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;

