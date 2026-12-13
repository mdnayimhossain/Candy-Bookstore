const FALLBACK_COVER = "https://placehold.co/300x400?text=Book";

const state = {
    token: localStorage.getItem("bookstore_token") || null,
    user: null,
    books: [],
    allCategories: [],
    page: 1,
    pages: 1,
    totalBooks: 0,
    cart: { items: [], totalItems: 0, subtotal: 0 },
    currentView: "store"
};

const $ = (id) => document.getElementById(id);

const escapeHTML = (value) =>
    String(value ?? "").replace(/[&<>"']/g, (ch) =>
        ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]
    );

function showToast(message, isError = false) {
    const toast = $("toast");
    toast.textContent = message;
    toast.classList.toggle("error", isError);
    toast.classList.remove("hidden");
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => toast.classList.add("hidden"), 3200);
}

async function api(path, options = {}) {
    const headers = { ...(options.headers || {}) };
    if (state.token) {
        headers.Authorization = `Bearer ${state.token}`;
    }
    if (options.body !== undefined) {
        headers["Content-Type"] = "application/json";
    }

    const res = await fetch(path, {
        ...options,
        headers,
        body: options.body !== undefined ? JSON.stringify(options.body) : undefined
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
        throw new Error(data.message || `Request failed (${res.status})`);
    }
    return data;
}

function setToken(token) {
    state.token = token;
    if (token) {
        localStorage.setItem("bookstore_token", token);
    } else {
        localStorage.removeItem("bookstore_token");
    }
}

function updateAuthUI() {
    const loggedIn = Boolean(state.user);
    const isAdmin = state.user?.role === "admin";

    $("guestActions").classList.toggle("hidden", loggedIn);
    $("userActions").classList.toggle("hidden", !loggedIn);
    $("navOrdersBtn").classList.toggle("hidden", !loggedIn);
    $("navAdminBtn").classList.toggle("hidden", !isAdmin);

    if (loggedIn) {
        $("navUserName").textContent = `${state.user.name} (${state.user.role})`;
    }
}

function switchView(view) {
    state.currentView = view;
    $("storeView").classList.toggle("hidden", view !== "store");
    $("ordersView").classList.toggle("hidden", view !== "orders");
    $("adminView").classList.toggle("hidden", view !== "admin");

    document.querySelectorAll(".nav-btn").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.view === view);
    });

    window.scrollTo({ top: 0, behavior: "instant" });

    if (view === "orders" && state.user) {
        loadMyOrders();
    } else if (view === "admin" && state.user?.role === "admin") {
        loadAdminBooks();
        loadAdminOrders();
        loadAdminUsers();
    }
}

async function restoreSession() {
    if (!state.token) {
        updateAuthUI();
        return;
    }
    try {
        const res = await api("/api/auth/me");
        state.user = res.data;
        updateAuthUI();
        await loadCart();
    } catch {
        setToken(null);
        state.user = null;
        updateAuthUI();
    }
}

async function loadBooks(resetPage = false) {
    if (resetPage) state.page = 1;
    const params = new URLSearchParams();
    const search = $("searchInput").value.trim();
    const category = $("categoryFilter").value;
    const sort = $("sortFilter").value;
    const inStock = $("inStockFilter").checked;

    params.set("limit", "24");
    params.set("page", String(state.page));
    if (search) params.set("search", search);
    if (category) params.set("category", category);
    if (sort) params.set("sort", sort);
    if (inStock) params.set("inStock", "true");

    try {
        const res = await api(`/api/books?${params.toString()}`);
        state.books = res.data || [];
        state.page = res.page || 1;
        state.pages = res.pages || 1;
        state.totalBooks = res.total ?? state.books.length;
        if (Array.isArray(res.categories) && res.categories.length > 0) {
            state.allCategories = res.categories;
        }
        populateCategoryDropdown(state.books, category);
        renderBooks(state.books);
        renderPagination();
    } catch (err) {
        showToast(err.message, true);
    }
}

function renderPagination() {
    const bar = $("paginationBar");
    if (state.pages <= 1) {
        bar.classList.add("hidden");
        return;
    }
    bar.classList.remove("hidden");
    $("pageInfo").textContent = `Page ${state.page} of ${state.pages} (${state.totalBooks.toLocaleString()} books)`;
    $("prevPageBtn").disabled = state.page <= 1;
    $("nextPageBtn").disabled = state.page >= state.pages;
}

