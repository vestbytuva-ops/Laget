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

const app = initializeApp(firebaseConfig);
const db  = getFirestore(app);
const auth = getAuth(app);

let products = [];
let editingId = null;
let adminImageBase64 = "";

const categoryLabels = {
    sesong: "Sesong", aksessoarer: "Aksessoarer",
    interior: "Interiør", blomster: "Blomster"
};

// ===== AUTH =====
onAuthStateChanged(auth, user => {
    if (user) {
        document.getElementById("loginPage").style.display = "none";
        document.getElementById("adminPage").style.display = "block";
        document.getElementById("adminUserEmail").textContent = user.email;
        startListening();
    } else {
        document.getElementById("loginPage").style.display = "flex";
        document.getElementById("adminPage").style.display = "none";
    }
});

document.getElementById("loginBtn").addEventListener("click", async () => {
    const email    = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;
    const errorEl  = document.getElementById("loginError");
    const btn      = document.getElementById("loginBtn");

    errorEl.classList.remove("show");
    btn.textContent = "Logger inn...";
    btn.disabled = true;

    try {
        await signInWithEmailAndPassword(auth, email, password);
    } catch (err) {
        let msg = "Feil e-post eller passord.";
        if (err.code === "auth/too-many-requests") msg = "For mange forsøk. Prøv igjen senere.";
        errorEl.textContent = msg;
        errorEl.classList.add("show");
    } finally {
        btn.textContent = "Logg inn";
        btn.disabled = false;
    }
});

document.getElementById("loginPassword").addEventListener("keydown", e => {
    if (e.key === "Enter") document.getElementById("loginBtn").click();
});

document.getElementById("logoutBtn").addEventListener("click", async () => {
    await signOut(auth);
});

// ===== FIRESTORE =====
function startListening() {
    onSnapshot(collection(db, "products"), snapshot => {
        products = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        renderProductList();
        updateStats();
    });
}

async function saveProduct(data) {
    if (editingId) {
        await updateDoc(doc(db, "products", editingId), data);
        showToast("Produkt oppdatert!");
    } else {
        await addDoc(collection(db, "products"), data);
        showToast("Produkt lagt til!");
    }
}

async function deleteProduct(id) {
    await deleteDoc(doc(db, "products", id));
    showToast("Produkt slettet.");
    if (editingId === id) resetForm();
}

// ===== STATISTIKK =====
function updateStats() {
    document.getElementById("statTotal").textContent = products.length;
    document.getElementById("statInStock").textContent = products.reduce((sum, p) => sum + Math.max(0, p.stock || 0), 0);
    document.getElementById("statOutOfStock").textContent = products.filter(p => p.stock <= 0).length;
}

// ===== SKJEMA =====
document.getElementById("adminSave").addEventListener("click", async () => {
    const name     = document.getElementById("adminName").value.trim();
    const category = document.getElementById("adminCategory").value;
    const price    = parseFloat(document.getElementById("adminPrice").value);
    const stock    = parseInt(document.getElementById("adminStock").value);
    const desc     = document.getElementById("adminDescription").value.trim();

    if (!name || isNaN(price) || isNaN(stock)) {
        showToast("Fyll ut alle obligatoriske felt (*)");
        return;
    }

    const saveBtn = document.getElementById("adminSave");
    saveBtn.textContent = "Lagrer...";
    saveBtn.disabled = true;

    await saveProduct({ name, category, price, stock, description: desc, imageUrl: adminImageBase64 || "" });
    resetForm();

    saveBtn.textContent = "Lagre produkt";
    saveBtn.disabled = false;
});

document.getElementById("adminCancel").addEventListener("click", resetForm);
document.getElementById("resetFormBtn").addEventListener("click", resetForm);

