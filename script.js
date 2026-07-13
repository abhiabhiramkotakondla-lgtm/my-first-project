const STORAGE_KEY = 'shopvista-products';
const CART_KEY = 'shopvista-cart';
const CART_ITEMS_KEY = 'shopvista-cart-items';
const ORDERS_KEY = 'shopvista-orders';
const WISHLIST_KEY = 'shopvista-wishlist';
const TRANSPARENT_SRC = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==';

function displayProductName(name) {
  return String(name)
    .replace(/\d+/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

const initialProducts = [
  {
    id: crypto.randomUUID(),
    name: 'Wireless Headphones',
    price: 1999,
    category: 'Audio',
    description: 'Immersive sound and all-day comfort for your favorite music.',
    rating: 4.4,
    popularity: 420,
    createdAt: Date.now() - 1000*60*60*24*30
  },
  {
    id: crypto.randomUUID(),
    name: 'Smart Watch',
    price: 2499,
    category: 'Wearables',
    description: 'Track fitness and stay connected with a premium display.',
    rating: 4.2,
    popularity: 380,
    createdAt: Date.now() - 1000*60*60*24*60
  },
  {
    id: crypto.randomUUID(),
    name: 'Laptop Backpack',
    price: 1299,
    category: 'Travel',
    description: 'A stylish backpack built for daily commute and travel.',
    rating: 4.1,
    popularity: 260,
    createdAt: Date.now() - 1000*60*60*24*10
  }
];

// If products in storage are fewer than target, generate synthetic realistic products
function generateProductsIfNeeded(target = 700) {
  const existing = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  if (existing.length >= target) return existing;

  const categories = [
    'Electronics','Mobiles','Laptops','Fashion','Mens Clothing','Womens Clothing','Kids','Footwear','Watches','Beauty','Home & Kitchen','Furniture','Groceries','Sports','Books','Toys','Jewellery','Bags','Automotive','Pet Supplies','Health Care','Office Supplies','Garden','Music','Gaming','Accessories'
  ];

  const adjectives = ['Pro','Plus','Max','Lite','Ultra','Neo','Smart','Eco','Prime','Classic','Essential','Active','Basic','Deluxe'];
  const nouns = ['Headphones','Charger','Backpack','Sneakers','Watch','Mixer','Camera','Speaker','Shirt','Dress','Book','Toy','Bag','Sunglasses','Mouse','Keyboard','Mousepad','Bottle','Lamp','Cushion'];

  const result = [...existing];
  let idCounter = result.length + 1;
  while (result.length < target) {
    const cat = categories[result.length % categories.length];
    const adj = adjectives[Math.floor(Math.random()*adjectives.length)];
    const noun = nouns[Math.floor(Math.random()*nouns.length)];
    const name = `${cat} ${noun} ${adj} ${Math.floor(Math.random()*900+100)}`;
    const price = Math.floor(Math.random()*9900) + 99;
    const rating = (Math.random()*4 + 1).toFixed(1);
    const popularity = Math.floor(Math.random()*1000);
    const daysAgo = Math.floor(Math.random()*365);
    const createdAt = Date.now() - daysAgo*24*60*60*1000;
    const id = crypto ? crypto.randomUUID() : 'id-' + idCounter++;
    result.push({ id, name, price, category: cat, description: `High quality ${noun} ideal for ${cat.toLowerCase()} buyers.`, rating: Number(rating), popularity, createdAt });
  }

  localStorage.setItem(STORAGE_KEY, JSON.stringify(result));
  return result;
}

const productForm = document.getElementById('productForm');
const productGrid = document.getElementById('productGrid');
const formTitle = document.getElementById('formTitle');
const cancelEditButton = document.getElementById('cancelEdit');
const cartCountElement = document.getElementById('cartCount');
const toastEl = document.getElementById('toast');

// load products (generate if needed)
let products = JSON.parse(localStorage.getItem(STORAGE_KEY)) || initialProducts;
products = generateProductsIfNeeded(720);
let editingId = null;
let cartCount = Number(localStorage.getItem(CART_KEY)) || 0;
let cartItems = JSON.parse(localStorage.getItem(CART_ITEMS_KEY)) || [];
let wishlist = JSON.parse(localStorage.getItem(WISHLIST_KEY)) || [];

function saveProducts() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(products));
}