function populateCategoryDropdown(books, currentSelection) {
    const select = $("categoryFilter");
    const discovered = books.map((b) => b.category).filter(Boolean);
    state.allCategories = [...new Set([...state.allCategories, ...discovered])].sort();

    const existing = new Set([...select.options].map((o) => o.value));
    for (const cat of state.allCategories) {
        if (!existing.has(cat)) {
            const opt = document.createElement("option");
            opt.value = cat;
            opt.textContent = cat;
            select.appendChild(opt);
        }
    }

    const chipsEl = $("categoryChips");
    if (chipsEl) {
        const chips = ["", ...state.allCategories];
        chipsEl.innerHTML = chips
            .map((cat) => {
                const active = cat === (currentSelection || "");
                return `<button type="button" class="chip-btn ${active ? "active" : ""}" data-chip-cat="${escapeHTML(cat)}">${escapeHTML(cat || "All Books")}</button>`;
            })
            .join("");
    }
}

function renderBooks(books) {
    const grid = $("bookGrid");
    const empty = $("emptyBooks");
    const total = state.totalBooks ?? books.length;
    $("bookCount").textContent = `${total.toLocaleString()} ${total === 1 ? "Book" : "Books"} Available`;

    if (books.length === 0) {
        grid.innerHTML = "";
        empty.classList.remove("hidden");
        return;
    }

    empty.classList.add("hidden");
    grid.innerHTML = books
        .map((book, idx) => {
            const cover = book.cover || FALLBACK_COVER;
            const outOfStock = book.stock <= 0;
            const stagger = Math.min(idx, 16);
            return `
                <article class="book-card" style="--i: ${stagger}">
                    <div class="image-box" data-book-detail="${book._id}">
                        <span class="cat-pill">${escapeHTML(book.category || "General")}</span>
                        <img
                            src="${escapeHTML(cover)}"
                            alt="${escapeHTML(book.title)}"
                            loading="lazy"
                            onerror="this.onerror=null;this.src='${FALLBACK_COVER}';"
                        >
                    </div>
                    <div class="book-info">
                        <h3 data-book-detail="${book._id}">${escapeHTML(book.title)}</h3>
                        <p class="author">By ${escapeHTML(book.author)}</p>
                        <p class="description">${escapeHTML(book.description || "No description available.")}</p>
                        <div class="book-bottom">
                            <span class="price">$${Number(book.price || 0).toFixed(2)}</span>
                            <span class="stock ${outOfStock ? "out" : ""}">
                                ${outOfStock ? "Out of Stock" : `Stock: ${book.stock}`}
                            </span>
                        </div>
                        <div class="card-actions">
                            <button class="btn btn-secondary btn-sm" type="button" data-book-detail="${book._id}">
                                Details
                            </button>
                            <button
                                class="btn btn-primary btn-sm"
                                type="button"
                                data-add-cart="${book._id}"
                                ${outOfStock ? "disabled" : ""}
                            >
                                ${outOfStock ? "Sold Out" : "Add to Cart"}
                            </button>
                        </div>
                    </div>
                </article>
            `;
        })
        .join("");
}

function openBookDetail(bookId) {
    const book = state.books.find((b) => b._id === bookId);
    if (!book) return;

    $("detailTitle").textContent = book.title;
    $("bookDetailBody").innerHTML = `
        <img
            src="${escapeHTML(book.cover || FALLBACK_COVER)}"
            alt="${escapeHTML(book.title)}"
            onerror="this.onerror=null;this.src='${FALLBACK_COVER}';"
        >
        <div>
            <p class="author" style="margin-bottom:6px;">By ${escapeHTML(book.author)}</p>
            <p style="font-size:14px;color:#666;margin-bottom:12px;">
                Category: <strong>${escapeHTML(book.category || "General")}</strong>
                ${book.isbn ? ` &bull; ISBN: <strong>${escapeHTML(book.isbn)}</strong>` : ""}
            </p>
            <p style="line-height:1.65;margin-bottom:16px;">${escapeHTML(book.description || "No description provided.")}</p>
            <div style="display:flex;align-items:center;gap:16px;margin-bottom:18px;">
                <span class="price">$${Number(book.price || 0).toFixed(2)}</span>
                <span class="stock ${book.stock <= 0 ? "out" : ""}">
                    ${book.stock <= 0 ? "Out of Stock" : `In Stock: ${book.stock}`}
                </span>
            </div>
            <button
                class="btn btn-primary"
                type="button"
                id="detailAddCartBtn"
                ${book.stock <= 0 ? "disabled" : ""}
            >
                ${book.stock <= 0 ? "Out of Stock" : "Add to Cart"}
            </button>
        </div>
    `;

    $("detailAddCartBtn").onclick = async () => {
        await addToCart(book._id);
        $("bookModal").classList.add("hidden");
    };

    $("bookModal").classList.remove("hidden");
}

async function loadCart() {
    if (!state.token) {
        state.cart = { items: [], totalItems: 0, subtotal: 0 };
        renderCart();
        return;
    }
    try {
        const res = await api("/api/cart");
        state.cart = res.data;
        renderCart();
    } catch (err) {
        showToast(err.message, true);
    }
}

