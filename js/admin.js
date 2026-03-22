import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import {
    getFirestore, collection, addDoc, deleteDoc, doc, updateDoc, onSnapshot
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import {
    getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";

const firebaseConfig = {
    apiKey: "AIzaSyCQOcAuUmI8qIc1V6pCTz2PGUdYfN54B8k",
    authDomain: "lagetnettside.firebaseapp.com",
    projectId: "lagetnettside",
    storageBucket: "lagetnettside.firebasestorage.app",
    messagingSenderId: "426757539416",
    appId: "1:426757539416:web:4d2faf9bfc93f24a672c2d"
};

const app  = initializeApp(firebaseConfig);
const db   = getFirestore(app);
const auth = getAuth(app);

let products      = [];
let allOrders     = [];
let editingId     = null;
let visibleCount  = 5;
let orderFilter   = "all";
const PAGE_SIZE   = 5;

const categoryLabels = {
    sesong: "Season", aksessoarer: "Accessories",
    interior: "Interior", blomster: "Flowers"
};

const statusLabels = {
    ny:        { label: "New",        cls: "status-ny" },
    behandles: { label: "Processing", cls: "status-behandles" },
    sendt:     { label: "Sent",       cls: "status-sendt" },
    fullfort:  { label: "Completed",  cls: "status-fullfort" }
};

// ─── AUTH ─────────────────────────────────────────────────────

onAuthStateChanged(auth, user => {
    if (user) {
        document.getElementById("loginPage").style.display  = "none";
        document.getElementById("adminPage").style.display  = "block";
        document.getElementById("adminUserEmail").textContent = user.email;
        startListening();
    } else {
        document.getElementById("loginPage").style.display  = "flex";
        document.getElementById("adminPage").style.display  = "none";
    }
});

document.getElementById("loginBtn").addEventListener("click", async () => {
    const email    = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;
    const errorEl  = document.getElementById("loginError");
    const btn      = document.getElementById("loginBtn");

    errorEl.classList.remove("show");
    btn.textContent = "Signing in...";
    btn.disabled = true;

    try {
        await signInWithEmailAndPassword(auth, email, password);
    } catch (err) {
        let msg = "Incorrect email or password.";
        if (err.code === "auth/too-many-requests") msg = "Too many attempts. Try again later.";
        errorEl.textContent = msg;
        errorEl.classList.add("show");
    } finally {
        btn.textContent = "Sign in";
        btn.disabled = false;
    }
});

document.getElementById("loginPassword").addEventListener("keydown", e => {
    if (e.key === "Enter") document.getElementById("loginBtn").click();
});

document.getElementById("logoutBtn").addEventListener("click", () => signOut(auth));

// ─── FIRESTORE LYTTERE ────────────────────────────────────────

function startListening() {
    onSnapshot(collection(db, "products"), snapshot => {
        products = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        renderProductList();
        updateStats();
    });

    onSnapshot(collection(db, "orders"), snapshot => {
        allOrders = snapshot.docs
            .map(d => ({ id: d.id, ...d.data() }))
            .sort((a, b) => new Date(b.dato) - new Date(a.dato));
        updateStats();
        renderOrderList();
    });
}

// ─── STATISTIKK ───────────────────────────────────────────────

function updateStats() {
    document.getElementById("statTotal").textContent      = products.length;
    document.getElementById("statInStock").textContent    = products.reduce((s, p) => s + Math.max(0, p.stock || 0), 0);
    document.getElementById("statOutOfStock").textContent = products.filter(p => p.stock <= 0).length;
    document.getElementById("statOrders").textContent     = allOrders.length;
}

// ─── PRODUKTSKJEMA ────────────────────────────────────────────

document.getElementById("adminSave").addEventListener("click", async () => {
    const name     = document.getElementById("adminName").value.trim();
    const category = document.getElementById("adminCategory").value;
    const price    = parseFloat(document.getElementById("adminPrice").value);
    const stock    = parseInt(document.getElementById("adminStock").value);
    const desc     = document.getElementById("adminDescription").value.trim();
    const imageUrl = document.getElementById("adminImageUrl").value.trim();

    if (!name || isNaN(price) || isNaN(stock)) { showToast("Fill in all required fields (*)"); return; }

    const btn = document.getElementById("adminSave");
    btn.textContent = "Saving...";
    btn.disabled = true;

    if (editingId) {
        await updateDoc(doc(db, "products", editingId), { name, category, price, stock, description: desc, imageUrl });
        showToast("Product updated!");
    } else {
        await addDoc(collection(db, "products"), { name, category, price, stock, description: desc, imageUrl });
        showToast("Product added!");
    }

    resetForm();
    btn.textContent = "Save product";
    btn.disabled = false;
});

document.getElementById("adminCancel").addEventListener("click", resetForm);
document.getElementById("resetFormBtn").addEventListener("click", resetForm);

function resetForm() {
    editingId = null;
    ["adminName","adminPrice","adminStock","adminDescription","adminImageUrl"].forEach(id => {
        document.getElementById(id).value = "";
    });
    document.getElementById("adminCategory").value = "sesong";
    document.getElementById("formTitle").textContent = "Add product";
    document.getElementById("resetFormBtn").style.display = "none";
    document.querySelectorAll(".product-list-item").forEach(i => i.classList.remove("editing"));
}

// ─── PRODUKTLISTE ─────────────────────────────────────────────

function getStockStatus(stock) {
    if (stock <= 0) return { label: "Out of stock", cls: "out-of-stock" };
    if (stock <= 4) return { label: "Low stock",    cls: "low-stock" };
    return { label: "In stock", cls: "in-stock" };
}

function renderProductList() {
    const list = document.getElementById("adminProductList");
    if (products.length === 0) {
        list.innerHTML = `<div class="empty-state"><svg viewBox="0 0 24 24" fill="none" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>No products yet.</div>`;
        return;
    }

    const visible   = products.slice(0, visibleCount);
    const remaining = products.length - visibleCount;

    list.innerHTML = visible.map(p => {
        const stock = getStockStatus(p.stock);
        const thumb = p.imageUrl
            ? `<img src="${p.imageUrl}" alt="${p.name}">`
            : `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#b0a79b" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>`;
        return `<div class="product-list-item" data-id="${p.id}">
            <div class="product-thumb">${thumb}</div>
            <div class="product-info"><h4>${p.name}</h4><span>${categoryLabels[p.category] || p.category} · ${p.price} kr · Stock: ${p.stock}</span></div>
            <span class="stock-badge ${stock.cls}">${stock.label}</span>
            <button class="delete-btn" data-delete="${p.id}" title="Delete">✕</button>
        </div>`;
    }).join("");

    if (remaining > 0) {
        list.innerHTML += `<button class="show-more-btn" id="showMoreBtn">+ Show ${Math.min(remaining, PAGE_SIZE)} more (${remaining} left)</button>`;
        document.getElementById("showMoreBtn").addEventListener("click", () => { visibleCount += PAGE_SIZE; renderProductList(); });
    }

    list.querySelectorAll(".product-list-item").forEach(item => {
        item.addEventListener("click", e => { if (e.target.closest(".delete-btn")) return; editProduct(item.dataset.id); });
    });

    list.querySelectorAll(".delete-btn").forEach(btn => {
        btn.addEventListener("click", async e => {
            e.stopPropagation();
            if (confirm("Delete this product?")) {
                await deleteDoc(doc(db, "products", btn.dataset.delete));
                showToast("Product deleted.");
                if (editingId === btn.dataset.delete) resetForm();
            }
        });
    });
}

function editProduct(id) {
    const p = products.find(x => x.id === id);
    if (!p) return;
    editingId = id;
    document.getElementById("formTitle").textContent = "Edit product";
    document.getElementById("resetFormBtn").style.display = "inline-flex";
    document.getElementById("adminName").value        = p.name;
    document.getElementById("adminCategory").value    = p.category;
    document.getElementById("adminPrice").value       = p.price;
    document.getElementById("adminStock").value       = p.stock;
    document.getElementById("adminDescription").value = p.description || "";
    document.getElementById("adminImageUrl").value    = p.imageUrl || "";
    document.querySelectorAll(".product-list-item").forEach(i => i.classList.remove("editing"));
    document.querySelector(`.product-list-item[data-id="${id}"]`)?.classList.add("editing");
    document.getElementById("formCard").scrollIntoView({ behavior: "smooth", block: "start" });
}

// ─── ORDRELISTE ───────────────────────────────────────────────

document.getElementById("orderFilterTabs").querySelectorAll(".order-filter-btn").forEach(btn => {
    btn.addEventListener("click", () => {
        document.querySelectorAll(".order-filter-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        orderFilter = btn.dataset.filter;
        renderOrderList();
    });
});

function renderOrderList() {
    const list = document.getElementById("orderList");
    const filtered = orderFilter === "all"
        ? allOrders
        : allOrders.filter(o => o.status === orderFilter);

    if (filtered.length === 0) {
        list.innerHTML = `<div class="empty-state"><svg viewBox="0 0 24 24" fill="none" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 01-8 0"/></svg>No orders yet.</div>`;
        return;
    }

    list.innerHTML = filtered.map(order => {
        const s = statusLabels[order.status] || { label: order.status, cls: "status-ny" };
        const produkter = (order.produkter || []).map(p =>
            `<span class="order-product-tag">${p.navn} × ${p.antall}</span>`
        ).join("");

        return `<div class="order-item" data-id="${order.id}">
            <div class="order-item-top">
                <div class="order-meta">
                    <span class="order-id">#${order.ordreId}</span>
                    <span class="order-email">${order.email}</span>
                    <span class="order-date">${order.datoVist || ""}</span>
                </div>
                <div class="order-right">
                    <span class="order-total">${order.totalt} kr</span>
                    <span class="order-status-badge ${s.cls}">${s.label}</span>
                </div>
            </div>
            <div class="order-products">${produkter}</div>
            <div class="order-actions">
                <label class="order-status-label">Status:</label>
                <select class="order-status-select" data-id="${order.id}">
                    <option value="ny"        ${order.status === "ny"        ? "selected" : ""}>New</option>
                    <option value="behandles" ${order.status === "behandles" ? "selected" : ""}>Processing</option>
                    <option value="sendt"     ${order.status === "sendt"     ? "selected" : ""}>Sent</option>
                    <option value="fullfort"  ${order.status === "fullfort"  ? "selected" : ""}>Completed</option>
                </select>
                <button class="delete-btn order-delete-btn" data-order-delete="${order.id}" title="Delete">✕</button>
            </div>
        </div>`;
    }).join("");

    list.querySelectorAll(".order-status-select").forEach(sel => {
        sel.addEventListener("change", async () => {
            await updateDoc(doc(db, "orders", sel.dataset.id), { status: sel.value });
            showToast("Status updated!");
        });
    });

    list.querySelectorAll(".order-delete-btn").forEach(btn => {
        btn.addEventListener("click", async () => {
            if (confirm("Delete this order?")) {
                await deleteDoc(doc(db, "orders", btn.dataset.orderDelete));
                showToast("Order deleted.");
            }
        });
    });
}

// ─── GALLERI ──────────────────────────────────────────────────

document.getElementById("galleryAddBtn").addEventListener("click", () => {
    const form = document.getElementById("galleryUploadForm");
    form.style.display = form.style.display === "none" ? "block" : "none";
});

document.getElementById("galleryCancelBtn").addEventListener("click", () => {
    document.getElementById("galleryUploadForm").style.display = "none";
    resetGalleryForm();
});

document.getElementById("gallerySaveBtn").addEventListener("click", async () => {
    const url = document.getElementById("galleryImageUrl").value.trim();
    if (!url) { showToast("Paste an image URL first."); return; }
    const caption = document.getElementById("galleryCaption").value.trim();
    await addDoc(collection(db, "gallery"), { imageUrl: url, caption, order: Date.now() });
    showToast("Image added to gallery!");
    document.getElementById("galleryUploadForm").style.display = "none";
    resetGalleryForm();
});

function resetGalleryForm() {
    document.getElementById("galleryImageUrl").value = "";
    document.getElementById("galleryCaption").value  = "";
}

onSnapshot(collection(db, "gallery"), snapshot => {
    const images = snapshot.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (a.order || 0) - (b.order || 0));
    renderGalleryList(images);
});

function renderGalleryList(images) {
    const list = document.getElementById("galleryList");
    if (images.length === 0) {
        list.innerHTML = `<div class="empty-state"><svg viewBox="0 0 24 24" fill="none" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>No gallery images yet.</div>`;
        return;
    }
    list.innerHTML = images.map(img => `
        <div class="product-list-item" style="cursor:default;">
            <div class="product-thumb"><img src="${img.imageUrl}" alt="${img.caption || ""}"></div>
            <div class="product-info">
                <h4>${img.caption || "(No caption)"}</h4>
                <span>${img.imageUrl.startsWith("data:") ? "Stored image (base64)" : img.imageUrl.length > 50 ? img.imageUrl.slice(0, 50) + "..." : img.imageUrl}</span>
            </div>
            <button class="delete-btn" data-gallery-delete="${img.id}" title="Delete">✕</button>
        </div>
    `).join("");

    list.querySelectorAll("[data-gallery-delete]").forEach(btn => {
        btn.addEventListener("click", async () => {
            if (confirm("Delete this image?")) {
                await deleteDoc(doc(db, "gallery", btn.dataset.galleryDelete));
                showToast("Image deleted.");
            }
        });
    });
}

// ─── TOAST ────────────────────────────────────────────────────

function showToast(msg) {
    const t = document.getElementById("toast");
    t.textContent = msg;
    t.classList.add("show");
    setTimeout(() => t.classList.remove("show"), 3000);
}