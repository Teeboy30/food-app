/* ==============================
   TEZA FOOD APP — Application Logic
   (Connected to Backend API)
   ============================== */

// ============ API HELPER ============
const API_BASE = '/api';

function getToken() {
  return localStorage.getItem('teza_token');
}

function setToken(token) {
  localStorage.setItem('teza_token', token);
}

function clearToken() {
  localStorage.removeItem('teza_token');
  localStorage.removeItem('teza_user');
}

function getUser() {
  const u = localStorage.getItem('teza_user');
  return u ? JSON.parse(u) : null;
}

function setUser(user) {
  localStorage.setItem('teza_user', JSON.stringify(user));
}

function isLoggedIn() {
  return !!getToken();
}

async function apiFetch(endpoint, options = {}) {
  const token = getToken();
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  try {
    const res = await fetch(API_BASE + endpoint, { ...options, headers });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Request failed');
    }
    return data;
  } catch (err) {
    console.error(`API Error [${endpoint}]:`, err.message);
    throw err;
  }
}

// ============ FOOD DATA ============
// Fallback data in case API is unavailable
const fallbackFoodItems = [
  { id: 1, name: "Pork Burger", category: "burgers", weight: "250g", price: 255, currency: "$", image: "images/pork_burger.png", ingredients: "Sesame burger bun, pork patty, melted cheese, pickles, onions, tomato slices, lettuce, creamy sauce" },
  { id: 2, name: "Alfredo Pizza", category: "pizza", weight: "250g", price: 205, currency: "$", image: "images/alfredo_pizza.png", ingredients: "Classic hand-tossed dough, alfredo cream sauce, mozzarella, parmesan, garlic, fresh herbs, mushrooms" },
  { id: 3, name: "California Rolls", category: "sushi", weight: "257g", price: 194, currency: "$", image: "images/california_rolls.png", ingredients: "Sushi rice, nori seaweed, imitation crab, avocado, cucumber, sesame seeds, soy sauce" },
  { id: 4, name: "Grilled Sausages", category: "hot dogs", weight: "300g", price: 175, currency: "$", image: "images/sausages.png", ingredients: "Premium pork sausages, grilled peppers, tomato relish, mustard, fresh herbs" },
  { id: 5, name: "Pepperoni Pizza", category: "pizza", weight: "300g", price: 290, currency: "$", image: "images/pepperoni_pizza.png", ingredients: "Hand-tossed dough, tomato sauce, mozzarella, pepperoni slices, oregano, olive oil" },
  { id: 6, name: "Double Beef Cheeseburger", category: "burgers", weight: "350g", price: 320, currency: "$", image: "images/double_cheeseburger.png", ingredients: "Sesame burger bun, two beef patties, melted cheese, pickles, onions, tomato slices, lettuce, creamy sauce" },
];

let foodItems = [...fallbackFoodItems];

// ============ APP STATE ============
let currentPage = "splash";
let cart = [];
let favorites = [];
let currentDetailItem = null;
let detailQty = 1;
let activeCategory = "all";
let pendingOTPPhone = null; // phone number awaiting OTP verification

// ============ INITIALIZATION ============
document.addEventListener("DOMContentLoaded", async () => {
  // Load food items from API
  try {
    const items = await apiFetch('/food');
    if (items && items.length > 0) {
      foodItems = items;
    }
  } catch (err) {
    console.log('Using fallback food data');
  }

  // If logged in, load cart and favorites from API
  if (isLoggedIn()) {
    await loadUserData();
  }

  // Splash screen → Home after 2.5 seconds
  setTimeout(() => {
    const splash = document.getElementById("page-splash");
    splash.classList.add("fade-out");
    setTimeout(() => {
      navigateTo("home");
      splash.style.display = "none";
    }, 600);
  }, 2500);

  // Render food grid
  renderFoodGrid();

  // Category filter clicks
  document.getElementById("category-filters").addEventListener("click", (e) => {
    const chip = e.target.closest(".category-chip");
    if (!chip) return;
    document
      .querySelectorAll(".category-chip")
      .forEach((c) => c.classList.remove("active"));
    chip.classList.add("active");
    activeCategory = chip.dataset.category;
    renderFoodGrid();
  });

  // Update profile UI if logged in
  updateProfileUI();
});

// Load user data from API
async function loadUserData() {
  try {
    // Load favorites
    const favs = await apiFetch('/favorites');
    favorites = favs || [];

    // Load cart
    const cartItems = await apiFetch('/cart');
    cart = cartItems || [];

    updateBadges();
  } catch (err) {
    console.log('Could not load user data:', err.message);
  }
}

