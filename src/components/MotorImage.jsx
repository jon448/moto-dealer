import { useEffect, useRef, useState } from "react";
import { Bike } from "lucide-react";
import axios from "axios";

const API_BASE_URL = (
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? "http://localhost:3001" : "")
).replace(/\/+$/, "");

const MotorImage = ({ src, alt, className, motorId, makeId, imageSourceUrl, imageCredit, imageLicense }) => {
  const frameRef = useRef(null);
  const [image, setImage] = useState(src || "");
  const [attribution, setAttribution] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setImage(src || "");
    setAttribution(
      imageSourceUrl
        ? {
            sourceUrl: imageSourceUrl,
            credit: imageCredit,
            license: imageLicense,
            isIllustrative: false,
          }
        : null,
    );
    setHasError(false);

    if (src || !motorId || !makeId) return undefined;

    const loadImage = async () => {
      setIsLoading(true);
      try {
        const { data: payload } = await axios.get(
          `${API_BASE_URL}/api/motors/${makeId}/${motorId}/image`,
        );
        if (cancelled) return;

        setImage(payload.image || "");
        setAttribution(
          payload.imageSourceUrl
            ? {
                sourceUrl: payload.imageSourceUrl,
                credit: payload.imageCredit,
                license: payload.imageLicense,
                isIllustrative: payload.imageIsIllustrative === true,
                modelName: payload.imageModelName,
                brand: payload.imageBrand,
              }
            : null,
        );
        setHasError(!payload.image);
      } catch (error) {
        if (!cancelled) {
          console.error(`Could not load photo for ${alt}.`, error);
          setHasError(true);
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    const frame = frameRef.current;
    if (!frame || typeof IntersectionObserver === "undefined") {
      void loadImage();
      return () => {
        cancelled = true;
      };
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          void loadImage();
        }
      },
      { rootMargin: "160px" },
    );
    observer.observe(frame);

    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, [alt, imageCredit, imageLicense, imageSourceUrl, makeId, motorId, src]);

  return (
    <div ref={frameRef} className={`motor-image-frame ${className}`}>
      {image && !hasError ? (
        <img
          src={image}
          alt={
            attribution?.isIllustrative
              ? `Ilustrasi ${attribution.brand} ${attribution.modelName} untuk ${alt}`
              : alt
          }
          className="motor-image-source"
          loading="lazy"
          decoding="async"
          onError={() => setHasError(true)}
        />
      ) : (
        <div className="motor-image-fallback" role="img" aria-label={`Foto ${alt} tidak tersedia`}>
          <Bike size={28} aria-hidden="true" />
          <span>{isLoading ? "Mencari foto..." : "Foto belum tersedia"}</span>
        </div>
      )}
      {image && attribution?.sourceUrl && (
        <a
          className="motor-image-attribution"
          href={attribution.sourceUrl}
          target="_blank"
          rel="noreferrer"
          title={[
            attribution.isIllustrative
              ? `Foto ilustrasi: ${attribution.brand} ${attribution.modelName}`
              : null,
            attribution.credit || "Wikimedia Commons",
            attribution.license || "License details",
          ]
            .filter(Boolean)
            .join(" · ")}
        >
          {attribution.isIllustrative
            ? `Ilustrasi ${attribution.brand} ${attribution.modelName} · `
            : ""}
          {attribution.credit || "Wikimedia Commons"} · {attribution.license || "Lisensi"}
        </a>
      )}
    </div>
  );
};

export default MotorImage;