function renderCart() {
    $("cartBadge").textContent = state.cart.totalItems || 0;
    $("cartSubtotal").textContent = `$${Number(state.cart.subtotal || 0).toFixed(2)}`;
    $("checkoutTotal").textContent = `$${Number(state.cart.subtotal || 0).toFixed(2)}`;

    const container = $("cartItemsContainer");
    const emptyMsg = $("cartEmptyMsg");
    const footer = $("cartFooter");

    if (!state.cart.items || state.cart.items.length === 0) {
        container.innerHTML = "";
        emptyMsg.classList.remove("hidden");
        footer.classList.add("hidden");
        return;
    }

    emptyMsg.classList.add("hidden");
    footer.classList.remove("hidden");

    container.innerHTML = state.cart.items
        .map((item) => {
            const b = item.book;
            return `
                <div class="cart-item">
                    <img
                        src="${escapeHTML(b.cover || FALLBACK_COVER)}"
                        alt="${escapeHTML(b.title)}"
                        onerror="this.onerror=null;this.src='${FALLBACK_COVER}';"
                    >
                    <div class="cart-item-info">
                        <h4>${escapeHTML(b.title)}</h4>
                        <div style="font-size:14px;color:#666;">
                            $${Number(b.price).toFixed(2)} &times; ${item.quantity} = <strong>$${Number(item.lineTotal).toFixed(2)}</strong>
                        </div>
                        <div class="qty-controls">
                            <button class="qty-btn" type="button" data-cart-qty="${b._id}" data-next="${item.quantity - 1}">-</button>
                            <span>${item.quantity}</span>
                            <button class="qty-btn" type="button" data-cart-qty="${b._id}" data-next="${item.quantity + 1}">+</button>
                            <button class="link-btn" type="button" data-cart-remove="${b._id}" style="margin-left:auto;color:#c0392b;">Remove</button>
                        </div>
                    </div>
                </div>
            `;
        })
        .join("");
}

async function addToCart(bookId) {
    if (!state.user) {
        openAuthModal("login");
        showToast("Please login to add books to your cart");
        return;
    }
    try {
        const res = await api("/api/cart", {
            method: "POST",
            body: { bookId, quantity: 1 }
        });
        state.cart = res.data;
        renderCart();
        const badge = $("cartBadge");
        badge.classList.remove("bump");
        void badge.offsetWidth;
        badge.classList.add("bump");
        showToast("Added to cart");
    } catch (err) {
        showToast(err.message, true);
    }
}

async function updateCartQty(bookId, quantity) {
    try {
        const res = await api(`/api/cart/${bookId}`, {
            method: "PUT",
            body: { quantity }
        });
        state.cart = res.data;
        renderCart();
    } catch (err) {
        showToast(err.message, true);
    }
}

async function removeCartItem(bookId) {
    try {
        const res = await api(`/api/cart/${bookId}`, { method: "DELETE" });
        state.cart = res.data;
        renderCart();
    } catch (err) {
        showToast(err.message, true);
    }
}

async function clearCart() {
    try {
        const res = await api("/api/cart", { method: "DELETE" });
        state.cart = res.data;
        renderCart();
        showToast("Cart cleared");
    } catch (err) {
        showToast(err.message, true);
    }
}

function toggleCartDrawer(open) {
    $("cartOverlay").classList.toggle("hidden", !open);
    $("cartDrawer").classList.toggle("hidden", !open);
}

function openAuthModal(tab = "login") {
    const isLogin = tab === "login";
    $("authModalTitle").textContent = isLogin ? "Login" : "Create Account";
    $("loginTabBtn").classList.toggle("active", isLogin);
    $("registerTabBtn").classList.toggle("active", !isLogin);
    $("loginForm").classList.toggle("hidden", !isLogin);
    $("registerForm").classList.toggle("hidden", isLogin);
    $("authModal").classList.remove("hidden");
}