// ============ NAVIGATION ============
function navigateTo(page) {
  document
    .querySelectorAll(".page")
    .forEach((p) => p.classList.remove("active"));

  const target = document.getElementById("page-" + page);
  if (target) {
    target.classList.add("active");
  }

  currentPage = page;

  // Show/hide bottom nav
  const nav = document.getElementById("bottom-nav");
  const pagesWithNav = [
    "home", "cart", "favorites", "profile",
    "signin", "signup", "otp", "order",
  ];
  if (pagesWithNav.includes(page)) {
    nav.classList.remove("hidden");
  } else {
    nav.classList.add("hidden");
  }

  // Update nav active state
  document.querySelectorAll(".nav-item").forEach((item) => {
    item.classList.remove("active");
    if (item.dataset.page === page) {
      item.classList.add("active");
    }
  });

  // Profile tab stays active for auth pages
  if (["signin", "signup", "otp"].includes(page)) {
    document
      .querySelector('.nav-item[data-page="profile"]')
      .classList.add("active");
  }

  // Render page-specific content
  if (page === "favorites") renderFavorites();
  if (page === "cart") renderCart();
  if (page === "payment") updateCheckout();
  if (page === "profile") updateProfileUI();

  window.scrollTo(0, 0);
}

// ============ FOOD GRID ============
function renderFoodGrid() {
  const grid = document.getElementById("food-grid");
  const filtered =
    activeCategory === "all"
      ? foodItems
      : foodItems.filter((item) => item.category === activeCategory);

  grid.innerHTML = filtered
    .map((item) => {
      const isFav = favorites.includes(item.id);
      return `
      <div class="food-card" data-id="${item.id}">
        <img class="food-image" src="${item.image}" alt="${item.name}"
             onclick="openDetail(${item.id})">
        <button class="btn-fav ${isFav ? "active" : ""}"
                onclick="event.stopPropagation(); toggleFav(${item.id})">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="${isFav ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
        </button>
        <div class="food-info" onclick="openDetail(${item.id})">
          <div class="food-name">${item.name}</div>
          <div class="food-weight">${item.weight}</div>
          <div class="food-bottom">
            <div class="food-price">${item.currency}${item.price.toFixed(2)}</div>
            <button class="btn-add-cart" onclick="event.stopPropagation(); quickAddToCart(${item.id})"
                    title="Add to cart"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg></button>
          </div>
        </div>
      </div>
    `;
    })
    .join("");

  if (filtered.length === 0) {
    grid.innerHTML = `
      <div class="empty-state" style="grid-column: 1/-1;">
        <div class="empty-icon"><svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" opacity="0.5"><path d="M3 6h18l-1.5 9h-15z"/><path d="M3 6l-1-3"/><circle cx="8" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M7 15h10"/></svg></div>
        <div class="empty-text">No items in this category yet</div>
      </div>
    `;
  }
}

// ============ PRODUCT DETAIL ============
function openDetail(id) {
  const item = foodItems.find((f) => f.id === id);
  if (!item) return;

  currentDetailItem = item;
  detailQty = 1;

  document.getElementById("detail-image").src = item.image;
  document.getElementById("detail-name").textContent = item.name;
  document.getElementById("detail-price").textContent = "$" + item.price.toFixed(2);
  document.getElementById("detail-ingredients").textContent = item.ingredients;
  document.getElementById("detail-qty").textContent = "1";

  const isFav = favorites.includes(item.id);
  const favBtn = document.getElementById("detail-fav-btn");
  favBtn.innerHTML = isFav ? '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>' : '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>';
  favBtn.classList.toggle("active", isFav);

  navigateTo("detail");
}

function changeDetailQty(delta) {
  detailQty = Math.max(1, detailQty + delta);
  document.getElementById("detail-qty").textContent = detailQty;
}

function toggleDetailFav() {
  if (!currentDetailItem) return;
  toggleFav(currentDetailItem.id);
  const isFav = favorites.includes(currentDetailItem.id);
  const favBtn = document.getElementById("detail-fav-btn");
  favBtn.innerHTML = isFav ? '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>' : '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>';
  favBtn.classList.toggle("active", isFav);
}

async function addToCartFromDetail() {
  if (!currentDetailItem) return;
  await addToCart(currentDetailItem.id, detailQty);
  showToast(`${currentDetailItem.name} added to cart!`);
  navigateTo("home");
}

