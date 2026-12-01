import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, ClipboardList, ShoppingBag } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import CustomerLayout from "../components/CustomerLayout";
import MotorImage from "../components/MotorImage";
import { getCurrentUser } from "../data/authStore";
import {
  formatCurrencyIDR,
  readCustomerOrders,
  saveCustomerOrder,
} from "../data/customerOrderStore";
import { fetchMotorData } from "../data/motorData";

const OrdersPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const checkout = location.state;
  const [motors, setMotors] = useState([]);
  const [orders, setOrders] = useState(readCustomerOrders);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    let ignore = false;

    const loadMotors = async () => {
      try {
        const { motors: products } = await fetchMotorData();
        if (!ignore) setMotors(products);
      } catch (error) {
        console.error("Could not load motorcycle details for orders.", error);
        if (!ignore) setLoadError("Detail motor belum dapat dimuat. Silakan coba lagi.");
      } finally {
        if (!ignore) setIsLoading(false);
      }
    };

    void loadMotors();
    return () => {
      ignore = true;
    };
  }, []);

  const product = useMemo(
    () => motors.find((motor) => motor.id === checkout?.motorId),
    [motors, checkout?.motorId],
  );
  const quantity =
    Number.isInteger(checkout?.quantity) && checkout.quantity > 0
      ? checkout.quantity
      : 1;

  const handleConfirmOrder = () => {
    if (!product) return;

    try {
      saveCustomerOrder({
        motorId: product.id,
        motorName: product.name,
        brand: product.brand,
        image: product.image,
        color: checkout.colorOption || "Hitam",
        quantity,
        price: product.price ?? null,
        priceIsEstimate: Boolean(product.priceIsEstimate),
        customerName: getCurrentUser()?.name || "",
      });
      setOrders(readCustomerOrders());
      setActionError("");
      navigate("/orders", { replace: true, state: null });
    } catch (error) {
      console.error("Could not save MotoDeal order.", error);
      setActionError("Pesanan belum dapat disimpan. Silakan coba kembali.");
    }
  };

  return (
    <CustomerLayout title="Pesanan Saya">
      <div className="customer-page">
        {checkout?.motorId != null && (
          <section className="order-history-card">
            <div className="section-header">
              <div>
                <p className="eyebrow">Pemesanan</p>
                <h1>Konfirmasi Pesanan</h1>
              </div>
            </div>

            {isLoading ? (
              <p role="status">Memuat detail motor...</p>
            ) : loadError ? (
              <div className="auth-alert error" role="alert">{loadError}</div>
            ) : product ? (
              <>
                <div className="order-card-body">
                  <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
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
                    <div>
                      <strong>{product.brand} {product.name}</strong>
                      <p>Warna: {checkout.colorOption || "Hitam"} · Jumlah: {quantity}</p>
                      <p>{product.priceIsEstimate ? "Estimasi harga" : "Harga OTR"}</p>
                    </div>
                  </div>
                  <strong className="tabular-nums">
                    {formatCurrencyIDR(product.price)}
                  </strong>
                </div>

                {actionError && (
                  <div className="auth-alert error" role="alert">{actionError}</div>
                )}
                <div className="order-card-actions">
                  <button
                    type="button"
                    className="outline-button"
                    onClick={() => navigate("/dashboard?tab=motor")}
                  >
                    <ArrowLeft size={16} /> Kembali ke katalog
                  </button>
                  <button
                    type="button"
                    className="primary-button"
                    onClick={handleConfirmOrder}
                  >
                    Konfirmasi Pesanan <ArrowRight size={16} />
                  </button>
                </div>
              </>
            ) : (
              <div className="auth-alert error" role="alert">
                Motor yang dipilih tidak ditemukan. Silakan pilih kembali dari katalog.
              </div>
            )}
          </section>
        )}

        <section>
          <div className="section-header">
            <div>
              <p className="eyebrow">MotoDeal</p>
              <h1>Riwayat Pesanan</h1>
              <p className="section-subtitle">Pantau pesanan motor yang sudah kamu ajukan.</p>
            </div>
          </div>

          {orders.length ? (
            <div className="order-card-list">
              {orders.map((order) => (
                <article className="order-history-card" key={order.id}>
                  <div className="order-card-top">
                    <strong>{order.id}</strong>
                    <span className="status-badge">{order.status}</span>
                  </div>
                  <div className="order-card-body">
                    <div>
                      <strong>{order.brand} {order.motorName}</strong>
                      <p>
                        {new Date(order.createdAt).toLocaleDateString("id-ID")} · Warna {order.color} · {order.quantity} unit
                      </p>
                    </div>
                    <strong className="tabular-nums">{formatCurrencyIDR(order.price)}</strong>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="order-history-card" style={{ textAlign: "center", justifyItems: "center" }}>
              <ClipboardList size={28} color="var(--muted)" />
              <strong>Belum ada pesanan</strong>
              <p className="section-subtitle">Motor yang kamu pesan akan muncul di sini.</p>
              <button
                type="button"
                className="primary-button"
                onClick={() => navigate("/dashboard?tab=motor")}
              >
                <ShoppingBag size={16} /> Jelajahi Katalog
              </button>
            </div>
          )}
        </section>
      </div>
    </CustomerLayout>
  );
};

export default OrdersPage;
