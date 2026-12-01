import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  CreditCard,
  Heart,
  MessageCircle,
  Search,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Tag,
  Wrench,
  X,
} from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import CustomerLayout from "../components/CustomerLayout";
import MotorImage from "../components/MotorImage";
import ProductCard from "../components/ProductCard";
import { DEMO_ACCOUNT, getCurrentUser } from "../data/authStore";
import { addToCart } from "../data/cartStore";
import {
  estimateMonthlyInstallment,
  formatCurrencyIDR,
  MOTOR_COLOR_OPTIONS,
  saveSalesInquiry,
} from "../data/customerOrderStore";
import { fetchMotorData } from "../data/motorData";

const FAVORITES_KEY = "motodeal-favorites";
const INITIAL_VISIBLE_MOTORS = 8;
const MOTORS_PER_BATCH = 8;

const loadFavorites = () => {
  try {
    const savedFavorites = JSON.parse(localStorage.getItem(FAVORITES_KEY) || "[]");
    return Array.isArray(savedFavorites)
      ? savedFavorites.filter((id) => Number.isInteger(id))
      : [];
  } catch (error) {
    console.error("Could not read saved MotoDeal favorites.", error);
    return [];
  }
};

const getMotorHighlights = (category) => {
  switch (category) {
    case "Sport":
      return [
        "Desain aerodinamis sporty dengan posisi berkendara responsif",
        "Cocok untuk pecinta performa dan akselerasi stabil",
      ];
    case "Matic":
      return [
        "Transmisi otomatis praktis untuk mobilitas harian perkotaan",
        "Bagasi fungsional dan posisi duduk ergonomis",
      ];
    case "Trail/Adventure":
      return [
        "Suspensi tangguh untuk medan aspal maupun jalur petualangan",
        "Ground clearance tinggi dengan kendali mantap",
      ];
    case "Touring":
      return [
        "Kenyamanan optimal untuk perjalanan jarak jauh",
        "Stabilitas tinggi dengan ergonomi pengendara dan pembonceng",
      ];
    default:
      return [
        "Model resmi terdaftar di katalog NHTSA vPIC 2024",
        "Siap konsultasi spesifikasi dan simulasi pembelian bersama tim sales",
      ];
  }
};

const DashboardPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const currentUser = getCurrentUser() || DEMO_ACCOUNT;
  const [favorites, setFavorites] = useState(loadFavorites);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [selectedColor, setSelectedColor] = useState(MOTOR_COLOR_OPTIONS[0].name);
  const [selectedTenor, setSelectedTenor] = useState(24);
  const [activeThumb, setActiveThumb] = useState(0);
  const [showSalesModal, setShowSalesModal] = useState(false);
  const [salesForm, setSalesForm] = useState({
    name: currentUser.name || "",
    phone: currentUser.phone || "",
    message: "",
  });
  const [toastMessage, setToastMessage] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [activeBrand, setActiveBrand] = useState("All");
  const [priceRange, setPriceRange] = useState("All");
  const [sortBy, setSortBy] = useState("default");
  const [motors, setMotors] = useState([]);
  const [visibleMotorCount, setVisibleMotorCount] = useState(INITIAL_VISIBLE_MOTORS);
  const [isLoadingMotors, setIsLoadingMotors] = useState(true);
  const [motorError, setMotorError] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);
  const searchInputRef = useRef(null);

  const params = new URLSearchParams(location.search);
  const activeTab = params.get("tab") || "home";
  const isMotorPage = activeTab === "motor";
  const isFavoritePage = activeTab === "favorite";

  const showToast = (msg) => {
    setToastMessage(msg);
  };

  useEffect(() => {
    if (!toastMessage) return undefined;
    const timer = setTimeout(() => setToastMessage(""), 3200);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
  }, [favorites]);

  useEffect(() => {
    let ignore = false;

    const loadMotors = async () => {
      setIsLoadingMotors(true);
      setMotorError("");

      try {
        const { motors: products } = await fetchMotorData();
        if (ignore) return;
        setMotors(products);
      } catch (error) {
        console.error("Could not load the motorcycle catalog.", error);
        if (!ignore) setMotorError("Katalog motor belum dapat dimuat. Silakan coba lagi.");
      } finally {
        if (!ignore) setIsLoadingMotors(false);
      }
    };

    void loadMotors();

    return () => {
      ignore = true;
    };
  }, [loadAttempt]);

  useEffect(() => {
    const initialCat = new URLSearchParams(location.search).get("category") || "All";
    setActiveCategory(initialCat);
    setActiveBrand("All");
    setPriceRange("All");
    setSortBy("default");
  }, [activeTab, location.search]);

  useEffect(() => {
    const focusSearch = () => searchInputRef.current?.focus();
    window.addEventListener("motodeal:focus-search", focusSearch);
    if (params.get("focusSearch") === "1") {
      focusSearch();
      params.delete("focusSearch");
      navigate(`${location.pathname}?${params.toString()}`, { replace: true });
    }
    return () => window.removeEventListener("motodeal:focus-search", focusSearch);
  }, [location.pathname, location.search, navigate]);

  const photoMotors = useMemo(() => {
    const seenPhotos = new Set();
    return motors.filter((product) => {
      if (!product.image) return false;
      const photoKey = (product.imageSourceUrl || product.image.split("?")[0])
        .trim()
        .toLowerCase();
      if (seenPhotos.has(photoKey)) return false;
      seenPhotos.add(photoKey);
      return true;
    });
  }, [motors]);

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();

    const filtered = photoMotors.filter((product) => {
      const matchesSearch =
        !q ||
        product.name.toLowerCase().includes(q) ||
        product.brand.toLowerCase().includes(q) ||
        product.category.toLowerCase().includes(q);

      const matchesFavorite = !isFavoritePage || favorites.includes(product.id);
      const matchesCategory =
        activeCategory === "All" || product.category === activeCategory;
      const matchesBrand =
        activeBrand === "All" || product.brand === activeBrand;

      const price = Number(product.price) || 0;
      const matchesPrice =
        priceRange === "All" ||
        (priceRange === "under50" && price < 50_000_000) ||
        (priceRange === "50to150" && price >= 50_000_000 && price <= 150_000_000) ||
        (priceRange === "above150" && price > 150_000_000);

      return (
        matchesSearch &&
        matchesFavorite &&
        matchesCategory &&
        matchesBrand &&
        matchesPrice
      );
    });

    if (sortBy === "price-asc") {
      return [...filtered].sort((a, b) => (a.price || 0) - (b.price || 0));
    }
    if (sortBy === "price-desc") {
      return [...filtered].sort((a, b) => (b.price || 0) - (a.price || 0));
    }
    if (sortBy === "name-asc") {
      return [...filtered].sort((a, b) => a.name.localeCompare(b.name));
    }
    if (sortBy === "brand-asc") {
      return [...filtered].sort((a, b) => a.brand.localeCompare(b.brand));
    }
    return filtered;
  }, [
    activeBrand,
    activeCategory,
    favorites,
    isFavoritePage,
    photoMotors,
    priceRange,
    searchTerm,
    sortBy,
  ]);

  useEffect(() => {
    setVisibleMotorCount(INITIAL_VISIBLE_MOTORS);
  }, [activeBrand, activeCategory, isFavoritePage, priceRange, searchTerm, sortBy]);

  const visibleProducts = filteredProducts.slice(0, visibleMotorCount);
  const bestSellers = filteredProducts.slice(0, 3);
  const latestMotors = filteredProducts.slice(3, 6);
  const recommendedMotors = filteredProducts.slice(6, 9);
  const heroMotor = photoMotors[0] || null;

  const categories = useMemo(
    () => [...new Set(photoMotors.map((product) => product.category))].sort(),
    [photoMotors],
  );
  const brands = useMemo(
    () => [...new Set(photoMotors.map((product) => product.brand))].sort(),
    [photoMotors],
  );

  const toggleFavorite = (id) => {
    setFavorites((prev) => {
      const exists = prev.includes(id);
      showToast(
        exists
          ? "Motor dihapus dari daftar favorit."
          : "Motor disimpan ke daftar favorit.",
      );
      return exists ? prev.filter((item) => item !== id) : [...prev, id];
    });
  };

  const handleSelectProduct = (product) => {
    setSelectedColor(MOTOR_COLOR_OPTIONS[0].name);
    setSelectedTenor(24);
    setActiveThumb(0);
    setSelectedProduct(product);
  };

  const handleAddToCart = () => {
    if (!selectedProduct) return;
    addToCart(selectedProduct.id);
    showToast(`${selectedProduct.name} ditambahkan ke keranjang.`);
  };

  const handleOpenSalesModal = () => {
    if (!selectedProduct) return;
    setSalesForm({
      name: currentUser.name || "",
      phone: currentUser.phone || "",
      message: `Halo tim sales MotoDeal, saya tertarik dengan ${selectedProduct.brand} ${selectedProduct.name} (${selectedColor}). Mohon info ketersediaan & jadwal test ride.`,
    });
    setShowSalesModal(true);
  };

  const handleSendSalesInquiry = (event) => {
    event.preventDefault();
    if (!salesForm.name.trim() || !salesForm.phone.trim()) return;
    saveSalesInquiry({
      name: salesForm.name,
      phone: salesForm.phone,
      motorName: selectedProduct ? `${selectedProduct.brand} ${selectedProduct.name}` : "",
      topic: "Konsultasi Unit Motor",
      message: salesForm.message,
    });
    setShowSalesModal(false);
    showToast("Permintaan konsultasi terkirim. Tim sales kami akan segera menghubungi Anda.");
  };

  const pageTitle = isMotorPage
    ? "Katalog Motor"
    : isFavoritePage
      ? "Favorit Saya"
      : "Beranda";

  const estimatedMonthly = selectedProduct
    ? estimateMonthlyInstallment(selectedProduct.price, selectedTenor)
    : null;

  return (
    <CustomerLayout title={pageTitle}>
      <div className="customer-page">
        {activeTab === "home" && (
          <>
            <section className="greeting-bar">
              <div>
                <p className="eyebrow">Selamat datang di MotoDeal</p>
                <h1>Halo, {currentUser.name.split(" ")[0]}! Cari motor impianmu?</h1>
                <p>
                  Temukan motor dari merek terpercaya dengan spesifikasi resmi dan proses
                  pemesanan yang mudah.
                </p>
              </div>
              <button
                type="button"
                className="outline-button"
                onClick={() => navigate("/orders")}
              >
                Pesanan Saya
              </button>
            </section>

            <label className="search-box" aria-label="Cari motor">
              <Search size={18} />
              <input
                ref={searchInputRef}
                type="text"
                placeholder="Cari merek, model, atau tipe motor (contoh: CBR, PCX, Ninja)..."
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
              />
            </label>

            <section className="customer-hero">
              <div className="hero-copy">
                <span className="promo-tag">
                  <Sparkles size={14} /> Penawaran Showroom Resmi
                </span>
                <h2>Koleksi Motor 2024 Siap Menemani Perjalanan Anda.</h2>
                <p>
                  Bandingkan model Honda, Yamaha, Kawasaki, dan Suzuki lengkap dengan
                  simulasi cicilan transparan serta layanan konsultasi sales & test ride.
                </p>
                <div className="hero-actions">
                  <button
                    type="button"
                    className="primary-button"
                    onClick={() => navigate("/dashboard?tab=motor")}
                  >
                    Jelajahi Katalog <ArrowRight size={16} />
                  </button>
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => navigate("/promo")}
                  >
                    Lihat Promo Dealer
                  </button>
                </div>
              </div>

              {heroMotor && (
                <div
                  className="hero-showcase-card"
                  style={{ cursor: "pointer" }}
                  onClick={() => handleSelectProduct(heroMotor)}
                >
                  <MotorImage
                    src={heroMotor.image}
                    alt={heroMotor.name}
                    className="hero-showcase-image"
                    motorId={heroMotor.id}
                    makeId={heroMotor.makeId}
                    imageSourceUrl={heroMotor.imageSourceUrl}
                    imageCredit={heroMotor.imageCredit}
                    imageLicense={heroMotor.imageLicense}
                  />
                  <div className="hero-showcase-meta">
                    <div>
                      <strong>
                        {heroMotor.brand} {heroMotor.name}
                      </strong>
                      <span>
                        Model {heroMotor.year} · {heroMotor.category}
                      </span>
                    </div>
                    <span className="hero-showcase-price tabular-nums">
                      {formatCurrencyIDR(heroMotor.price)}
                    </span>
                  </div>
                </div>
              )}
            </section>

            {categories.length > 0 && (
              <section aria-label="Kategori motor populer">
                <div className="section-header" style={{ marginBottom: 10 }}>
                  <div>
                    <h2>Kategori Motor</h2>
                    <p className="section-subtitle">
                      Pilih gaya berkendara yang sesuai dengan kebutuhanmu
                    </p>
                  </div>
                </div>
                <div className="category-row">
                  <button
                    type="button"
                    className="category-chip active"
                    onClick={() => navigate("/dashboard?tab=motor")}
                  >
                    Semua Motor
                  </button>
                  {categories.map((category) => (
                    <button
                      key={category}
                      type="button"
                      className="category-chip"
                      onClick={() =>
                        navigate(
                          `/dashboard?tab=motor&category=${encodeURIComponent(category)}`,
                        )
                      }
                    >
                      {category}
                    </button>
                  ))}
                </div>
              </section>
            )}
          </>
        )}

        {(isMotorPage || isFavoritePage) && (
          <section className="greeting-bar">
            <div>
              <p className="eyebrow">
                {isFavoritePage ? "Koleksi Tersimpan" : "Katalog Kendaraan Resmi"}
              </p>
              <h1>{isFavoritePage ? "Motor Favorit Anda" : "Katalog Motor MotoDeal"}</h1>
              <p>
                {isLoadingMotors
                  ? "Sedang memuat pilihan motor..."
                  : `${filteredProducts.length} motor tersedia untuk dijelajahi`}
              </p>
            </div>
          </section>
        )}

        {(isMotorPage || isFavoritePage) && (
          <section className="catalog-filters-bar" aria-label="Pencarian dan filter katalog">
            <label className="search-box" aria-label="Cari motor">
              <Search size={18} />
              <input
                ref={searchInputRef}
                type="text"
                placeholder="Cari merek, model, atau kategori motor..."
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
              />
            </label>

            {isMotorPage && (
              <div className="catalog-select-row">
                <select
                  aria-label="Filter merek"
                  className="filter-select"
                  value={activeBrand}
                  onChange={(event) => setActiveBrand(event.target.value)}
                >
                  <option value="All">Semua Merek</option>
                  {brands.map((brand) => (
                    <option key={brand} value={brand}>
                      {brand}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter harga"
                  className="filter-select"
                  value={priceRange}
                  onChange={(event) => setPriceRange(event.target.value)}
                >
                  <option value="All">Semua Kisaran Harga</option>
                  <option value="under50">Di bawah Rp 50 Juta</option>
                  <option value="50to150">Rp 50 Juta - Rp 150 Juta</option>
                  <option value="above150">Di atas Rp 150 Juta</option>
                </select>

                <select
                  aria-label="Urutkan motor"
                  className="filter-select"
                  value={sortBy}
                  onChange={(event) => setSortBy(event.target.value)}
                >
                  <option value="default">Urutan: Rekomendasi</option>
                  <option value="price-asc">Harga: Terendah</option>
                  <option value="price-desc">Harga: Tertinggi</option>
                  <option value="name-asc">Nama Model: A - Z</option>
                  <option value="brand-asc">Merek: A - Z</option>
                </select>
              </div>
            )}

            <div className="category-row" aria-label="Filter kategori motor">
              <button
                type="button"
                className={`category-chip ${activeCategory === "All" ? "active" : ""}`}
                onClick={() => setActiveCategory("All")}
              >
                Semua
              </button>
              {categories.map((category) => (
                <button
                  key={category}
                  type="button"
                  className={`category-chip ${activeCategory === category ? "active" : ""}`}
                  onClick={() => setActiveCategory(category)}
                >
                  {category}
                </button>
              ))}
            </div>
          </section>
        )}

        {isLoadingMotors && (
          <div className="product-grid" aria-label="Memuat motor">
            {[1, 2, 3, 4, 5, 6].map((item) => (
              <div className="skeleton-card" key={item}>
                <div className="skeleton-shimmer skeleton-image" />
                <div className="skeleton-body">
                  <div className="skeleton-shimmer skeleton-line short" />
                  <div className="skeleton-shimmer skeleton-line medium" />
                  <div className="skeleton-shimmer skeleton-line" />
                </div>
              </div>
            ))}
          </div>
        )}

        {!isLoadingMotors && motorError && (
          <div className="empty-state" role="status">
            <div className="empty-state-icon">
              <Search size={22} />
            </div>
            <h3>Katalog motor belum dapat dimuat</h3>
            <p>{motorError}</p>
            <button
              type="button"
              className="primary-button"
              onClick={() => setLoadAttempt((attempt) => attempt + 1)}
            >
              Coba Lagi
            </button>
          </div>
        )}

        {!isLoadingMotors && !motorError && activeTab === "home" && (
          <>
            <section className="product-section">
              <div className="section-header">
                <div>
                  <h2>Motor Terlaris</h2>
                  <p className="section-subtitle">
                    Unit favorit pelanggan dengan minat pemesanan tertinggi
                  </p>
                </div>
                <button
                  type="button"
                  className="text-button inline"
                  onClick={() => navigate("/dashboard?tab=motor")}
                >
                  Lihat semua
                </button>
              </div>

              <div className="product-grid">
                {bestSellers.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    isFavorite={favorites.includes(product.id)}
                    onToggleFavorite={toggleFavorite}
                    onSelect={handleSelectProduct}
                  />
                ))}
              </div>
            </section>

            {latestMotors.length > 0 && (
              <section className="product-section">
                <div className="section-header">
                  <div>
                    <h2>Motor Terbaru</h2>
                    <p className="section-subtitle">
                      Model tahun 2024 yang tersedia untuk konsultasi & pemesanan
                    </p>
                  </div>
                </div>
                <div className="product-grid">
                  {latestMotors.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      isFavorite={favorites.includes(product.id)}
                      onToggleFavorite={toggleFavorite}
                      onSelect={handleSelectProduct}
                    />
                  ))}
                </div>
              </section>
            )}

            {recommendedMotors.length > 0 && (
              <section className="product-section">
                <div className="section-header">
                  <div>
                    <h2>Rekomendasi Untukmu</h2>
                    <p className="section-subtitle">
                      Pilihan motor terbaik sesuai beragam kebutuhan berkendara
                    </p>
                  </div>
                </div>
                <div className="product-grid">
                  {recommendedMotors.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      isFavorite={favorites.includes(product.id)}
                      onToggleFavorite={toggleFavorite}
                      onSelect={handleSelectProduct}
                    />
                  ))}
                </div>
              </section>
            )}

            <section aria-labelledby="home-promo-title">
              <div className="section-header" style={{ marginBottom: 12 }}>
                <div>
                  <h2 id="home-promo-title">Promo & Program Spesial Dealer</h2>
                  <p className="section-subtitle">
                    Layanan resmi untuk memudahkan pembelian motor barumu
                  </p>
                </div>
                <button
                  type="button"
                  className="text-button inline"
                  onClick={() => navigate("/promo")}
                >
                  Selengkapnya
                </button>
              </div>
              <div className="cards-3col">
                <article className="promo-offer-card">
                  <span className="promo-pill">Pembiayaan Fleksibel</span>
                  <h3>Simulasi Cicilan Ringan</h3>
                  <p>
                    Pilih tenor 12, 24, atau 36 bulan dengan perkiraan angsuran yang
                    transparan sebelum memesan.
                  </p>
                </article>
                <article className="promo-offer-card">
                  <span className="promo-pill">Showroom Experience</span>
                  <h3>Jadwal Test Ride Gratis</h3>
                  <p>
                    Rasakan langsung kenyamanan berkendara sebelum menentukan pilihan
                    motor impianmu.
                  </p>
                </article>
                <article className="promo-offer-card">
                  <span className="promo-pill">Layanan Purna Jual</span>
                  <h3>Konsultasi Sales Resmi</h3>
                  <p>
                    Tim konsultan kami siap membantu informasi ketersediaan warna, unit,
                    dan pengurusan dokumen STNK/BPKB.
                  </p>
                </article>
              </div>
            </section>

            <section aria-labelledby="home-trust-title">
              <div className="section-header" style={{ marginBottom: 12 }}>
                <div>
                  <h2 id="home-trust-title">Mengapa Memilih MotoDeal?</h2>
                </div>
              </div>
              <div className="cards-3col">
                <article className="feature-card">
                  <div className="feature-icon-badge">
                    <ShieldCheck size={22} />
                  </div>
                  <h3>Data Model Resmi</h3>
                  <p>
                    Seluruh model kendaraan bersumber dari katalog resmi NHTSA vPIC dengan
                    informasi tipe dan tahun yang akurat.
                  </p>
                </article>
                <article className="feature-card">
                  <div className="feature-icon-badge accent">
                    <CreditCard size={22} />
                  </div>
                  <h3>Proses Pemesanan Sederhana</h3>
                  <p>
                    Pesan unit secara langsung, pilih warna dan metode pembayaran, lalu
                    pantau status pesananmu kapan saja.
                  </p>
                </article>
                <article className="feature-card">
                  <div className="feature-icon-badge">
                    <Wrench size={22} />
                  </div>
                  <h3>Dukungan Bengkel Resmi</h3>
                  <p>
                    Garansi resmi pabrikan dan layanan servis berkala oleh teknisi
                    tersertifikasi.
                  </p>
                </article>
              </div>
            </section>

            <footer className="dealer-footer">
              <div>
                <strong>MotoDeal Customer Showroom</strong>
                <div>Jl. Jenderal Sudirman Kav. 52, Jakarta · Buka Setiap Hari 08.30 - 18.00 WIB</div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Award size={16} color="#e11d48" />
                <span>Katalog Resmi NHTSA vPIC · Foto Wikimedia Commons</span>
              </div>
            </footer>
          </>
        )}

        {!isLoadingMotors && !motorError && (isMotorPage || isFavoritePage) && (
          <section className="product-section">
            <div className="section-header">
              <div>
                <h3>
                  {isFavoritePage ? "Daftar Motor Tersimpan" : "Semua Pilihan Motor"}
                </h3>
                {isMotorPage && (
                  <p className="catalog-photo-note">
                    Menampilkan foto unik dari setiap model motor yang tersedia.
                  </p>
                )}
              </div>
              <span className="catalog-result-count tabular-nums">
                {visibleProducts.length} / {filteredProducts.length} motor
              </span>
            </div>

            {filteredProducts.length > 0 ? (
              <>
                <div className="product-grid">
                  {visibleProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      isFavorite={favorites.includes(product.id)}
                      onToggleFavorite={toggleFavorite}
                      onSelect={handleSelectProduct}
                      showRemoveFavorite={isFavoritePage}
                    />
                  ))}
                </div>
                {visibleProducts.length < filteredProducts.length && (
                  <div className="catalog-load-more">
                    <button
                      type="button"
                      className="outline-button"
                      onClick={() =>
                        setVisibleMotorCount((count) =>
                          Math.min(count + MOTORS_PER_BATCH, filteredProducts.length),
                        )
                      }
                    >
                      Tampilkan{" "}
                      {Math.min(
                        MOTORS_PER_BATCH,
                        filteredProducts.length - visibleProducts.length,
                      )}{" "}
                      motor lainnya
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="empty-state">
                <div className="empty-state-icon">
                  {isFavoritePage ? <Heart size={22} /> : <Search size={22} />}
                </div>
                <h3>
                  {isFavoritePage ? "Belum ada motor favorit" : "Motor tidak ditemukan"}
                </h3>
                <p>
                  {isFavoritePage
                    ? "Tekan ikon hati pada kartu motor untuk menyimpannya ke daftar favorit."
                    : "Coba ubah filter kategori, merek, kisaran harga, atau kata kunci lain."}
                </p>
                {isFavoritePage ? (
                  <button
                    type="button"
                    className="primary-button"
                    onClick={() => navigate("/dashboard?tab=motor")}
                  >
                    Jelajahi Katalog
                  </button>
                ) : (
                  <button
                    type="button"
                    className="outline-button"
                    onClick={() => {
                      setSearchTerm("");
                      setActiveBrand("All");
                      setActiveCategory("All");
                      setPriceRange("All");
                      setSortBy("default");
                    }}
                  >
                    Reset Semua Filter
                  </button>
                )}
              </div>
            )}
          </section>
        )}
      </div>

      {/* Modal Detail Motor Lengkap */}
      {selectedProduct && (
        <div className="detail-modal" onClick={() => setSelectedProduct(null)}>
          <div
            className="detail-modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="detail-product-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="detail-gallery-wrap">
              <button
                type="button"
                className="profile-dialog-close"
                aria-label="Tutup detail motor"
                style={{ position: "absolute", top: 16, right: 16, zIndex: 5 }}
                onClick={() => setSelectedProduct(null)}
              >
                <X size={18} />
              </button>

              <MotorImage
                src={selectedProduct.image}
                alt={selectedProduct.name}
                className="detail-image"
                motorId={selectedProduct.id}
                makeId={selectedProduct.makeId}
                imageSourceUrl={selectedProduct.imageSourceUrl}
                imageCredit={selectedProduct.imageCredit}
                imageLicense={selectedProduct.imageLicense}
              />

              <div className="detail-thumb-row" aria-label="Galeri foto motor">
                <button
                  type="button"
                  className={`detail-thumb-btn ${activeThumb === 0 ? "active" : ""}`}
                  onClick={() => setActiveThumb(0)}
                >
                  <img
                    src={selectedProduct.image}
                    alt={`${selectedProduct.name} tampak utama`}
                    style={{ width: "100%", height: "100%", objectFit: "contain" }}
                  />
                </button>
                <button
                  type="button"
                  className={`detail-thumb-btn ${activeThumb === 1 ? "active" : ""}`}
                  onClick={() => setActiveThumb(1)}
                  title="Tampak detail"
                >
                  <img
                    src={selectedProduct.image}
                    alt={`${selectedProduct.name} tampak samping`}
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                      transform: "scale(1.15)",
                    }}
                  />
                </button>
              </div>
            </div>

            <div className="detail-content">
              <div className="detail-headline">
                <div>
                  <p>{selectedProduct.brand}</p>
                  <h3 id="detail-product-title">{selectedProduct.name}</h3>
                </div>
                <div className="detail-price-box">
                  <small>
                    {selectedProduct.priceIsEstimate ? "Estimasi Harga OTR" : "Harga OTR"}
                  </small>
                  <strong className="tabular-nums">
                    {formatCurrencyIDR(selectedProduct.price)}
                  </strong>
                </div>
              </div>

              <div>
                <span
                  style={{
                    display: "block",
                    marginBottom: 8,
                    fontSize: "0.84rem",
                    fontWeight: 700,
                    color: "var(--primary)",
                  }}
                >
                  Pilihan Warna Showroom
                </span>
                <div className="color-picker-row">
                  {MOTOR_COLOR_OPTIONS.map((color) => (
                    <button
                      key={color.name}
                      type="button"
                      className={`color-option ${selectedColor === color.name ? "active" : ""}`}
                      onClick={() => setSelectedColor(color.name)}
                    >
                      <span
                        className="color-dot"
                        style={{ backgroundColor: color.hex }}
                        aria-hidden="true"
                      />
                      {color.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="detail-spec-grid">
                <div className="detail-spec-item">
                  <span>Merek</span>
                  <strong>{selectedProduct.brand}</strong>
                </div>
                <div className="detail-spec-item">
                  <span>Tahun Model</span>
                  <strong>{selectedProduct.year}</strong>
                </div>
                <div className="detail-spec-item">
                  <span>Kategori</span>
                  <strong>{selectedProduct.category}</strong>
                </div>
                <div className="detail-spec-item">
                  <span>Tipe Kendaraan</span>
                  <strong>{selectedProduct.vehicleType || "Motorcycle"}</strong>
                </div>
              </div>

              <div>
                <strong style={{ display: "block", marginBottom: 6, fontSize: "0.9rem" }}>
                  Deskripsi & Keunggulan
                </strong>
                <p style={{ margin: "0 0 8px", color: "var(--text-secondary)", fontSize: "0.88rem", lineHeight: 1.6 }}>
                  {selectedProduct.description ||
                    `${selectedProduct.brand} ${selectedProduct.name} merupakan model resmi tahun ${selectedProduct.year} pada segmen ${selectedProduct.category}.`}
                </p>
                <ul style={{ margin: 0, paddingLeft: 18, color: "var(--text-secondary)", fontSize: "0.86rem", lineHeight: 1.65 }}>
                  {getMotorHighlights(selectedProduct.category).map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              </div>

              {estimatedMonthly != null && (
                <div className="installment-box">
                  <div className="installment-header">
                    <div>
                      <span style={{ fontSize: "0.78rem", color: "var(--muted)", fontWeight: 700 }}>
                        SIMULASI ESTIMASI CICILAN (DP 20%)
                      </span>
                      <div style={{ fontSize: "1.1rem", fontWeight: 800, color: "var(--primary)" }} className="tabular-nums">
                        {formatCurrencyIDR(estimatedMonthly)} / bulan
                      </div>
                    </div>
                    <div className="installment-tenors" role="group" aria-label="Pilih tenor cicilan">
                      {[12, 24, 36].map((tenor) => (
                        <button
                          key={tenor}
                          type="button"
                          className={`tenor-pill ${selectedTenor === tenor ? "active" : ""}`}
                          onClick={() => setSelectedTenor(tenor)}
                        >
                          {tenor} bln
                        </button>
                      ))}
                    </div>
                  </div>
                  <small style={{ color: "var(--muted)", fontSize: "0.76rem" }}>
                    <Tag size={12} style={{ display: "inline", marginRight: 4 }} />
                    Perkiraan simulasi kredit showroom; rincian final dikonfirmasi tim sales.
                  </small>
                </div>
              )}

              <div className="detail-actions">
                <button
                  type="button"
                  className="outline-button"
                  onClick={handleOpenSalesModal}
                >
                  <MessageCircle size={16} /> Hubungi Sales
                </button>
                <button
                  type="button"
                  className="dark-button"
                  onClick={handleAddToCart}
                >
                  <ShoppingCart size={16} /> Keranjang
                </button>
                <button
                  type="button"
                  className="primary-button"
                  onClick={() => {
                    const chosen = selectedProduct;
                    setSelectedProduct(null);
                    navigate("/orders", {
                      state: {
                        motorId: chosen.id,
                        colorOption: selectedColor,
                      },
                    });
                  }}
                >
                  Pesan Sekarang <ArrowRight size={16} />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Konsultasi Sales */}
      {showSalesModal && (
        <div className="profile-dialog-backdrop" onClick={() => setShowSalesModal(false)}>
          <div
            className="profile-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="sales-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="profile-dialog-header">
              <h2 id="sales-modal-title">Hubungi Sales MotoDeal</h2>
              <button
                type="button"
                className="profile-dialog-close"
                aria-label="Tutup"
                onClick={() => setShowSalesModal(false)}
              >
                <X size={18} />
              </button>
            </div>

            <form className="customer-form-grid" onSubmit={handleSendSalesInquiry}>
              <label className="customer-form-field full">
                <span>Nama lengkap</span>
                <input
                  type="text"
                  required
                  value={salesForm.name}
                  onChange={(event) =>
                    setSalesForm((prev) => ({ ...prev, name: event.target.value }))
                  }
                />
              </label>
              <label className="customer-form-field full">
                <span>Nomor WhatsApp / Telepon</span>
                <input
                  type="text"
                  required
                  placeholder="+62 812-..."
                  value={salesForm.phone}
                  onChange={(event) =>
                    setSalesForm((prev) => ({ ...prev, phone: event.target.value }))
                  }
                />
              </label>
              <label className="customer-form-field full">
                <span>Pesan untuk tim sales</span>
                <textarea
                  required
                  value={salesForm.message}
                  onChange={(event) =>
                    setSalesForm((prev) => ({ ...prev, message: event.target.value }))
                  }
                />
              </label>
              <div
                className="customer-form-field full"
                style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}
              >
                <button
                  type="button"
                  className="outline-button"
                  onClick={() => setShowSalesModal(false)}
                >
                  Batal
                </button>
                <button type="submit" className="primary-button">
                  Kirim Pertanyaan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toastMessage && (
        <div className="toast-banner" role="status">
          <CheckCircle2 size={18} color="#4ade80" />
          <span>{toastMessage}</span>
        </div>
      )}
    </CustomerLayout>
  );
};

export default DashboardPage;