function updateCartCount() {
  // compute cartCount from cartItems quantities for consistency
  cartCount = cartItems.reduce((s, it) => s + (it.qty || 1), 0);
  if (cartCountElement) {
    cartCountElement.textContent = cartCount;
  }
  localStorage.setItem(CART_KEY, String(cartCount));
  localStorage.setItem(CART_ITEMS_KEY, JSON.stringify(cartItems));
}

function calcTotals() {
  const subtotal = cartItems.reduce((sum, item) => {
    const product = products.find((entry) => entry.id === item.id);
    return sum + ((product?.price || 0) * (item.qty || 1));
  }, 0);
  const tax = Math.round(subtotal * 0.05);
  const delivery = subtotal > 1000 || subtotal === 0 ? 0 : 49;
  const total = subtotal + tax + delivery;
  return { subtotal, tax, delivery, total };
}

function showToast(message) {
  if (!toastEl) return;
  toastEl.textContent = message;
  toastEl.classList.add('show');
  clearTimeout(toastEl._timeout);
  toastEl._timeout = setTimeout(() => toastEl.classList.remove('show'), 2200);
}

function saveCartItems() {
  localStorage.setItem(CART_ITEMS_KEY, JSON.stringify(cartItems));
  updateCartCount();
}

function updateCartStorage() {
  localStorage.setItem(CART_ITEMS_KEY, JSON.stringify(cartItems));
  updateCartCount();
}

function addToCart(id, qty = 1) {
  const existing = cartItems.find((c) => c.id === id);
  if (existing) existing.qty = (existing.qty || 0) + qty;
  else cartItems.push({ id, qty });
  saveCartItems();
}

function removeFromCart(id) {
  cartItems = cartItems.filter((c) => c.id !== id);
  saveCartItems();
}

function clearCart() {
  cartItems = [];
  saveCartItems();
}

function saveWishlist() {
  localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlist));
}

function toggleWishlist(id) {
  const idx = wishlist.indexOf(id);
  if (idx === -1) wishlist.push(id);
  else wishlist.splice(idx, 1);
  saveWishlist();
  renderProducts();
}

function resetForm() {
  productForm.reset();
  editingId = null;
  formTitle.textContent = 'Add a New Product';
}

function renderProducts() {
  if (!products.length) {
    productGrid.innerHTML = '<div class="empty-state">No products yet. Add your first one above.</div>';
    return;
  }
  // apply search, filter and sort controls if present
  const filterEl = document.getElementById('filterCategory');
  const sortEl = document.getElementById('sortBy');
  const searchEl = document.getElementById('searchInput');
  let list = [...products];
  if (searchEl && searchEl.value.trim()) {
    const q = searchEl.value.trim().toLowerCase();
    list = list.filter(p => (p.name + ' ' + (p.description||'') + ' ' + p.category).toLowerCase().includes(q));
  }
  if (filterEl && filterEl.value && filterEl.value !== 'all') {
    list = list.filter(p => p.category === filterEl.value);
  }
  if (sortEl && sortEl.value) {
    if (sortEl.value === 'price-asc') list.sort((a,b)=>a.price-b.price);
    else if (sortEl.value === 'price-desc') list.sort((a,b)=>b.price-a.price);
    else if (sortEl.value === 'name-asc') list.sort((a,b)=>a.name.localeCompare(b.name));
    else if (sortEl.value === 'rating-desc') list.sort((a,b)=> (b.rating||0) - (a.rating||0));
    else if (sortEl.value === 'newest') list.sort((a,b)=> (b.createdAt||0) - (a.createdAt||0));
    else if (sortEl.value === 'popularity-desc') list.sort((a,b)=> (b.popularity||0) - (a.popularity||0));
  }

  productGrid.innerHTML = list
    .map(
      (product) => {
        const displayName = displayProductName(product.name);
        return `
        <article class="product-card">
          <div class="product-content">
            <div class="price-row">
              <span class="category">${product.category}</span>
              <span class="price">₹${product.price}</span>
            </div>
            <h4><a class="prod-link" href="product.html?id=${product.id}">${displayName}</a></h4>
            <p>${product.description}</p>
            <div class="card-actions">
              <button class="wish-btn" type="button" data-wish="${product.id}">${wishlist.includes(product.id) ? '♥ Wishlist' : '♡ Wishlist'}</button>
              <button class="buy-btn" type="button" data-buy="${product.id}">Add to Cart</button>
              <button class="edit-btn" type="button" data-edit="${product.id}">Edit</button>
              <button class="delete-btn" type="button" data-delete="${product.id}">Delete</button>
            </div>
          </div>
        </article>
      `;
      }
    )
    .join('');
}