function resetForm() {
    editingId = null;
    adminImageBase64 = "";
    document.getElementById("adminName").value = "";
    document.getElementById("adminCategory").value = "sesong";
    document.getElementById("adminPrice").value = "";
    document.getElementById("adminStock").value = "";
    document.getElementById("adminDescription").value = "";
    document.getElementById("adminImage").value = "";
    document.getElementById("imageUploadText").style.display = "";
    document.getElementById("formTitle").textContent = "Legg til produkt";

    const resetBtn = document.getElementById("resetFormBtn");
    resetBtn.classList.remove("visible");
    resetBtn.style.display = "none";

    const thumb = document.getElementById("imageUploadArea").querySelector(".preview-thumb");
    if (thumb) thumb.remove();
    document.querySelectorAll(".product-list-item").forEach(i => i.classList.remove("editing"));
}

// ===== BILDE =====
document.getElementById("adminImage").addEventListener("change", function () {
    const file = this.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = e => {
        adminImageBase64 = e.target.result;
        document.getElementById("imageUploadText").style.display = "none";
        const area = document.getElementById("imageUploadArea");
        const old = area.querySelector(".preview-thumb");
        if (old) old.remove();
        const img = document.createElement("img");
        img.src = adminImageBase64;
        img.className = "preview-thumb";
        area.prepend(img);
    };
    reader.readAsDataURL(file);
});

// ===== PRODUKTLISTE =====
function getStockStatus(stock) {
    if (stock <= 0) return { label: "Utsolgt", cls: "out-of-stock" };
    if (stock <= 4) return { label: "Få igjen", cls: "low-stock" };
    return { label: "På lager", cls: "in-stock" };
}

function renderProductList() {
    const list = document.getElementById("adminProductList");

    if (products.length === 0) {
        list.innerHTML = `<div class="empty-state">
            <svg viewBox="0 0 24 24" fill="none" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="3" y="3" width="18" height="18" rx="2"/>
                <circle cx="8.5" cy="8.5" r="1.5"/>
                <polyline points="21 15 16 10 5 21"/>
            </svg>
            Ingen produkter ennå. Legg til ditt første!
        </div>`;
        return;
    }

    list.innerHTML = products.map(p => {
        const stock = getStockStatus(p.stock);
        const thumb = p.imageUrl
            ? `<img src="${p.imageUrl}" alt="${p.name}">`
            : `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#b0a79b" stroke-width="1.5">
                <rect x="3" y="3" width="18" height="18" rx="2"/>
                <circle cx="8.5" cy="8.5" r="1.5"/>
                <polyline points="21 15 16 10 5 21"/>
               </svg>`;

        return `<div class="product-list-item" data-id="${p.id}">
            <div class="product-thumb">${thumb}</div>
            <div class="product-info">
                <h4>${p.name}</h4>
                <span>${categoryLabels[p.category] || p.category} · ${p.price} kr · Lager: ${p.stock}</span>
            </div>
            <span class="stock-badge ${stock.cls}">${stock.label}</span>
            <button class="delete-btn" data-delete="${p.id}" title="Slett">✕</button>
        </div>`;
    }).join("");

    list.querySelectorAll(".product-list-item").forEach(item => {
        item.addEventListener("click", e => {
            if (e.target.closest(".delete-btn")) return;
            editProduct(item.dataset.id);
        });
    });

    list.querySelectorAll(".delete-btn").forEach(btn => {
        btn.addEventListener("click", async e => {
            e.stopPropagation();
            if (confirm("Er du sikker på at du vil slette dette produktet?")) {
                await deleteProduct(btn.dataset.delete);
            }
        });
    });
}

function editProduct(id) {
    const p = products.find(x => x.id === id);
    if (!p) return;

    editingId = id;
    document.getElementById("formTitle").textContent = "Rediger produkt";

    const resetBtn = document.getElementById("resetFormBtn");
    resetBtn.style.display = "inline-flex";

    document.getElementById("adminName").value = p.name;
    document.getElementById("adminCategory").value = p.category;
    document.getElementById("adminPrice").value = p.price;
    document.getElementById("adminStock").value = p.stock;
    document.getElementById("adminDescription").value = p.description || "";
    adminImageBase64 = p.imageUrl || "";

    const area = document.getElementById("imageUploadArea");
    const old = area.querySelector(".preview-thumb");
    if (old) old.remove();
    if (p.imageUrl) {
        document.getElementById("imageUploadText").style.display = "none";
        const img = document.createElement("img");
        img.src = p.imageUrl;
        img.className = "preview-thumb";
        area.prepend(img);
    } else {
        document.getElementById("imageUploadText").style.display = "";
    }

    document.querySelectorAll(".product-list-item").forEach(i => i.classList.remove("editing"));
    document.querySelector(`.product-list-item[data-id="${id}"]`)?.classList.add("editing");
    document.getElementById("formCard").scrollIntoView({ behavior: "smooth", block: "start" });
}