// ============ FAVORITES ============
async function toggleFav(id) {
  const idx = favorites.indexOf(id);
  if (idx > -1) {
    favorites.splice(idx, 1);
  } else {
    favorites.push(id);
  }
  updateBadges();
  renderFoodGrid();

  // Sync to server if logged in
  if (isLoggedIn()) {
    try {
      await apiFetch(`/favorites/toggle/${id}`, { method: 'POST' });
    } catch (err) {
      // Revert on error
      if (idx > -1) favorites.push(id);
      else favorites.splice(favorites.indexOf(id), 1);
      updateBadges();
      renderFoodGrid();
    }
  }
}

async function clearFavorites() {
  favorites = [];
  updateBadges();
  renderFavorites();
  renderFoodGrid();
  showToast("Favorites cleared");

  if (isLoggedIn()) {
    try {
      await apiFetch('/favorites/clear', { method: 'DELETE' });
    } catch (err) { /* silent */ }
  }
}

function renderFavorites() {
  const list = document.getElementById("fav-list");
  if (favorites.length === 0) {
    list.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon"><svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" opacity="0.5"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg></div>
        <div class="empty-text">No favorites yet.<br>Tap the heart on any item to save it!</div>
      </div>
    `;
    return;
  }

  list.innerHTML = favorites
    .map((id) => {
      const item = foodItems.find((f) => f.id === id);
      if (!item) return "";
      return `
      <div class="fav-item">
        <img class="item-image" src="${item.image}" alt="${item.name}"
             onclick="openDetail(${item.id})">
        <div class="item-details">
          <div class="item-name">${item.name}</div>
          <div class="item-weight">${item.weight}</div>
          <div class="item-price">${item.currency}${item.price.toFixed(2)}</div>
          <button class="btn-add-cart-small" onclick="quickAddToCart(${item.id})"
                  title="Add to cart"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg></button>
        </div>
        <button class="btn-remove-item" onclick="removeFav(${item.id})"
                title="Remove from favorites"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
      </div>
    `;
    })
    .join("");
}

function removeFav(id) {
  toggleFav(id);
  renderFavorites();
}

// ============ CART ============
async function addToCart(id, qty = 1) {
  const existing = cart.find((c) => c.id === id || c.foodId === id);
  if (existing) {
    existing.qty += qty;
  } else {
    cart.push({ id, foodId: id, qty });
  }
  updateBadges();

  // Sync to server if logged in
  if (isLoggedIn()) {
    try {
      await apiFetch('/cart/add', {
        method: 'POST',
        body: JSON.stringify({ foodId: id, qty }),
      });
    } catch (err) { /* local state already updated */ }
  }
}

async function quickAddToCart(id) {
  await addToCart(id, 1);
  const item = foodItems.find((f) => f.id === id);
  showToast(`${item.name} added to cart!`);
}

async function removeFromCart(id) {
  cart = cart.filter((c) => c.id !== id && c.foodId !== id);
  updateBadges();
  renderCart();

  if (isLoggedIn()) {
    try {
      await apiFetch(`/cart/remove/${id}`, { method: 'DELETE' });
    } catch (err) { /* silent */ }
  }
}

async function clearCart() {
  cart = [];
  updateBadges();
  renderCart();
  showToast("Cart cleared");

  if (isLoggedIn()) {
    try {
      await apiFetch('/cart/clear', { method: 'DELETE' });
    } catch (err) { /* silent */ }
  }
}

async function updateCartQty(id, delta) {
  const item = cart.find((c) => c.id === id || c.foodId === id);
  if (!item) return;
  item.qty = Math.max(1, item.qty + delta);
  renderCart();

  if (isLoggedIn()) {
    try {
      await apiFetch('/cart/update', {
        method: 'PUT',
        body: JSON.stringify({ foodId: id, qty: item.qty }),
      });
    } catch (err) { /* silent */ }
  }
}

function getCartTotal() {
  return cart.reduce((sum, c) => {
    const foodId = c.foodId || c.id;
    const item = foodItems.find((f) => f.id === foodId);
    return sum + (item ? item.price * c.qty : 0);
  }, 0);
}

function renderCart() {
  const list = document.getElementById("cart-list");
  const orderBtn = document.getElementById("btn-order");

  if (cart.length === 0) {
    list.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon"><svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" opacity="0.5"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg></div>
        <div class="empty-text">Your cart is empty.<br>Add items from the menu!</div>
      </div>
    `;
    orderBtn.style.display = "none";
    return;
  }

  list.innerHTML = cart
    .map((cartItem) => {
      const foodId = cartItem.foodId || cartItem.id;
      const item = foodItems.find((f) => f.id === foodId);
      if (!item) return "";
      return `
      <div class="cart-item">
        <img class="item-image" src="${item.image}" alt="${item.name}">
        <div class="item-details">
          <div class="item-name">${item.name}</div>
          <div class="item-weight">${item.weight}</div>
          <div class="item-price">${item.currency}${item.price.toFixed(2)}</div>
          <div class="cart-qty">
            <button class="cart-qty-btn" onclick="updateCartQty(${foodId}, -1)">−</button>
            <span class="cart-qty-value">${cartItem.qty}</span>
            <button class="cart-qty-btn" onclick="updateCartQty(${foodId}, 1)">+</button>
          </div>
        </div>
        <button class="btn-remove-item" onclick="removeFromCart(${foodId})"
                title="Remove from cart"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
      </div>
    `;
    })
    .join("");

  const total = getCartTotal();
  orderBtn.textContent = `Price Order For $${total.toFixed(2)}`;
  orderBtn.style.display = "block";
}

