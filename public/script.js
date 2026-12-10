const productGrid = document.getElementById("product-grid");
const cartPanel = document.getElementById("cart-panel");
const overlay = document.getElementById("overlay");
const cartItemsEl = document.getElementById("cart-items");
const cartCountEl = document.getElementById("cart-count");
const cartTotalEl = document.getElementById("cart-total");
let products = [];
let cart = [];

async function loadProducts() {
  try {
    const response = await fetch("/api/products");
    products = await response.json();
    renderProducts(products);
  } catch (error) {
    productGrid.innerHTML = "<p>Could not load products. Please refresh the page.</p>";
  }
}

function renderProducts(items) {
  productGrid.innerHTML = items.map(product => `
    <article class="product-card">
      <div class="product-art">${product.emoji}</div>
      <div class="product-info">
        <span class="category">${product.category}</span>
        <h3>${product.name}</h3>
        <p>${product.description}</p>
        <div class="product-bottom">
          <strong>₹${product.price.toLocaleString("en-IN")}</strong>
          <button class="add-button" data-add="${product.id}">Add to cart</button>
        </div>
      </div>
    </article>`).join("");
}

function addToCart(id) {
  const item = cart.find(product => product.id === id);
  if (item) item.quantity += 1;
  else {
    const product = products.find(product => product.id === id);
    cart.push({ ...product, quantity: 1 });
  }
  renderCart();
  showToast("Product added to cart");
}

function renderCart() {
  const count = cart.reduce((sum, item) => sum + item.quantity, 0);
  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  cartCountEl.textContent = count;
  cartTotalEl.textContent = `₹${total.toLocaleString("en-IN")}`;
  if (!cart.length) {
    cartItemsEl.innerHTML = "<p>Your cart is empty.</p>";
    return;
  }
  cartItemsEl.innerHTML = cart.map(item => `
    <div class="cart-row">
      <div><strong>${item.emoji} ${item.name}</strong><small>₹${item.price.toLocaleString("en-IN")} each</small></div>
      <div class="qty">
        <button data-change="${item.id}" data-amount="-1">−</button>
        <span>${item.quantity}</span>
        <button data-change="${item.id}" data-amount="1">+</button>
      </div>
    </div>`).join("");
}

function changeQuantity(id, amount) {
  const item = cart.find(product => product.id === id);
  if (!item) return;
  item.quantity += amount;
  cart = cart.filter(product => product.quantity > 0);
  renderCart();
}

function openCart() {
  cartPanel.classList.add("open");
  overlay.classList.add("show");
}
function closeCart() {
  cartPanel.classList.remove("open");
  overlay.classList.remove("show");
}
function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2200);
}

productGrid.addEventListener("click", event => {
  const button = event.target.closest("[data-add]");
  if (button) addToCart(Number(button.dataset.add));
});
cartItemsEl.addEventListener("click", event => {
  const button = event.target.closest("[data-change]");
  if (button) changeQuantity(Number(button.dataset.change), Number(button.dataset.amount));
});
document.getElementById("cart-toggle").addEventListener("click", openCart);
document.getElementById("close-cart").addEventListener("click", closeCart);
overlay.addEventListener("click", closeCart);
document.getElementById("search").addEventListener("input", event => {
  const query = event.target.value.toLowerCase();
  renderProducts(products.filter(product =>
    product.name.toLowerCase().includes(query) || product.category.toLowerCase().includes(query)
  ));
});

document.getElementById("checkout").addEventListener("click", async () => {
  const customer = document.getElementById("customer-name").value.trim();
  if (!customer) return showToast("Please enter your name");
  if (!cart.length) return showToast("Your cart is empty");
  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  try {
    const response = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ customer, items: cart.map(({ id, name, price, quantity }) => ({ id, name, price, quantity })), total })
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.message || "Order failed");
    cart = [];
    renderCart();
    document.getElementById("customer-name").value = "";
    closeCart();
    showToast(`${result.message} Order ID: ${result.orderId}`);
  } catch (error) {
    showToast(error.message || "Could not place order");
  }
});

loadProducts();
renderCart();