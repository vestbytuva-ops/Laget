import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import {
    getFirestore,
    collection,
    addDoc,
    deleteDoc,
    doc,
    updateDoc,
    onSnapshot
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyCQOcAuUmI8qIc1V6pCTz2PGUdYfN54B8k",
    authDomain: "lagetnettside.firebaseapp.com",
    projectId: "lagetnettside",
    storageBucket: "lagetnettside.firebasestorage.app",
    messagingSenderId: "426757539416",
    appId: "1:426757539416:web:4d2faf9bfc93f24a672c2d"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const productsContainer = document.getElementById("productsGrid");
let products = [];
let editingId = null;
let adminImageBase64 = "";
let currentFilter = "alle";

const categoryLabels = {
    sesong: "Sesong",
    aksessoarer: "Aksessoarer",
    interior: "Interiør",
    blomster: "Blomster"
};

function loadProductsFromFirestore() {
    const colRef = collection(db, "products");
    onSnapshot(colRef, (snapshot) => {
        products = [];
        snapshot.forEach(docItem => {
            products.push({ id: docItem.id, ...docItem.data() });
        });
        loadProducts(currentFilter);
        renderAdminProducts();
    });
}

async function addProductToFirestore(newProduct) {
    await addDoc(collection(db, "products"), newProduct);
}

async function updateProductInFirestore(id, updatedProduct) {
    await updateDoc(doc(db, "products", id), updatedProduct);
}

async function deleteProductFromFirestore(id) {
    await deleteDoc(doc(db, "products", id));
}

function getStockStatus(stock) {
    if (stock <= 0) return { label: "Utsolgt", cls: "out-of-stock", dot: "black" };
    if (stock <= 4) return { label: "Få igjen", cls: "low-stock", dot: "yellow" };
    return { label: "På lager", cls: "in-stock", dot: "green" };
}

function loadProducts(filter = "alle") {
    currentFilter = filter;
    const filtered = filter === "alle" ? products : products.filter(p => p.category === filter);

    if (filtered.length === 0) {
        productsContainer.innerHTML = '<p style="text-align:center;color:#5a5455;grid-column:1/-1;padding:40px 0;">Ingen produkter i denne kategorien ennå.</p>';
        return;
    }

    productsContainer.innerHTML = filtered.map(p => {
        const stock = getStockStatus(p.stock);
        const imgHtml = p.imageUrl
            ? `<img src="${p.imageUrl}" alt="${p.name}">`
            : '<div class="placeholder-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg></div>';

        return `<div class="product-card" data-id="${p.id}">
            <div class="product-card-img">
                ${imgHtml}
                <span class="stock-badge ${stock.cls}">${stock.label}</span>
            </div>
            <div class="product-card-body">
                <span class="product-category">${categoryLabels[p.category] || p.category}</span>
                <h3>${p.name}</h3>
                <p class="product-desc">${p.description}</p>
                <span class="product-price">${p.price} kr</span>
            </div>
        </div>`;
    }).join("");

    document.querySelectorAll(".product-card").forEach(card => {
        card.addEventListener("click", () => openModal(card.dataset.id));
    });
}

function openModal(id) {
    const p = products.find(x => x.id === id);
    if (!p) return;

    const stock = getStockStatus(p.stock);
    const modalImg = document.getElementById("modalImg");
    const existing = modalImg.querySelector("img");
    if (existing) existing.remove();

    if (p.imageUrl) {
        const img = document.createElement("img");
        img.src = p.imageUrl;
        img.alt = p.name;
        modalImg.prepend(img);
    }

    document.getElementById("modalCategory").textContent = categoryLabels[p.category] || p.category;
    document.getElementById("modalName").textContent = p.name;
    document.getElementById("modalPrice").textContent = `${p.price} kr`;
    document.getElementById("modalDesc").textContent = p.description;

    const stockEl = document.getElementById("modalStock");
    stockEl.innerHTML = `<span class="modal-stock-dot ${stock.dot}"></span> ${stock.label}`;

    document.getElementById("modalOverlay").classList.add("open");
    document.body.style.overflow = "hidden";
}

function closeModal() {
    document.getElementById("modalOverlay").classList.remove("open");
    document.body.style.overflow = "";
}

document.getElementById("modalClose").addEventListener("click", closeModal);
document.getElementById("modalOverlay").addEventListener("click", e => {
    if (e.target === document.getElementById("modalOverlay")) closeModal();
});

document.querySelectorAll(".filter-tab").forEach(btn => {
    btn.addEventListener("click", () => {
        document.querySelectorAll(".filter-tab").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        loadProducts(btn.dataset.filter);
    });
});

const navbar = document.getElementById("navbar");
const hamburger = document.getElementById("hamburger");
const navLinks = document.getElementById("navLinks");

window.addEventListener("scroll", () => {
    navbar.classList.toggle("scrolled", window.scrollY > 20);
    document.getElementById("backToTop").classList.toggle("visible", window.scrollY > 400);
});

hamburger.addEventListener("click", () => {
    hamburger.classList.toggle("open");
    navLinks.classList.toggle("open");
});

navLinks.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", () => {
        hamburger.classList.remove("open");
        navLinks.classList.remove("open");
    });
});


document.getElementById("backToTop").addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
});


const fadeObserver = new IntersectionObserver((entries) => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add("visible"); fadeObserver.unobserve(e.target); } });
}, { threshold: 0.1 });
document.querySelectorAll(".fade-up").forEach(el => fadeObserver.observe(el));


const adminOverlay = document.getElementById("adminOverlay");

// Åpne admin via nav-lenke
document.querySelectorAll('a[href="#admin"]').forEach(link => {
    link.addEventListener("click", e => {
        e.preventDefault();
        openAdmin();
    });
});