// ============ CHECKOUT / PAYMENT ============
function updateCheckout() {
  const total = getCartTotal();
  document.getElementById("checkout-amount").textContent = "$" + total.toFixed(2);
  document.getElementById("checkout-total").textContent = "$" + total.toFixed(2);
}

async function placeOrder() {
  try {
    if (isLoggedIn()) {
      // Create payment intent
      const total = getCartTotal();
      const payment = await apiFetch('/payment/create-intent', {
        method: 'POST',
        body: JSON.stringify({ amount: total }),
      });

      // Confirm payment
      await apiFetch('/payment/confirm', {
        method: 'POST',
        body: JSON.stringify({ paymentIntentId: payment.id }),
      });

      // Place order
      await apiFetch('/orders', {
        method: 'POST',
        body: JSON.stringify({
          paymentId: payment.id,
          deliveryAddress: 'Default Address',
        }),
      });
    }

    // Clear local cart
    cart = [];
    updateBadges();
    navigateTo("order");
    showToast("Order placed successfully! 🎉");
  } catch (err) {
    showToast("Order failed: " + err.message);
  }
}

// ============ AUTH HANDLERS ============
async function handleLogin() {
  const phone = document.getElementById("signin-phone").value.trim();
  if (!phone || phone.length < 4) {
    showToast("Please enter a valid phone number");
    return;
  }

  try {
    await apiFetch('/auth/send-otp', {
      method: 'POST',
      body: JSON.stringify({ phone }),
    });

    pendingOTPPhone = phone;
    document.getElementById("otp-phone-display").textContent = phone;
    navigateTo("otp");
    showToast("OTP sent! Check your server terminal 📱");
  } catch (err) {
    showToast(err.message);
  }
}

async function handleRegister() {
  const name = document.getElementById("signup-name").value.trim();
  const phone = document.getElementById("signup-phone").value.trim();

  if (!name) {
    showToast("Please enter your name");
    return;
  }
  if (!phone || phone.length < 4) {
    showToast("Please enter a valid phone number");
    return;
  }

  try {
    await apiFetch('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, phone }),
    });

    pendingOTPPhone = phone;
    document.getElementById("otp-phone-display").textContent = phone;
    navigateTo("otp");
    showToast("OTP sent! Check your server terminal 📱");
  } catch (err) {
    showToast(err.message);
  }
}

async function handleVerifyOTP() {
  const otp = document.getElementById("otp-input").value.trim();

  if (!otp || otp.length !== 6) {
    showToast("Please enter the 6-digit OTP code");
    return;
  }

  try {
    const data = await apiFetch('/auth/verify-otp', {
      method: 'POST',
      body: JSON.stringify({ phone: pendingOTPPhone, otp }),
    });

    // Store token and user
    setToken(data.token);
    setUser(data.user);

    // Sync local cart/favorites to server
    await syncLocalDataToServer();

    // Load fresh data from server
    await loadUserData();

    showToast(`Welcome, ${data.user.name}! 👋`);
    navigateTo("home");
    updateProfileUI();
    renderFoodGrid();
  } catch (err) {
    showToast(err.message);
  }
}

async function handleResendOTP() {
  if (!pendingOTPPhone) return;

  try {
    await apiFetch('/auth/send-otp', {
      method: 'POST',
      body: JSON.stringify({ phone: pendingOTPPhone }),
    });
    showToast("New OTP sent! Check your server terminal 📱");
  } catch (err) {
    showToast(err.message);
  }
}