productForm.addEventListener('submit', (event) => {
  event.preventDefault();

  const payload = {
    name: document.getElementById('name').value.trim(),
    price: Number(document.getElementById('price').value),
    category: document.getElementById('category').value.trim(),
    description: document.getElementById('description').value.trim()
  };

  if (!payload.name || !payload.category || !payload.description) return;

  if (editingId) {
    products = products.map((product) => (product.id === editingId ? { ...product, ...payload } : product));
  } else {
    products.unshift({ id: crypto.randomUUID(), ...payload });
  }

  saveProducts();
  renderProducts();
  resetForm();
});

cancelEditButton.addEventListener('click', resetForm);

productGrid.addEventListener('click', (event) => {
  const target = event.target;

  if (target.matches('[data-wish]')) {
    const id = target.getAttribute('data-wish');
    toggleWishlist(id);
    return;
  }

  if (target.matches('[data-edit]')) {
    const id = target.getAttribute('data-edit');
    const product = products.find((item) => item.id === id);
    if (!product) return;

    editingId = id;
    formTitle.textContent = 'Update Product';
    document.getElementById('name').value = product.name;
    document.getElementById('price').value = product.price;
    document.getElementById('category').value = product.category;
    document.getElementById('description').value = product.description;
    document.getElementById('productForm').scrollIntoView({ behavior: 'smooth', block: 'start' });
    return;
  }

  if (target.matches('[data-delete]')) {
    const id = target.getAttribute('data-delete');
    products = products.filter((product) => product.id !== id);
    saveProducts();
    renderProducts();
    if (editingId === id) resetForm();
    return;
  }

  if (target.matches('[data-buy]')) {
    const id = target.getAttribute('data-buy');
    addToCart(id, 1);
    showToast('Product added to cart successfully.');
    openCartModal();
    // provide quick feedback
    const prev = target.textContent;
    target.textContent = 'Added ✓';
    setTimeout(() => { target.textContent = prev; }, 900);
    return;
  }
});

// populate filter categories
function populateFilters() {
  const sel = document.getElementById('filterCategory');
  if (!sel) return;
  const cats = Array.from(new Set(products.map(p => p.category)));
  sel.innerHTML = '<option value="all">All categories</option>' + cats.map(c=>`<option value="${c}">${c}</option>`).join('');
}

// listen to filter/sort and search
document.addEventListener('input', (e) => {
  if (e.target && (e.target.id === 'searchInput')) renderProducts();
});
document.addEventListener('change', (e) => {
  if (e.target && (e.target.id === 'filterCategory' || e.target.id === 'sortBy')) {
    renderProducts();
  }
});

// initialize filters on load
populateFilters();

const cartBtn = document.querySelector('.cart-btn');
const cartModalOverlay = document.getElementById('cartModalOverlay');
const cartModalClose = document.getElementById('cartModalClose');
const cartModalContinue = document.getElementById('cartModalContinue');
const cartModalList = document.getElementById('cartModalList');
const cartModalTotals = document.getElementById('cartModalTotals');
const viewCartLink = document.querySelector('.catalog-controls a[href="cart.html"]');

function closeCartModal() {
  if (!cartModalOverlay) return;
  cartModalOverlay.classList.remove('open');
  cartModalOverlay.setAttribute('aria-hidden', 'true');
}

function openCartModal() {
  if (!cartModalOverlay) return;
  renderCartModal();
  cartModalOverlay.classList.add('open');
  cartModalOverlay.setAttribute('aria-hidden', 'false');
}

