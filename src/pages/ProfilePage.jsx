import { useState } from "react";
import {
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Edit3,
  Heart,
  LogOut,
  Mail,
  MapPin,
  Phone,
  UserRound,
  X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import CustomerLayout from "../components/CustomerLayout";
import {
  DEMO_ACCOUNT,
  getCurrentUser,
  logoutUser,
  updateCurrentUserProfile,
} from "../data/authStore";
import { readCustomerOrders } from "../data/customerOrderStore";

const getInitials = (name) =>
  String(name || "MD")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("") || "MD";

const ProfilePage = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(() => getCurrentUser() || DEMO_ACCOUNT);
  const [isEditing, setIsEditing] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [promoAlerts, setPromoAlerts] = useState(true);
  const [orderUpdates, setOrderUpdates] = useState(true);
  const [formState, setFormState] = useState({
    name: user.name || "",
    email: user.email || "",
    phone: user.phone || "",
    location: user.location || "",
  });

  const ordersCount = readCustomerOrders().length;

  const handleOpenEdit = () => {
    setFormState({
      name: user.name || "",
      email: user.email || "",
      phone: user.phone || "",
      location: user.location || "",
    });
    setIsEditing(true);
  };

  const handleSaveProfile = (event) => {
    event.preventDefault();
    const updated = updateCurrentUserProfile(formState);
    if (updated) {
      setUser(updated);
      setFeedback("Profil akun kamu berhasil diperbarui.");
    }
    setIsEditing(false);
  };

  const handleLogout = () => {
    logoutUser();
    navigate("/login", { replace: true });
  };

  return (
    <CustomerLayout title="Profil Saya" showActions={false}>
      <div className="profile-page">
        {feedback && (
          <div className="auth-alert info" role="status" style={{ marginTop: 0 }}>
            <CheckCircle2 size={16} />
            <span>{feedback}</span>
          </div>
        )}

        <section className="profile-header-card">
          <div className="profile-header-left">
            <div className="profile-avatar" aria-hidden="true">
              {getInitials(user.name)}
            </div>
            <div className="profile-meta">
              <p className="eyebrow" style={{ color: "#fda4af" }}>Pelanggan MotoDeal</p>
              <h1>{user.name}</h1>
              <p>@{user.username}</p>
            </div>
          </div>

          <button type="button" className="secondary-button" onClick={handleOpenEdit}>
            <Edit3 size={16} />
            Edit Profil
          </button>
        </section>

        <section className="profile-quick-menu" aria-label="Menu cepat customer">
          <button
            type="button"
            className="menu-item"
            onClick={() => navigate("/orders")}
          >
            <span className="menu-item-left">
              <span className="menu-icon"><ClipboardList size={18} /></span>
              <span>
                Riwayat Pesanan
                <small style={{ display: "block", color: "var(--muted)", fontWeight: 500 }}>
                  {ordersCount} pesanan tercatat
                </small>
              </span>
            </span>
            <ChevronRight size={18} color="#64748b" />
          </button>

          <button
            type="button"
            className="menu-item"
            onClick={() => navigate("/dashboard?tab=favorite")}
          >
            <span className="menu-item-left">
              <span className="menu-icon"><Heart size={18} /></span>
              <span>
                Motor Favorit
                <small style={{ display: "block", color: "var(--muted)", fontWeight: 500 }}>
                  Lihat motor tersimpan
                </small>
              </span>
            </span>
            <ChevronRight size={18} color="#64748b" />
          </button>
        </section>

        <section className="surface-card" aria-labelledby="profile-info-title">
          <div className="section-header" style={{ marginBottom: 14 }}>
            <div>
              <h2 id="profile-info-title">Informasi Akun</h2>
              <p className="section-subtitle">Data kontak untuk pemesanan dan pengiriman unit</p>
            </div>
          </div>
          <div className="profile-info-list">
            <div className="profile-info-row">
              <span className="profile-info-icon"><UserRound size={18} /></span>
              <div><span>Username</span><strong>@{user.username}</strong></div>
            </div>
            <div className="profile-info-row">
              <span className="profile-info-icon"><Mail size={18} /></span>
              <div><span>Email</span><strong>{user.email}</strong></div>
            </div>
            <div className="profile-info-row">
              <span className="profile-info-icon"><Phone size={18} /></span>
              <div><span>Nomor telepon</span><strong>{user.phone || "-"}</strong></div>
            </div>
            <div className="profile-info-row">
              <span className="profile-info-icon"><MapPin size={18} /></span>
              <div><span>Kota / Alamat</span><strong>{user.location || "Indonesia"}</strong></div>
            </div>
          </div>
        </section>

        <section className="surface-card">
          <div className="section-header" style={{ marginBottom: 14 }}>
            <div>
              <h2>Pengaturan Akun</h2>
              <p className="section-subtitle">Atur preferensi pemberitahuan untuk akunmu</p>
            </div>
          </div>
          <div style={{ display: "grid", gap: 10 }}>
            <label className="profile-info-row" style={{ justifyContent: "space-between", cursor: "pointer" }}>
              <div>
                <strong>Notifikasi status pesanan</strong>
                <span>Kabar pembaruan proses pemesanan dan pengiriman unit</span>
              </div>
              <input
                type="checkbox"
                checked={orderUpdates}
                onChange={() => setOrderUpdates((prev) => !prev)}
              />
            </label>
            <label className="profile-info-row" style={{ justifyContent: "space-between", cursor: "pointer" }}>
              <div>
                <strong>Info penawaran & test ride</strong>
                <span>Dapatkan info program pembiayaan terbaru dari showroom</span>
              </div>
              <input
                type="checkbox"
                checked={promoAlerts}
                onChange={() => setPromoAlerts((prev) => !prev)}
              />
            </label>
          </div>
        </section>

        <button type="button" className="logout-button" onClick={handleLogout}>
          <LogOut size={18} />
          Keluar dari akun
        </button>
      </div>

      {isEditing && (
        <div className="profile-dialog-backdrop" onClick={() => setIsEditing(false)}>
          <div
            className="profile-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-profile-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="profile-dialog-header">
              <h2 id="edit-profile-title">Edit Profil</h2>
              <button
                type="button"
                className="profile-dialog-close"
                aria-label="Tutup"
                onClick={() => setIsEditing(false)}
              >
                <X size={18} />
              </button>
            </div>

            <form className="customer-form-grid" onSubmit={handleSaveProfile}>
              <label className="customer-form-field full">
                <span>Nama lengkap</span>
                <input
                  type="text"
                  required
                  value={formState.name}
                  onChange={(event) =>
                    setFormState((prev) => ({ ...prev, name: event.target.value }))
                  }
                />
              </label>

              <label className="customer-form-field">
                <span>Email</span>
                <input
                  type="email"
                  required
                  value={formState.email}
                  onChange={(event) =>
                    setFormState((prev) => ({ ...prev, email: event.target.value }))
                  }
                />
              </label>

              <label className="customer-form-field">
                <span>Nomor telepon</span>
                <input
                  type="text"
                  value={formState.phone}
                  onChange={(event) =>
                    setFormState((prev) => ({ ...prev, phone: event.target.value }))
                  }
                />
              </label>

              <label className="customer-form-field full">
                <span>Kota / Alamat</span>
                <input
                  type="text"
                  value={formState.location}
                  onChange={(event) =>
                    setFormState((prev) => ({ ...prev, location: event.target.value }))
                  }
                />
              </label>

              <div
                className="customer-form-field full"
                style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 6 }}
              >
                <button
                  type="button"
                  className="outline-button"
                  onClick={() => setIsEditing(false)}
                >
                  Batal
                </button>
                <button type="submit" className="primary-button">
                  Simpan Profil
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </CustomerLayout>
  );
};

export default ProfilePage;