async function loadMyOrders() {
    try {
        const res = await api("/api/orders/my-orders");
        const orders = res.orders || [];
        const container = $("myOrdersList");
        const empty = $("emptyOrders");

        if (orders.length === 0) {
            container.innerHTML = "";
            empty.classList.remove("hidden");
            return;
        }

        empty.classList.add("hidden");
        container.innerHTML = orders
            .map((order) => {
                const canCancel = ["PENDING", "CONFIRMED"].includes(order.orderStatus);
                return `
                    <div class="order-card">
                        <div class="order-header">
                            <div>
                                <strong>Order #${escapeHTML(order._id.slice(-6).toUpperCase())}</strong>
                                <span style="font-size:13px;color:#666;margin-left:8px;">
                                    ${new Date(order.createdAt).toLocaleString()}
                                </span>
                            </div>
                            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                                <span class="status-pill status-${order.paymentStatus}">${escapeHTML(order.paymentMethod)} (${escapeHTML(order.paymentStatus)})${order.paymentDetails?.transactionId ? ` &bull; ${escapeHTML(order.paymentDetails.transactionId)}` : ""}</span>
                                <span class="status-pill status-${order.orderStatus}">${order.orderStatus}</span>
                            </div>
                        </div>
                        <div class="order-items">
                            ${order.items
                                .map(
                                    (item) => `
                                <div class="order-item-row">
                                    <span>${escapeHTML(item.title || item.book?.title || "Book")} &times; ${item.quantity}</span>
                                    <span>$${Number(item.price * item.quantity).toFixed(2)}</span>
                                </div>
                            `
                                )
                                .join("")}
                        </div>
                        <div class="order-footer">
                            <span style="font-size:14px;color:#666;">
                                Ship to: ${escapeHTML(order.shippingAddress.fullName)}, ${escapeHTML(order.shippingAddress.address)}, ${escapeHTML(order.shippingAddress.city)}
                            </span>
                            <div style="display:flex;align-items:center;gap:12px;">
                                <strong class="price" style="font-size:19px;">$${Number(order.totalPrice).toFixed(2)}</strong>
                                ${
                                    canCancel
                                        ? `<button class="btn btn-danger btn-sm" type="button" data-cancel-order="${order._id}">Cancel Order</button>`
                                        : ""
                                }
                            </div>
                        </div>
                    </div>
                `;
            })
            .join("");
    } catch (err) {
        showToast(err.message, true);
    }
}

async function cancelOrder(orderId) {
    try {
        await api(`/api/orders/${orderId}/cancel`, { method: "PATCH" });
        showToast("Order cancelled and stock restored");
        await Promise.all([loadMyOrders(), loadBooks()]);
    } catch (err) {
        showToast(err.message, true);
    }
}

// ADMIN FUNCTIONS
async function loadAdminBooks() {
    try {
        const res = await api("/api/books?limit=100");
        const books = res.data || [];
        $("adminBooksTable").innerHTML = books
            .map(
                (b) => `
            <div class="admin-row">
                <div>
                    <strong>${escapeHTML(b.title)}</strong>
                    <span style="color:#666;font-size:14px;"> by ${escapeHTML(b.author)} &bull; $${Number(b.price).toFixed(2)} &bull; Stock: ${b.stock}</span>
                </div>
                <div style="display:flex;gap:8px;">
                    <button class="btn btn-secondary btn-sm" type="button" data-admin-edit="${b._id}">Edit</button>
                    <button class="btn btn-danger btn-sm" type="button" data-admin-delete="${b._id}">Delete</button>
                </div>
            </div>
        `
            )
            .join("");
    } catch (err) {
        showToast(err.message, true);
    }
}

async function loadAdminOrders() {
    try {
        const res = await api("/api/orders/admin/all");
        const orders = res.orders || [];
        $("adminOrderStats").innerHTML = `
            <div class="stat-card"><span>Total Orders</span><strong>${res.count}</strong></div>
            <div class="stat-card"><span>Active Revenue</span><strong>$${Number(res.totalRevenue || 0).toFixed(2)}</strong></div>
        `;

        const statuses = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"];
        const payStatuses = ["PENDING", "PAID", "FAILED"];

        $("adminOrdersList").innerHTML = orders.length
            ? orders
                  .map(
                      (o) => `
                <div class="order-card">
                    <div class="order-header">
                        <div>
                            <strong>#${escapeHTML(o._id.slice(-6).toUpperCase())}</strong>
                            <span style="font-size:14px;color:#666;margin-left:8px;">
                                ${escapeHTML(o.user?.name || "User")} (${escapeHTML(o.user?.email || "")})
                            </span>
                        </div>
                        <strong class="price">$${Number(o.totalPrice).toFixed(2)}</strong>
                    </div>
                    <div class="order-items">
                        ${o.items
                            .map((i) => `<div class="order-item-row"><span>${escapeHTML(i.title)} &times; ${i.quantity}</span><span>$${(i.price * i.quantity).toFixed(2)}</span></div>`)
                            .join("")}
                    </div>
                    <div class="order-footer">
                        <span style="font-size:13px;color:#666;">${escapeHTML(o.shippingAddress.address)}, ${escapeHTML(o.shippingAddress.city)} (${escapeHTML(o.shippingAddress.phone)})</span>
                        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
                            <select class="select-input" style="padding:6px 10px;font-size:14px;" data-admin-order-status="${o._id}">
                                ${statuses.map((s) => `<option value="${s}" ${o.orderStatus === s ? "selected" : ""}>${s}</option>`).join("")}
                            </select>
                            <select class="select-input" style="padding:6px 10px;font-size:14px;" data-admin-pay-status="${o._id}">
                                ${payStatuses.map((p) => `<option value="${p}" ${o.paymentStatus === p ? "selected" : ""}>Pay: ${p}</option>`).join("")}
                            </select>
                            <button class="btn btn-primary btn-sm" type="button" data-save-order-status="${o._id}">Update</button>
                        </div>
                    </div>
                </div>
            `
                  )
                  .join("")
            : `<div class="empty-state">No orders yet.</div>`;
    } catch (err) {
        showToast(err.message, true);
    }
}