function renderCartModal() {
  if (!cartModalList || !cartModalTotals) return;
  if (!cartItems.length) {
    cartModalList.innerHTML = '<div class="empty-state">Your cart is empty.</div>';
    cartModalTotals.innerHTML = '';
    return;
  }
  cartModalList.innerHTML = cartItems.map(ci => {
    const product = products.find(p => p.id === ci.id) || { name: 'Unknown', price: 0, category: 'Unknown' };
    const displayName = displayProductName(product.name);
    const itemTotal = (product.price || 0) * (ci.qty || 1);
    return `
      <div class="cart-item">
        <div class="item-image">${displayName.split(' ').slice(0, 2).map(word => word[0] || '').join('').toUpperCase()}</div>
        <div class="item-details">
          <strong>${displayName}</strong>
          <div class="item-meta"><span>${product.category}</span><span>₹${product.price}</span></div>
          <div class="item-total">Item total: ₹${itemTotal}</div>
        </div>
        <div>
          <div class="item-qty">
            <button data-decrease="${ci.id}" class="qty-btn">−</button>
            <span>${ci.qty}</span>
            <button data-increase="${ci.id}" class="qty-btn">+</button>
          </div>
          <button data-remove="${ci.id}" class="btn secondary remove-btn">Remove</button>
        </div>
      </div>
    `;
  }).join('');
  const totals = calcTotals();
  cartModalTotals.innerHTML = `
    <div class="cart-summary">
      <div><span>Subtotal</span><span>₹${totals.subtotal}</span></div>
      <div><span>Tax</span><span>₹${totals.tax}</span></div>
      <div><span>Delivery</span><span>₹${totals.delivery}</span></div>
      <div class="grand-total"><span>Grand Total</span><span>₹${totals.total}</span></div>
    </div>
  `;
}

if (cartBtn) {
  cartBtn.addEventListener('click', () => {
    openCartModal();
  });
}
if (viewCartLink) {
  viewCartLink.addEventListener('click', (event) => {
    event.preventDefault();
    openCartModal();
  });
}
if (cartModalClose) {
  cartModalClose.addEventListener('click', closeCartModal);
}
if (cartModalContinue) {
  cartModalContinue.addEventListener('click', closeCartModal);
}
if (cartModalOverlay) {
  cartModalOverlay.addEventListener('click', (event) => {
    if (event.target === cartModalOverlay) closeCartModal();
  });
}

if (cartModalList) {
  cartModalList.addEventListener('click', (event) => {
    const target = event.target;
    const id = target.getAttribute('data-remove') || target.getAttribute('data-increase') || target.getAttribute('data-decrease');
    if (!id) return;
    const item = cartItems.find(c => c.id === id);
    if (!item) return;

    if (target.matches('[data-remove]')) {
      cartItems = cartItems.filter(c => c.id !== id);
      updateCartStorage();
      renderCartModal();
      renderProducts();
      return;
    }
    if (target.matches('[data-increase]')) {
      item.qty = (item.qty || 1) + 1;
      updateCartStorage();
      renderCartModal();
      renderProducts();
      return;
    }
    if (target.matches('[data-decrease]')) {
      item.qty = Math.max(1, (item.qty || 1) - 1);
      updateCartStorage();
      renderCartModal();
      renderProducts();
      return;
    }
  });
}

updateCartCount();
renderProducts();

// respond to storage changes from other pages/tabs
window.addEventListener('storage', (e) => {
  if (e.key === CART_ITEMS_KEY) {
    cartItems = JSON.parse(localStorage.getItem(CART_ITEMS_KEY)) || [];
    updateCartCount();
    // if on catalog, re-render to update counts if needed
    renderProducts();
  }
  if (e.key === WISHLIST_KEY) {
    wishlist = JSON.parse(localStorage.getItem(WISHLIST_KEY)) || [];
    renderProducts();
  }
  if (e.key === STORAGE_KEY) {
    products = JSON.parse(localStorage.getItem(STORAGE_KEY)) || products;
    populateFilters();
    renderProducts();
  }
});