// ===== GALLERI =====
let galleryImageBase64 = "";

document.getElementById("galleryAddBtn").addEventListener("click", () => {
    const form = document.getElementById("galleryUploadForm");
    form.style.display = form.style.display === "none" ? "block" : "none";
});

document.getElementById("galleryCancelBtn").addEventListener("click", () => {
    document.getElementById("galleryUploadForm").style.display = "none";
    resetGalleryForm();
});

document.getElementById("galleryImageInput").addEventListener("change", function () {
    const file = this.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = e => {
        galleryImageBase64 = e.target.result;
        document.getElementById("galleryUploadText").style.display = "none";
        const area = document.getElementById("galleryUploadArea");
        const old = area.querySelector(".preview-thumb");
        if (old) old.remove();
        const img = document.createElement("img");
        img.src = galleryImageBase64;
        img.className = "preview-thumb";
        area.prepend(img);
    };
    reader.readAsDataURL(file);
});

document.getElementById("gallerySaveBtn").addEventListener("click", async () => {
    if (!galleryImageBase64) { showToast("Velg et bilde først."); return; }
    const caption = document.getElementById("galleryCaption").value.trim();
    await addDoc(collection(db, "gallery"), { imageUrl: galleryImageBase64, caption, order: Date.now() });
    showToast("Bilde lagt til i galleriet!");
    document.getElementById("galleryUploadForm").style.display = "none";
    resetGalleryForm();
});

function resetGalleryForm() {
    galleryImageBase64 = "";
    document.getElementById("galleryCaption").value = "";
    document.getElementById("galleryImageInput").value = "";
    document.getElementById("galleryUploadText").style.display = "";
    const old = document.getElementById("galleryUploadArea").querySelector(".preview-thumb");
    if (old) old.remove();
}

onSnapshot(collection(db, "gallery"), snapshot => {
    const images = snapshot.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (a.order || 0) - (b.order || 0));
    renderGalleryList(images);
});

function renderGalleryList(images) {
    const list = document.getElementById("galleryList");
    if (images.length === 0) {
        list.innerHTML = `<div class="empty-state">
            <svg viewBox="0 0 24 24" fill="none" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="3" y="3" width="18" height="18" rx="2"/>
                <circle cx="8.5" cy="8.5" r="1.5"/>
                <polyline points="21 15 16 10 5 21"/>
            </svg>
            Ingen galleri-bilder ennå.
        </div>`;
        return;
    }

    list.innerHTML = images.map(img => `
        <div class="product-list-item" style="cursor:default;">
            <div class="product-thumb"><img src="${img.imageUrl}" alt="${img.caption || ''}"></div>
            <div class="product-info">
                <h4>${img.caption || '(Ingen bildetekst)'}</h4>
            </div>
            <button class="delete-btn" data-gallery-delete="${img.id}" title="Slett">✕</button>
        </div>
    `).join("");

    list.querySelectorAll("[data-gallery-delete]").forEach(btn => {
        btn.addEventListener("click", async () => {
            if (confirm("Slett dette bildet fra galleriet?")) {
                await deleteDoc(doc(db, "gallery", btn.dataset.galleryDelete));
                showToast("Bilde slettet.");
            }
        });
    });
}

// ===== TOAST =====
function showToast(msg) {
    const t = document.getElementById("toast");
    t.textContent = msg;
    t.classList.add("show");
    setTimeout(() => t.classList.remove("show"), 3000);
}