async function borrowBook(bookId) {
    if (!state.user) {
        openAuthModal("login");
        showToast("Please login to borrow books");
        return;
    }
    try {
        const res = await api("/api/borrows", {
            method: "POST",
            body: { bookId, quantity: 1 }
        });
        showToast(res.message || "Book borrowed for 15 days!");
        await loadBooks();
    } catch (err) {
        showToast(err.message, true);
    }
}

async function loadMyBorrows() {
    try {
        const res = await api("/api/borrows/my-borrows");
        const borrows = res.data || [];
        $("myBorrowStats").innerHTML = `
            <div class="stat-card"><span>Active Borrows</span><strong>${res.activeCount} / ${res.maxAllowed}</strong></div>
            <div class="stat-card"><span>Total Records</span><strong>${res.count}</strong></div>
            <div class="stat-card"><span>Total Fine</span><strong>&#2547;${res.totalFine || 0}</strong></div>
        `;

        const container = $("myBorrowsList");
        const empty = $("emptyBorrows");
        if (borrows.length === 0) {
            container.innerHTML = "";
            empty.classList.remove("hidden");
            return;
        }
        empty.classList.add("hidden");
        container.innerHTML = borrows
            .map((b) => {
                const isReturned = b.status === "RETURNED";
                const isOverdue = b.displayStatus === "OVERDUE";
                const canRenew = !isReturned && !isOverdue;
                return `
                    <div class="order-card">
                        <div class="order-header">
                            <div>
                                <strong>${escapeHTML(b.bookTitle || b.book?.title || "Book")}</strong>
                                <span style="font-size:13px;color:#666;margin-left:8px;">
                                    Qty: ${b.quantity} &bull; Renewed: ${b.renewCount || 0}x
                                </span>
                            </div>
                            <span class="status-pill status-${b.displayStatus}">${b.displayStatus}</span>
                        </div>
                        <div class="order-items">
                            <div class="order-item-row">
                                <span>Borrowed: ${new Date(b.borrowedAt).toLocaleDateString()}</span>
                                <span>Due Date: <strong>${new Date(b.dueDate).toLocaleDateString()}</strong></span>
                            </div>
                            <div class="order-item-row">
                                <span>
                                    ${
                                        isReturned
                                            ? `Returned: ${new Date(b.returnedAt).toLocaleDateString()}`
                                            : isOverdue
                                              ? `Overdue by ${b.overdueDays} day(s)`
                                              : `${b.daysRemaining} day(s) remaining`
                                    }
                                </span>
                                <span style="font-weight:700;color:${b.liveFine > 0 ? "var(--red)" : "var(--green)"};">
                                    Fine: &#2547;${b.liveFine || 0}
                                </span>
                            </div>
                        </div>
                        ${
                            !isReturned
                                ? `<div class="order-footer">
                                    <span style="font-size:13px;color:#666;">Renew within 15 days to avoid &#2547;5/day fine</span>
                                    <div style="display:flex;gap:8px;">
                                        <button class="btn btn-secondary btn-sm" type="button" data-renew-borrow="${b._id}" ${canRenew ? "" : "disabled"}>Renew (+15d)</button>
                                        <button class="btn btn-primary btn-sm" type="button" data-return-borrow="${b._id}">Return Book</button>
                                    </div>
                                </div>`
                                : ""
                        }
                    </div>
                `;
            })
            .join("");
    } catch (err) {
        showToast(err.message, true);
    }
}

