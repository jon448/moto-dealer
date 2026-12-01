import {
  Bike,
  ClipboardList,
  Heart,
  House,
  UserRound,
} from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";

const navItems = [
  { label: "Beranda", icon: House, path: "/dashboard" },
  { label: "Katalog", icon: Bike, path: "/dashboard?tab=motor" },
  { label: "Favorit", icon: Heart, path: "/dashboard?tab=favorite" },
  { label: "Pesanan", icon: ClipboardList, path: "/orders" },
  { label: "Profil", icon: UserRound, path: "/profile" },
];

const BottomNav = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const getActiveKey = () => {
    if (location.pathname === "/profile") return "Profil";
    if (location.pathname === "/orders") return "Pesanan";
    if (location.search.includes("favorite")) return "Favorit";
    if (location.search.includes("motor")) return "Katalog";
    return "Beranda";
  };

  const activeKey = getActiveKey();

  return (
    <nav className="bottom-nav" aria-label="Navigasi utama customer">
      {navItems.map(({ label, icon: Icon, path }) => (
        <button
          key={label}
          type="button"
          className={`nav-item ${activeKey === label ? "active" : ""}`}
          onClick={() => navigate(path)}
        >
          <span className="nav-icon">
            <Icon size={19} strokeWidth={activeKey === label ? 2.3 : 1.8} />
          </span>
          <span>{label}</span>
        </button>
      ))}
    </nav>
  );
};

export default BottomNav;

