import { ArrowRight, CalendarCheck, CreditCard, Wrench } from "lucide-react";
import { useNavigate } from "react-router-dom";
import CustomerLayout from "../components/CustomerLayout";

const PROMOTIONS = [
  {
    title: "Simulasi Cicilan Ringan",
    category: "Pembiayaan Fleksibel",
    description:
      "Pilih tenor 12, 24, atau 36 bulan untuk melihat perkiraan angsuran sebelum mengajukan pemesanan.",
    icon: CreditCard,
  },
  {
    title: "Jadwal Test Ride",
    category: "Showroom Experience",
    description:
      "Hubungi tim sales untuk menanyakan ketersediaan unit dan menjadwalkan test ride di showroom.",
    icon: CalendarCheck,
  },
  {
    title: "Konsultasi Purna Jual",
    category: "Layanan Pelanggan",
    description:
      "Dapatkan bantuan mengenai pilihan motor, ketersediaan unit, serta dokumen kendaraan.",
    icon: Wrench,
  },
];

const PromoPage = () => {
  const navigate = useNavigate();

  return (
    <CustomerLayout title="Promo Dealer">
      <div className="customer-page">
        <section className="greeting-bar">
          <div>
            <p className="eyebrow">Layanan MotoDeal</p>
            <h1>Promo & Program Spesial</h1>
            <p className="section-subtitle">
              Temukan layanan yang membantu proses memilih dan memesan motor.
            </p>
          </div>
          <button
            type="button"
            className="primary-button"
            onClick={() => navigate("/dashboard?tab=motor")}
          >
            Lihat Katalog <ArrowRight size={16} />
          </button>
        </section>

        <section className="cards-3col" aria-label="Program dealer">
          {PROMOTIONS.map(({ title, category, description, icon: Icon }) => (
            <article className="promo-offer-card" key={title}>
              <span className="promo-pill">{category}</span>
              <Icon size={28} color="var(--accent)" aria-hidden="true" />
              <h2>{title}</h2>
              <p>{description}</p>
              <button
                type="button"
                className="text-button inline"
                onClick={() => navigate("/dashboard?tab=motor")}
              >
                Pilih motor <ArrowRight size={15} />
              </button>
            </article>
          ))}
        </section>
      </div>
    </CustomerLayout>
  );
};

export default PromoPage;