async function loadAdminBorrows() {
    try {
        const status = $("adminBorrowFilter")?.value || "";
        const qs = status ? `?status=${encodeURIComponent(status)}` : "";
        const res = await api(`/api/borrows/admin/all${qs}`);
        const borrows = res.data || [];

        $("adminBorrowStats").innerHTML = `
            <div class="stat-card"><span>Total Borrows</span><strong>${res.count}</strong></div>
            <div class="stat-card"><span>Active Books Out</span><strong>${res.activeCount}</strong></div>
            <div class="stat-card"><span>Overdue</span><strong>${res.overdueCount}</strong></div>
            <div class="stat-card"><span>Total Fines</span><strong>&#2547;${res.totalFines || 0}</strong></div>
        `;

        $("adminBorrowsList").innerHTML = borrows.length
            ? borrows
                  .map(
                      (b) => `
                <div class="order-card">
                    <div class="order-header">
                        <div>
                            <strong>${escapeHTML(b.user?.name || "Unknown User")}</strong>
                            <span style="font-size:13px;color:#666;margin-left:6px;">(${escapeHTML(b.user?.email || "")})</span>
                        </div>
                        <span class="status-pill status-${b.displayStatus}">${b.displayStatus}</span>
                    </div>
                    <div class="order-items">
                        <div class="order-item-row">
                            <span><strong>${escapeHTML(b.bookTitle || b.book?.title || "Book")}</strong> &times; ${b.quantity}</span>
                            <span style="font-weight:700;color:${b.liveFine > 0 ? "var(--red)" : "var(--green)"};">Fine: &#2547;${b.liveFine || 0}</span>
                        </div>
                        <div class="order-item-row">
                            <span>Taken: ${new Date(b.borrowedAt).toLocaleString()}</span>
                            <span>Due: ${new Date(b.dueDate).toLocaleDateString()} (Renewed ${b.renewCount || 0}x)</span>
                        </div>
                    </div>
                    ${
                        b.status !== "RETURNED"
                            ? `<div class="order-footer">
                                <span style="font-size:13px;color:#666;">
                                    ${b.overdueDays > 0 ? `Overdue by ${b.overdueDays} day(s) (&times; &#2547;5)` : `${b.daysRemaining} day(s) left`}
                                </span>
                                <button class="btn btn-primary btn-sm" type="button" data-admin-return-borrow="${b._id}">Mark Returned</button>
                            </div>`
                            : `<div class="order-footer"><span style="font-size:13px;color:#666;">Returned: ${new Date(b.returnedAt).toLocaleString()}</span></div>`
                    }
                </div>
            `
                  )
                  .join("")
            : `<div class="empty-state">No borrow records found.</div>`;
    } catch (err) {
        showToast(err.message, true);
    }
}

async function loadAdminUsers() {
    try {
        const res = await api("/api/auth/users");
        $("adminUsersList").innerHTML = (res.data || [])
            .map(
                (u) => `
            <div class="admin-row">
                <div>
                    <strong>${escapeHTML(u.name)}</strong>
                    <span style="color:#666;font-size:14px;"> (${escapeHTML(u.email)})</span>
                </div>
                <span class="status-pill">${escapeHTML(u.role.toUpperCase())}</span>
            </div>
        `
            )
            .join("");
    } catch (err) {
        showToast(err.message, true);
    }
}

function resetAdminBookForm() {
    $("adminBookForm").reset();
    $("editBookId").value = "";
    $("bookFormTitle").textContent = "Add New Book";
    $("saveBookBtn").textContent = "Add Book";
    $("cancelEditBookBtn").classList.add("hidden");
}