function openAdmin() {
    adminOverlay.classList.add("open");
    document.body.style.overflow = "hidden";
}

function closeAdmin() {
    adminOverlay.classList.remove("open");
    document.body.style.overflow = "";
    resetAdminForm();
}

document.getElementById("adminClose").addEventListener("click", closeAdmin);
adminOverlay.addEventListener("click", e => {
    if (e.target === adminOverlay) closeAdmin();
});

const imageUploadArea = document.getElementById("imageUploadArea");
const adminImageInput = document.getElementById("adminImage");

adminImageInput.addEventListener("change", () => {
    const file = adminImageInput.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = e => {
        adminImageBase64 = e.target.result;
        document.getElementById("imageUploadText").style.display = "none";
        const existing = imageUploadArea.querySelector(".preview-thumb");
        if (existing) existing.remove();
        const img = document.createElement("img");
        img.src = adminImageBase64;
        img.className = "preview-thumb";
        imageUploadArea.prepend(img);
    };
    reader.readAsDataURL(file);
});

document.getElementById("adminSave").addEventListener("click", async () => {
    const name     = document.getElementById("adminName").value.trim();
    const category = document.getElementById("adminCategory").value;
    const price    = parseFloat(document.getElementById("adminPrice").value);
    const stock    = parseInt(document.getElementById("adminStock").value);
    const desc     = document.getElementById("adminDesc").value.trim();

    if (!name || isNaN(price) || isNaN(stock)) {
        showToast("Fyll ut alle obligatoriske felt.");
        return;
    }

    const productData = {
        name, category, price, stock,
        description: desc,
        imageUrl: adminImageBase64 || ""
    };

    if (editingId) {
        await updateProductInFirestore(editingId, productData);
        showToast("Produkt oppdatert!");
    } else {
        await addProductToFirestore(productData);
        showToast("Produkt lagt til!");
    }

    resetAdminForm();
});

document.getElementById("adminCancel").addEventListener("click", resetAdminForm);

function resetAdminForm() {
    editingId = null;
    adminImageBase64 = "";
    document.getElementById("adminName").value = "";
    document.getElementById("adminCategory").value = "sesong";
    document.getElementById("adminPrice").value = "";
    document.getElementById("adminStock").value = "";
    document.getElementById("adminDesc").value = "";
    document.getElementById("adminImage").value = "";
    document.getElementById("imageUploadText").style.display = "";
    const thumb = imageUploadArea.querySelector(".preview-thumb");
    if (thumb) thumb.remove();
    document.getElementById("adminFormTitle").textContent = "Legg til produkt";
    document.querySelectorAll(".admin-product-item").forEach(i => i.classList.remove("editing"));
}


function editProduct(id) {
    const p = products.find(x => x.id === id);
    if (!p) return;

    editingId = id;
    document.getElementById("adminFormTitle").textContent = "Rediger produkt";
    document.getElementById("adminName").value = p.name;
    document.getElementById("adminCategory").value = p.category;
    document.getElementById("adminPrice").value = p.price;
    document.getElementById("adminStock").value = p.stock;
    document.getElementById("adminDesc").value = p.description;
    adminImageBase64 = p.imageUrl || "";

    const uploadText = document.getElementById("imageUploadText");
    const existingThumb = imageUploadArea.querySelector(".preview-thumb");
    if (existingThumb) existingThumb.remove();

    if (p.imageUrl) {
        uploadText.style.display = "none";
        const img = document.createElement("img");
        img.src = p.imageUrl;
        img.className = "preview-thumb";
        imageUploadArea.prepend(img);
    } else {
        uploadText.style.display = "";
    }

    document.querySelectorAll(".admin-product-item").forEach(i => i.classList.remove("editing"));
    const item = document.querySelector(`.admin-product-item[data-id="${id}"]`);
    if (item) item.classList.add("editing");

    // Scroll til toppen av admin-panel
    document.querySelector(".admin-body").scrollTo({ top: 0, behavior: "smooth" });
}


function renderAdminProducts() {
    const list = document.getElementById("adminProductList");
    if (!list) return;

    if (products.length === 0) {
        list.innerHTML = '<p style="font-size:0.85rem;color:#5a5455;text-align:center;padding:20px 0;">Ingen produkter ennå.</p>';
        return;
    }

    list.innerHTML = products.map(p => {
        const thumbHtml = p.imageUrl
            ? `<img src="${p.imageUrl}" alt="${p.name}">`
            : '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#b0a79b" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>';

        return `<div class="admin-product-item" data-id="${p.id}">
            <div class="admin-product-thumb">${thumbHtml}</div>
            <div class="admin-product-info">
                <h4>${p.name}</h4>
                <span>${categoryLabels[p.category] || p.category} · ${p.price} kr · Lager: ${p.stock}</span>
            </div>
            <button class="admin-delete-btn" data-delete="${p.id}" title="Slett">Slett</button>
        </div>`;
    }).join("");

    document.querySelectorAll(".admin-product-item").forEach(item => {
        item.addEventListener("click", e => {
            if (e.target.closest(".admin-delete-btn")) return;
            editProduct(item.dataset.id);
        });
    });

    document.querySelectorAll(".admin-delete-btn").forEach(btn => {
        btn.addEventListener("click", async e => {
            e.stopPropagation();
            if (confirm("Er du sikker på at du vil slette dette produktet?")) {
                await deleteProductFromFirestore(btn.dataset.delete);
                showToast("Produkt slettet.");
                if (editingId === btn.dataset.delete) resetAdminForm();
            }
        });
    });
}

function showToast(msg) {
    const toast = document.getElementById("toast");
    toast.textContent = msg;
    toast.classList.add("show");
    setTimeout(() => toast.classList.remove("show"), 3000);
}

loadProductsFromFirestore();