async function handleSocialLogin(provider) {
  showToast(`Connecting to ${provider}...`);
  console.log(`[SocialAuth] Starting login for ${provider}`);
  
  try {
    // Simulate a brief delay for the social popup
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    const data = await apiFetch('/auth/social-login', {
      method: 'POST',
      body: JSON.stringify({ 
        name: `${provider} User`, 
        provider 
      }),
    });

    console.log(`[SocialAuth] Received data:`, data);

    setToken(data.token);
    setUser(data.user);

    await syncLocalDataToServer();
    await loadUserData();

    console.log(`[SocialAuth] Login successful, redirecting...`);
    showToast(`Logged in with ${provider}! 👋`);
    navigateTo("home");
    updateProfileUI();
    renderFoodGrid();
  } catch (err) {
    console.error(`[SocialAuth] Login failed:`, err);
    showToast(`Failed to login with ${provider}`);
  }
}

// Sync local state to server after login
async function syncLocalDataToServer() {
  try {
    // Sync cart items
    for (const item of cart) {
      const foodId = item.foodId || item.id;
      await apiFetch('/cart/add', {
        method: 'POST',
        body: JSON.stringify({ foodId, qty: item.qty }),
      });
    }

    // Sync favorites
    for (const favId of favorites) {
      await apiFetch(`/favorites/toggle/${favId}`, { method: 'POST' });
    }
  } catch (err) {
    console.log('Sync error:', err.message);
  }
}

function handleLogout() {
  clearToken();
  cart = [];
  favorites = [];
  updateBadges();
  updateProfileUI();
  renderFoodGrid();
  showToast("Logged out successfully");
  navigateTo("home");
}

// ============ PROFILE UI ============
function updateProfileUI() {
  const profilePage = document.getElementById("page-profile");
  if (!profilePage) return;

  const user = getUser();

  // Find or create logged-in content area
  let loggedInArea = document.getElementById("profile-logged-in");
  let loggedOutArea = document.getElementById("profile-logged-out");

  if (!loggedInArea) {
    // First time — set up the profile page
    const menuList = profilePage.querySelector(".profile-menu-list");
    if (menuList) {
      // Add logout button and user info before menu
      const userInfo = document.createElement("div");
      userInfo.id = "profile-logged-in";
      userInfo.style.cssText = "padding: 0 20px; margin-bottom: 16px; display: none;";
      userInfo.innerHTML = `
        <div style="background: var(--bg); border-radius: var(--radius-lg); padding: 16px; display: flex; align-items: center; gap: 12px; margin-bottom: 12px;">
          <div style="width: 48px; height: 48px; border-radius: 50%; background: rgba(139,0,0,0.08); display: flex; align-items: center; justify-content: center;">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
          </div>
          <div>
            <div id="profile-user-name" style="font-weight: 600; font-size: 1.05rem;"></div>
            <div id="profile-user-phone" style="color: var(--text-secondary); font-size: 0.85rem;"></div>
          </div>
        </div>
        <button onclick="handleLogout()" style="width: 100%; padding: 12px; background: var(--primary); color: #fff; border: none; border-radius: var(--radius-lg); font-weight: 600; font-size: 0.95rem; cursor: pointer;">
          Log Out
        </button>
      `;
      menuList.parentNode.insertBefore(userInfo, menuList);
      loggedInArea = userInfo;
    }
  }

  if (user && isLoggedIn()) {
    // Show user info
    const nameEl = document.getElementById("profile-user-name");
    const phoneEl = document.getElementById("profile-user-phone");
    if (nameEl) nameEl.textContent = user.name;
    if (phoneEl) phoneEl.textContent = user.phone;
    if (loggedInArea) loggedInArea.style.display = "block";

    // Hide login button
    const loginBtn = profilePage.querySelector(".btn-login-profile");
    if (loginBtn) loginBtn.style.display = "none";
  } else {
    if (loggedInArea) loggedInArea.style.display = "none";

    // Show login button
    const loginBtn = profilePage.querySelector(".btn-login-profile");
    if (loginBtn) loginBtn.style.display = "block";
  }
}

// ============ BADGES ============
function updateBadges() {
  const cartBadge = document.getElementById("cart-badge");
  const favBadge = document.getElementById("fav-badge");

  const cartCount = cart.reduce((sum, c) => sum + c.qty, 0);
  cartBadge.textContent = cartCount;
  cartBadge.classList.toggle("visible", cartCount > 0);

  favBadge.textContent = favorites.length;
  favBadge.classList.toggle("visible", favorites.length > 0);
}

// ============ TOAST ============
function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2500);
}