// EVENT LISTENERS
document.addEventListener("DOMContentLoaded", async () => {
    await restoreSession();
    await loadBooks();

    // Navigation
    $("brandBtn").onclick = () => switchView("store");
    document.querySelectorAll(".nav-btn").forEach((btn) => {
        btn.onclick = () => switchView(btn.dataset.view);
    });

    // Search & filters
    let searchTimer;
    $("searchInput").addEventListener("input", () => {
        clearTimeout(searchTimer);
        searchTimer = setTimeout(() => loadBooks(true), 250);
    });
    $("categoryFilter").addEventListener("change", () => loadBooks(true));
    $("categoryChips")?.addEventListener("click", (e) => {
        const chip = e.target.closest("[data-chip-cat]");
        if (!chip) return;
        $("categoryFilter").value = chip.dataset.chipCat;
        loadBooks(true);
    });
    $("sortFilter").addEventListener("change", () => loadBooks(true));
    $("inStockFilter").addEventListener("change", () => loadBooks(true));

    $("prevPageBtn").onclick = () => {
        if (state.page > 1) {
            state.page--;
            loadBooks();
            window.scrollTo({ top: 320, behavior: "smooth" });
        }
    };
    $("nextPageBtn").onclick = () => {
        if (state.page < state.pages) {
            state.page++;
            loadBooks();
            window.scrollTo({ top: 320, behavior: "smooth" });
        }
    };

    // Book grid clicks (delegated)
    $("bookGrid").addEventListener("click", (e) => {
        const detailTarget = e.target.closest("[data-book-detail]");
        if (detailTarget) {
            openBookDetail(detailTarget.dataset.bookDetail);
            return;
        }
        const addTarget = e.target.closest("[data-add-cart]");
        if (addTarget) {
            addToCart(addTarget.dataset.addCart);
        }
    });

    $("closeBookModalBtn").onclick = () => $("bookModal").classList.add("hidden");

    // Cart Drawer
    $("openCartBtn").onclick = () => {
        if (!state.user) {
            openAuthModal("login");
            showToast("Please login to view your cart");
            return;
        }
        toggleCartDrawer(true);
    };
    $("closeCartBtn").onclick = () => toggleCartDrawer(false);
    $("cartOverlay").onclick = () => toggleCartDrawer(false);
    $("clearCartBtn").onclick = clearCart;

    $("cartItemsContainer").addEventListener("click", (e) => {
        const qtyBtn = e.target.closest("[data-cart-qty]");
        if (qtyBtn) {
            updateCartQty(qtyBtn.dataset.cartQty, Number(qtyBtn.dataset.next));
            return;
        }
        const remBtn = e.target.closest("[data-cart-remove]");
        if (remBtn) {
            removeCartItem(remBtn.dataset.cartRemove);
        }
    });

    // Checkout
    $("openCheckoutBtn").onclick = () => {
        toggleCartDrawer(false);
        if (state.user) {
            $("shipFullName").value = state.user.name || "";
            $("shipPhone").value = state.user.phone || "";
            $("shipAddress").value = state.user.address || "";
        }
        $("checkoutModal").classList.remove("hidden");
    };
    $("closeCheckoutBtn").onclick = () => $("checkoutModal").classList.add("hidden");

    $("paymentMethod").addEventListener("change", () => {
        const isCOD = $("paymentMethod").value === "COD";
        $("paymentDetailsFields").classList.toggle("hidden", isCOD);
    });

    $("checkoutForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        try {
            const paymentMethod = $("paymentMethod").value;
            await api("/api/orders", {
                method: "POST",
                body: {
                    fromCart: true,
                    shippingAddress: {
                        fullName: $("shipFullName").value.trim(),
                        phone: $("shipPhone").value.trim(),
                        address: $("shipAddress").value.trim(),
                        city: $("shipCity").value.trim(),
                        postalCode: $("shipPostal").value.trim()
                    },
                    paymentMethod,
                    paymentDetails:
                        paymentMethod !== "COD"
                            ? {
                                  accountNumber: $("payAccountNumber").value.trim(),
                                  transactionId: $("payTransactionId").value.trim()
                              }
                            : undefined
                }
            });
            $("checkoutModal").classList.add("hidden");
            $("checkoutForm").reset();
            $("paymentDetailsFields").classList.add("hidden");
            showToast("Order placed successfully!");
            await Promise.all([loadCart(), loadBooks()]);
            switchView("orders");
        } catch (err) {
            showToast(err.message, true);
        }
    });

    // Auth modal
    $("openLoginBtn").onclick = () => openAuthModal("login");
    $("openRegisterBtn").onclick = () => openAuthModal("register");
    $("closeAuthModalBtn").onclick = () => $("authModal").classList.add("hidden");
    $("loginTabBtn").onclick = () => openAuthModal("login");
    $("registerTabBtn").onclick = () => openAuthModal("register");

    $("fillUserDemoBtn").onclick = () => {
        $("loginEmail").value = "user@bookstore.com";
        $("loginPassword").value = "user123";
    };
    $("fillAdminDemoBtn").onclick = () => {
        $("loginEmail").value = "admin@bookstore.com";
        $("loginPassword").value = "admin123";
    };

    $("loginForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        try {
            const res = await api("/api/auth/login", {
                method: "POST",
                body: {
                    email: $("loginEmail").value.trim(),
                    password: $("loginPassword").value
                }
            });
            setToken(res.data.token);
            state.user = res.data;
            $("authModal").classList.add("hidden");
            $("loginForm").reset();
            updateAuthUI();
            await loadCart();
            showToast(`Welcome back, ${state.user.name}!`);
        } catch (err) {
            showToast(err.message, true);
        }
    });

    $("registerForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        try {
            const res = await api("/api/auth/register", {
                method: "POST",
                body: {
                    name: $("regName").value.trim(),
                    email: $("regEmail").value.trim(),
                    password: $("regPassword").value,
                    phone: $("regPhone").value.trim()
                }
            });
            setToken(res.data.token);
            state.user = res.data;
            $("authModal").classList.add("hidden");
            $("registerForm").reset();
            updateAuthUI();
            await loadCart();
            showToast("Account created successfully!");
        } catch (err) {
            showToast(err.message, true);
        }
    });

    $("logoutBtn").onclick = () => {
        setToken(null);
        state.user = null;
        state.cart = { items: [], totalItems: 0, subtotal: 0 };
        updateAuthUI();
        renderCart();
        switchView("store");
        showToast("Logged out");
    };

    // Profile modal
    $("openProfileBtn").onclick = () => {
        if (!state.user) return;
        $("profName").value = state.user.name || "";
        $("profEmail").value = state.user.email || "";
        $("profPhone").value = state.user.phone || "";
        $("profAddress").value = state.user.address || "";
        $("profileModal").classList.remove("hidden");
    };
    $("closeProfileBtn").onclick = () => $("profileModal").classList.add("hidden");

    $("profileForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        try {
            const res = await api("/api/auth/profile", {
                method: "PUT",
                body: {
                    name: $("profName").value.trim(),
                    phone: $("profPhone").value.trim(),
                    address: $("profAddress").value.trim()
                }
            });
            state.user = res.data;
            updateAuthUI();
            showToast("Profile updated");
        } catch (err) {
            showToast(err.message, true);
        }
    });

    $("passwordForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        try {
            await api("/api/auth/change-password", {
                method: "PUT",
                body: {
                    currentPassword: $("currPassword").value,
                    newPassword: $("newPassword").value
                }
            });
            $("passwordForm").reset();
            showToast("Password changed successfully");
        } catch (err) {
            showToast(err.message, true);
        }
    });

    // My Orders
    $("refreshOrdersBtn").onclick = loadMyOrders;
    $("myOrdersList").addEventListener("click", (e) => {
        const cancelBtn = e.target.closest("[data-cancel-order]");
        if (cancelBtn) {
            cancelOrder(cancelBtn.dataset.cancelOrder);
        }
    });

    // Admin Tabs
    document.querySelectorAll("[data-admin-tab]").forEach((btn) => {
        btn.onclick = () => {
            const tab = btn.dataset.adminTab;
            document.querySelectorAll("[data-admin-tab]").forEach((b) => b.classList.toggle("active", b === btn));
            $("adminBooksTab").classList.toggle("hidden", tab !== "books");
            $("adminOrdersTab").classList.toggle("hidden", tab !== "orders");
            $("adminUsersTab").classList.toggle("hidden", tab !== "users");
        };
    });

    $("cancelEditBookBtn").onclick = resetAdminBookForm;

    $("adminBookForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const editId = $("editBookId").value;
        const payload = {
            title: $("bookTitle").value.trim(),
            author: $("bookAuthor").value.trim(),
            price: Number($("bookPrice").value),
            stock: Number($("bookStock").value),
            category: $("bookCategory").value.trim() || "General",
            isbn: $("bookIsbn").value.trim(),
            cover: $("bookCover").value.trim() || FALLBACK_COVER,
            description: $("bookDescription").value.trim()
        };

        try {
            if (editId) {
                await api(`/api/books/${editId}`, { method: "PUT", body: payload });
                showToast("Book updated");
            } else {
                await api("/api/books", { method: "POST", body: payload });
                showToast("Book added");
            }
            resetAdminBookForm();
            await Promise.all([loadAdminBooks(), loadBooks()]);
        } catch (err) {
            showToast(err.message, true);
        }
    });

    $("adminBooksTable").addEventListener("click", async (e) => {
        const editBtn = e.target.closest("[data-admin-edit]");
        if (editBtn) {
            const book = state.books.find((b) => b._id === editBtn.dataset.adminEdit);
            if (!book) return;
            $("editBookId").value = book._id;
            $("bookTitle").value = book.title;
            $("bookAuthor").value = book.author;
            $("bookPrice").value = book.price;
            $("bookStock").value = book.stock;
            $("bookCategory").value = book.category || "";
            $("bookIsbn").value = book.isbn || "";
            $("bookCover").value = book.cover || "";
            $("bookDescription").value = book.description || "";
            $("bookFormTitle").textContent = `Edit: ${book.title}`;
            $("saveBookBtn").textContent = "Update Book";
            $("cancelEditBookBtn").classList.remove("hidden");
            window.scrollTo({ top: 0, behavior: "smooth" });
            return;
        }

        const delBtn = e.target.closest("[data-admin-delete]");
        if (delBtn) {
            try {
                await api(`/api/books/${delBtn.dataset.adminDelete}`, { method: "DELETE" });
                showToast("Book deleted");
                await Promise.all([loadAdminBooks(), loadBooks()]);
            } catch (err) {
                showToast(err.message, true);
            }
        }
    });

    $("adminOrdersList").addEventListener("click", async (e) => {
        const saveBtn = e.target.closest("[data-save-order-status]");
        if (!saveBtn) return;
        const id = saveBtn.dataset.saveOrderStatus;
        const orderStatus = document.querySelector(`[data-admin-order-status="${id}"]`).value;
        const paymentStatus = document.querySelector(`[data-admin-pay-status="${id}"]`).value;
        try {
            await api(`/api/orders/admin/${id}/status`, {
                method: "PATCH",
                body: { orderStatus, paymentStatus }
            });
            showToast("Order status updated");
            await Promise.all([loadAdminOrders(), loadBooks()]);
        } catch (err) {
            showToast(err.message, true);
        }
    });
});
