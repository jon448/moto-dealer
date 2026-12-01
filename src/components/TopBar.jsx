import { useEffect, useState } from "react";
import {
  Bell,
  Minus,
  Plus,
  Search,
  ShoppingCart,
  Trash2,
  X,
} from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import MotorImage from "./MotorImage";
import { DEMO_ACCOUNT, getCurrentUser } from "../data/authStore";
import { fetchMotorData } from "../data/motorData";
import {
  readCart,
  removeFromCart,
  subscribeToCart,
  updateCartQuantity,
} from "../data/cartStore";

const formatPrice = (value) =>
  value == null
    ? "Harga belum tersedia"
    : new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0,
      }).format(value);

const getInitials = (name) =>
  String(name || "MD")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("") || "MD";

const DESKTOP_LINKS = [
  { key: "home", label: "Beranda", path: "/dashboard" },
  { key: "motor", label: "Katalog", path: "/dashboard?tab=motor" },
  { key: "promo", label: "Promo", path: "/promo" },
  { key: "favorite", label: "Favorit", path: "/dashboard?tab=favorite" },
  { key: "orders", label: "Pesanan", path: "/orders" },
];

const TopBar = ({ title = "MotoDeal", showActions = true }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [activePanel, setActivePanel] = useState(null);
  const [cart, setCart] = useState(readCart);
  const [motors, setMotors] = useState([]);
  const currentUser = getCurrentUser() || DEMO_ACCOUNT;

  useEffect(() => subscribeToCart(() => setCart(readCart())), []);

  useEffect(() => {
    let ignore = false;

    const loadMotors = async () => {
      try {
        const { motors: products } = await fetchMotorData();
        if (!ignore) setMotors(products);
      } catch (error) {
        console.error("Could not load NHTSA motors for the cart.", error);
      }
    };

    void loadMotors();

    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    if (!activePanel) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setActivePanel(null);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [activePanel]);

  const getActiveNavKey = () => {
    if (location.pathname === "/promo") return "promo";
    if (location.pathname === "/orders") return "orders";
    if (location.pathname === "/dashboard") {
      if (location.search.includes("tab=motor")) return "motor";
      if (location.search.includes("tab=favorite")) return "favorite";
      return "home";
    }
    return "";
  };

  const activeNavKey = getActiveNavKey();

  const cartItems = cart
    .map((item) => ({
      ...item,
      product: motors.find((product) => product.id === item.productId),
    }))
    .filter((item) => item.product);
  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const cartTotal = cartItems.reduce(
    (sum, item) =>
      item.product.price == null ? sum : sum + item.product.price * item.quantity,
    0,
  );
  const hasPricedCartItems = cartItems.some((item) => item.product.price != null);
  const hasEstimatedCartItems = cartItems.some((item) => item.product.priceIsEstimate);

  const focusSearch = () => {
    if (location.pathname !== "/dashboard") {
      navigate("/dashboard?tab=motor&focusSearch=1");
      return;
    }
    window.dispatchEvent(new Event("motodeal:focus-search"));
  };

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <button
            type="button"
            className="brand-wrap"
            onClick={() => navigate("/dashboard")}
          >
            <img className="brand-logo" src="/motodeal-logo.png" alt="MotoDeal" />
            <div>
              <span className="brand-label">MotoDeal</span>
              <strong className="topbar-title">{title}</strong>
            </div>
          </button>

          <nav className="topbar-nav-links" aria-label="Menu utama customer">
            {DESKTOP_LINKS.map((link) => (
              <button
                key={link.key}
                type="button"
                className={`topbar-nav-link ${activeNavKey === link.key ? "active" : ""}`}
                onClick={() => navigate(link.path)}
              >
                {link.label}
              </button>
            ))}
          </nav>

          <div className="topbar-actions">
            {showActions && (
              <>
                <button
                  type="button"
                  className="icon-button"
                  aria-label="Cari motor"
                  onClick={focusSearch}
                >
                  <Search size={18} />
                </button>
                <button
                  type="button"
                  className="icon-button"
                  aria-label="Notifications"
                  onClick={() => setActivePanel("notifications")}
                >
                  <Bell size={18} />
                </button>
                <button
                  type="button"
                  className="icon-button cart-icon-button"
                  aria-label={`Keranjang${cartCount ? `, ${cartCount} item` : ""}`}
                  onClick={() => setActivePanel("cart")}
                >
                  <ShoppingCart size={18} />
                  {cartCount > 0 && <span className="cart-count">{cartCount}</span>}
                </button>
              </>
            )}

            <button
              type="button"
              className="customer-avatar-pill"
              aria-label="Buka profil customer"
              onClick={() => navigate("/profile")}
            >
              <span className="customer-avatar-circle" aria-hidden="true">
                {getInitials(currentUser.name)}
              </span>
              <span>{currentUser.name.split(" ")[0]}</span>
            </button>
          </div>
        </div>
      </header>

      {activePanel && (
        <div className="topbar-panel-backdrop" onClick={() => setActivePanel(null)}>
          <section
            className="topbar-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="topbar-panel-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="topbar-panel-header">
              <h2 id="topbar-panel-title">
                {activePanel === "cart"
                  ? `Keranjang Saya${cartCount ? ` (${cartCount})` : ""}`
                  : "Info & Promo"}
              </h2>
              <button
                type="button"
                className="profile-dialog-close"
                aria-label="Tutup"
                onClick={() => setActivePanel(null)}
              >
                <X size={18} />
              </button>
            </div>

            {activePanel === "cart" &&
              (cartItems.length ? (
                <>
                  <div className="cart-items">
                    {cartItems.map(({ product, quantity }) => (
                      <article className="cart-item" key={product.id}>
                        <MotorImage
                          src={product.image}
                          alt={product.name}
                          className="cart-item-image"
                          motorId={product.id}
                          makeId={product.makeId}
                          imageSourceUrl={product.imageSourceUrl}
                          imageCredit={product.imageCredit}
                          imageLicense={product.imageLicense}
                        />
                        <div className="cart-item-info">
                          <strong>{product.name}</strong>
                          {product.priceIsEstimate && <small>Estimasi harga</small>}
                          <span className="tabular-nums">{formatPrice(product.price)}</span>
                          <div className="cart-item-controls">
                            <button
                              type="button"
                              aria-label={`Kurangi ${product.name}`}
                              onClick={() => updateCartQuantity(product.id, quantity - 1)}
                            >
                              <Minus size={14} />
                            </button>
                            <span className="tabular-nums">{quantity}</span>
                            <button
                              type="button"
                              aria-label={`Tambah ${product.name}`}
                              onClick={() => updateCartQuantity(product.id, quantity + 1)}
                            >
                              <Plus size={14} />
                            </button>
                          </div>
                        </div>
                        <button
                          type="button"
                          className="cart-remove-button"
                          aria-label={`Hapus ${product.name} dari keranjang`}
                          onClick={() => removeFromCart(product.id)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </article>
                    ))}
                  </div>
                  <div className="cart-total">
                    <span>{hasEstimatedCartItems ? "Total estimasi" : "Total"}</span>
                    <strong className="tabular-nums">
                      {hasPricedCartItems ? formatPrice(cartTotal) : "Harga belum tersedia"}
                    </strong>
                  </div>
                  <div className="cart-panel-actions">
                    <button
                      type="button"
                      className="primary-button large-button"
                      onClick={() => {
                        const firstItem = cartItems[0];
                        setActivePanel(null);
                        navigate("/orders", {
                          state: firstItem
                            ? {
                                motorId: firstItem.product.id,
                                quantity: firstItem.quantity,
                              }
                            : undefined,
                        });
                      }}
                    >
                      Lanjut Pemesanan
                    </button>
                    <button
                      type="button"
                      className="outline-button large-button"
                      onClick={() => setActivePanel(null)}
                    >
                      Lanjut Jelajahi
                    </button>
                  </div>
                </>
              ) : (
                <div className="topbar-panel-empty">
                  <ShoppingCart size={30} />
                  <strong>Keranjang masih kosong</strong>
                  <span>Pilih motor yang kamu sukai dari katalog untuk mulai memesan.</span>
                  <button
                    type="button"
                    className="primary-button"
                    onClick={() => {
                      setActivePanel(null);
                      navigate("/dashboard?tab=motor");
                    }}
                  >
                    Jelajahi Katalog
                  </button>
                </div>
              ))}

            {activePanel === "notifications" && (
              <div className="notification-list">
                <article className="notification-item">
                  <span className="notification-dot" />
                  <div>
                    <strong>Program Pembiayaan & Test Ride</strong>
                    <p>
                      Lihat penawaran kredit dan jadwalkan test ride langsung di showroom
                      terdekat.
                    </p>
                    <button
                      type="button"
                      className="text-button inline"
                      onClick={() => {
                        setActivePanel(null);
                        navigate("/promo");
                      }}
                    >
                      Lihat halaman promo
                    </button>
                  </div>
                </article>
                <article className="notification-item">
                  <span className="notification-dot" />
                  <div>
                    <strong>Motor favoritmu tersimpan aman</strong>
                    <p>Bandingkan motor pilihanmu dan lanjutkan pemesanan kapan saja.</p>
                    <button
                      type="button"
                      className="text-button inline"
                      onClick={() => {
                        setActivePanel(null);
                        navigate("/dashboard?tab=favorite");
                      }}
                    >
                      Buka Favorit
                    </button>
                  </div>
                </article>
              </div>
            )}
          </section>
        </div>
      )}
    </>
  );
};

export default TopBar;

