import { Heart, Trash2 } from "lucide-react";
import MotorImage from "./MotorImage";
import { formatCurrencyIDR } from "../data/customerOrderStore";

const ProductCard = ({
  product,
  isFavorite,
  onToggleFavorite,
  onSelect,
  showRemoveFavorite = false,
}) => {
  return (
    <article className="product-card">
      <div className="product-image-wrap">
        <span className="card-promo-badge">
          {product.year} · {product.category}
        </span>

        <MotorImage
          src={product.image}
          alt={product.name}
          className="product-image"
          motorId={product.id}
          makeId={product.makeId}
          imageSourceUrl={product.imageSourceUrl}
          imageCredit={product.imageCredit}
          imageLicense={product.imageLicense}
        />

        <button
          type="button"
          className={`favorite-button ${isFavorite ? "active" : ""}`}
          aria-label={
            isFavorite
              ? `Remove ${product.name} from favorites`
              : `Add ${product.name} to favorites`
          }
          onClick={() => onToggleFavorite(product.id)}
        >
          <Heart size={16} fill={isFavorite ? "currentColor" : "none"} />
        </button>
      </div>

      <div className="product-body">
        <div className="product-headline">
          <div>
            <p className="product-brand">{product.brand}</p>
            <h3>{product.name}</h3>
          </div>
        </div>

        <div className="product-meta-row">
          <span>Model {product.year}</span>
          <span className="meta-dot" />
          <span>{product.category}</span>
          <span className="meta-dot" />
          <span>{product.vehicleType || "Motorcycle"}</span>
        </div>

        <div className="product-foot">
          <div>
            <p className="price-label">
              {product.priceIsEstimate ? "Estimasi mulai" : "Harga OTR"}
            </p>
            <strong className="tabular-nums">{formatCurrencyIDR(product.price)}</strong>
          </div>

          <div style={{ display: "flex", gap: 6 }}>
            {showRemoveFavorite && (
              <button
                type="button"
                className="outline-button"
                style={{ minHeight: 40, padding: "8px 10px" }}
                aria-label={`Hapus ${product.name} dari favorit`}
                onClick={() => onToggleFavorite(product.id)}
              >
                <Trash2 size={15} />
              </button>
            )}
            <button
              type="button"
              className="detail-button"
              onClick={() => onSelect(product)}
            >
              Lihat Detail
            </button>
          </div>
        </div>
      </div>
    </article>
  );
};

export default ProductCard;

