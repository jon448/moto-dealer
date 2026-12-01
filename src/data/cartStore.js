export const CART_KEY = "motodeal-cart";
const CART_UPDATED_EVENT = "motodeal:cart-updated";

export const readCart = () => {
  try {
    const savedCart = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
    return Array.isArray(savedCart)
      ? savedCart.filter(
          (item) =>
            Number.isInteger(item.productId) &&
            Number.isInteger(item.quantity) &&
            item.quantity > 0,
        )
      : [];
  } catch (error) {
    console.error("Could not read MotoDeal cart.", error);
    return [];
  }
};

export const saveCart = (cart) => {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  window.dispatchEvent(new Event(CART_UPDATED_EVENT));
};

export const subscribeToCart = (callback) => {
  window.addEventListener(CART_UPDATED_EVENT, callback);
  window.addEventListener("storage", callback);

  return () => {
    window.removeEventListener(CART_UPDATED_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
};

export const addToCart = (productId) => {
  const cart = readCart();
  const existingItem = cart.find((item) => item.productId === productId);
  const updatedCart = existingItem
    ? cart.map((item) =>
        item.productId === productId
          ? { ...item, quantity: item.quantity + 1 }
          : item,
      )
    : [...cart, { productId, quantity: 1 }];

  saveCart(updatedCart);
};

export const updateCartQuantity = (productId, quantity) => {
  if (quantity <= 0) {
    saveCart(readCart().filter((item) => item.productId !== productId));
    return;
  }

  saveCart(
    readCart().map((item) =>
      item.productId === productId ? { ...item, quantity } : item,
    ),
  );
};

export const removeFromCart = (productId) => {
  saveCart(readCart().filter((item) => item.productId !== productId));
};
