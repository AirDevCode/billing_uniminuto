const state = {
  token: localStorage.getItem('token') || '',
  client: JSON.parse(localStorage.getItem('client') || 'null'),
  products: [],
  cart: []
};

const loginPanel = document.getElementById('login-panel');
const dashboard = document.getElementById('dashboard');
const loginForm = document.getElementById('login-form');
const saleForm = document.getElementById('sale-form');
const productSelect = document.getElementById('product-select');
const productsContainer = document.getElementById('products');
const cartContainer = document.getElementById('cart');
const salesContainer = document.getElementById('sales');
const welcome = document.getElementById('welcome');
const toast = document.getElementById('toast');

function showToast(message, isError) {
  toast.textContent = message;
  toast.style.background = isError ? '#9b2c2c' : '#18232f';
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2500);
}

async function api(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(state.token ? { Authorization: `Bearer ${state.token}` } : {}),
      ...(options.headers || {})
    }
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || data.message || 'Error en la solicitud.');
  }

  return data;
}

function renderProducts() {
  productsContainer.innerHTML = state.products
    .map(
      (product) => `
        <div class="product-item">
          <div class="product-title">
            <span>${product.name}</span>
            <span>$${Number(product.price).toFixed(2)}</span>
          </div>
          <div class="product-meta">
            Codigo: ${product.product_code} | Stock: ${product.stock}
          </div>
        </div>
      `
    )
    .join('');

  productSelect.innerHTML = state.products
    .map(
      (product) =>
        `<option value="${product.id}">${product.name} - $${Number(product.price).toFixed(2)}</option>`
    )
    .join('');
}

function renderCart() {
  if (!state.cart.length) {
    cartContainer.innerHTML = '<p class="hint">No hay items agregados.</p>';
    return;
  }

  const total = state.cart.reduce((sum, item) => sum + item.subtotal, 0);

  cartContainer.innerHTML =
    state.cart
      .map(
        (item, index) => `
          <div class="cart-item">
            <div class="cart-title">
              <span>${item.name} x ${item.quantity}</span>
              <span>$${item.subtotal.toFixed(2)}</span>
            </div>
            <button type="button" class="secondary" onclick="removeItem(${index})">Quitar</button>
          </div>
        `
      )
      .join('') +
    `<p><strong>Total:</strong> $${total.toFixed(2)}</p>`;
}

function renderSales(sales) {
  if (!sales.length) {
    salesContainer.innerHTML = '<p class="hint">Aun no hay facturas registradas.</p>';
    return;
  }

  salesContainer.innerHTML = sales
    .map(
      (sale) => `
        <div class="sale-item">
          <div class="sale-title">
            <span>Factura #${sale.id}</span>
            <span>$${Number(sale.total).toFixed(2)}</span>
          </div>
          <div class="sale-meta">
            Fecha: ${sale.date} | Productos: ${sale.total_products}
          </div>
        </div>
      `
    )
    .join('');
}

function updateSessionUI() {
  const loggedIn = Boolean(state.token && state.client);
  loginPanel.classList.toggle('hidden', loggedIn);
  dashboard.classList.toggle('hidden', !loggedIn);

  if (loggedIn) {
    welcome.textContent = `Bienvenida, ${state.client.name} ${state.client.lastName}.`;
  }
}

async function loadDashboard() {
  const [products, sales] = await Promise.all([api('/api/products'), api('/api/sales')]);
  state.products = products;
  renderProducts();
  renderCart();
  renderSales(sales);
}

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  try {
    const payload = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: document.getElementById('email').value,
        password: document.getElementById('password').value
      })
    });

    state.token = payload.token;
    state.client = payload.client;
    localStorage.setItem('token', state.token);
    localStorage.setItem('client', JSON.stringify(state.client));

    updateSessionUI();
    await loadDashboard();
    showToast('Sesion iniciada correctamente.');
  } catch (error) {
    showToast(error.message, true);
  }
});

document.getElementById('add-item').addEventListener('click', () => {
  const productId = Number(productSelect.value);
  const quantity = Number(document.getElementById('quantity').value);
  const product = state.products.find((item) => item.id === productId);

  if (!product || quantity <= 0) {
    showToast('Selecciona un producto y una cantidad valida.', true);
    return;
  }

  state.cart.push({
    productId: product.id,
    name: product.name,
    quantity,
    subtotal: Number(product.price) * quantity
  });

  renderCart();
  showToast('Item agregado a la factura.');
});

saleForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  if (!state.cart.length) {
    showToast('Agrega al menos un item antes de guardar.', true);
    return;
  }

  try {
    await api('/api/sales', {
      method: 'POST',
      body: JSON.stringify({
        items: state.cart.map((item) => ({
          productId: item.productId,
          quantity: item.quantity
        }))
      })
    });

    state.cart = [];
    renderCart();
    await loadDashboard();
    showToast('Factura creada correctamente.');
  } catch (error) {
    showToast(error.message, true);
  }
});

document.getElementById('logout').addEventListener('click', () => {
  state.token = '';
  state.client = null;
  state.products = [];
  state.cart = [];
  localStorage.removeItem('token');
  localStorage.removeItem('client');
  updateSessionUI();
  renderCart();
  productsContainer.innerHTML = '';
  salesContainer.innerHTML = '';
  showToast('Sesion cerrada.');
});

function removeItem(index) {
  state.cart.splice(index, 1);
  renderCart();
}

window.removeItem = removeItem;

updateSessionUI();

if (state.token && state.client) {
  loadDashboard().catch((error) => {
    showToast(error.message, true);
  });
}
