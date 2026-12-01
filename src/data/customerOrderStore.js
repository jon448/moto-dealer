export const CUSTOMER_ORDERS_KEY = "motodeal-customer-orders";
export const SALES_INQUIRIES_KEY = "motodeal-sales-inquiries";

export const MOTOR_COLOR_OPTIONS = [
  { name: "Hitam", hex: "#1f2937" },
  { name: "Merah", hex: "#e11d48" },
  { name: "Putih", hex: "#f8fafc" },
];

export const formatCurrencyIDR = (value) => {
  if (value == null || !Number.isFinite(Number(value))) {
    return "Harga belum tersedia";
  }

  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value));
};

export const estimateMonthlyInstallment = (price, tenor) => {
  const numericPrice = Number(price);
  if (!Number.isFinite(numericPrice) || numericPrice <= 0 || !Number.isInteger(tenor) || tenor <= 0) {
    return null;
  }

  return Math.round((numericPrice * 0.8) / tenor);
};

const readStoredRecords = (key, label) => {
  try {
    const records = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(records) ? records : [];
  } catch (error) {
    console.error(`Could not read MotoDeal ${label}.`, error);
    return [];
  }
};

export const readCustomerOrders = () =>
  readStoredRecords(CUSTOMER_ORDERS_KEY, "customer orders");

export const saveCustomerOrder = (order) => {
  if (!order || !Number.isInteger(order.motorId) || !String(order.motorName || "").trim()) {
    throw new Error("Informasi motor untuk pesanan tidak lengkap.");
  }

  const savedOrder = {
    ...order,
    id: `MD-${Date.now()}`,
    createdAt: new Date().toISOString(),
    status: "Menunggu konfirmasi",
  };
  const orders = readCustomerOrders();
  localStorage.setItem(CUSTOMER_ORDERS_KEY, JSON.stringify([savedOrder, ...orders]));
  return savedOrder;
};

export const saveSalesInquiry = (inquiry) => {
  if (!inquiry || !String(inquiry.name || "").trim() || !String(inquiry.phone || "").trim()) {
    throw new Error("Nama dan nomor telepon wajib diisi untuk konsultasi.");
  }

  const savedInquiry = {
    ...inquiry,
    id: `INQ-${Date.now()}`,
    createdAt: new Date().toISOString(),
  };
  const inquiries = readStoredRecords(SALES_INQUIRIES_KEY, "sales inquiries");
  localStorage.setItem(SALES_INQUIRIES_KEY, JSON.stringify([savedInquiry, ...inquiries]));
  return savedInquiry;
};
