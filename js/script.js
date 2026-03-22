import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import {
    getFirestore,
    collection,
    doc,
    updateDoc,
    increment,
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

// VARIABLER
const productsContainer = document.getElementById("productsGrid");
let products = [];
let currentFilter = "alle";

const categoryLabels = {
    sesong: "Sesong",
    aksessoarer: "Aksessoarer",
    interior: "Interiør",
    blomster: "Blomster"
};

// ─── HANDLEKURV ───────────────────────────────────────────────

function getCart() {
    try { return JSON.parse(localStorage.getItem("laget_cart")) || []; }
    catch { return []; }
}

function saveCart(cart) {
    localStorage.setItem("laget_cart", JSON.stringify(cart));
    updateCartBadge();
}

function addToCart(product) {
    const cart = getCart();
    const existing = cart.find(item => item.id === product.id);
    if (existing) {
        existing.qty = Math.min(existing.qty + 1, product.stock);
    } else {
        cart.push({
            id: product.id,
            name: product.name,
            price: product.price,
            category: product.category,
            imageUrl: product.imageUrl || "",
            stock: product.stock,
            qty: 1
        });
    }
    saveCart(cart);
}

function updateCartBadge() {
    const cart = getCart();
    const total = cart.reduce((sum, item) => sum + item.qty, 0);
    const badge = document.getElementById("cartBadge");
    if (!badge) return;
    if (total > 0) {
        badge.textContent = total;
        badge.style.display = "flex";
    } else {
        badge.style.display = "none";
    }
}

// ─── FIRESTORE – PRODUKTER ────────────────────────────────────

function loadProductsFromFirestore() {
    onSnapshot(collection(db, "products"), (snapshot) => {
        products = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        loadProducts(currentFilter);
    });
}

function getStockStatus(stock) {
    if (stock <= 0) return { label: "Utsolgt", cls: "out-of-stock", dot: "black" };
    if (stock <= 4) return { label: "Få igjen", cls: "low-stock", dot: "yellow" };
    return { label: "På lager", cls: "in-stock", dot: "green" };
}

function loadProducts(filter = "alle") {
    currentFilter = filter;
    if (!productsContainer) return;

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

// ─── MODAL ───────────────────────────────────────────────────

function setEl(id, value, isHTML = false) {
    const el = document.getElementById(id);
    if (!el) return;
    if (isHTML) el.innerHTML = value;
    else el.textContent = value;
}

function openModal(id) {
    const p = products.find(x => x.id === id);
    if (!p) return;

    const stock = getStockStatus(p.stock);
    const modalImg = document.getElementById("modalImg");

    if (modalImg) {
        const existing = modalImg.querySelector("img");
        if (existing) existing.remove();
        if (p.imageUrl) {
            const img = document.createElement("img");
            img.src = p.imageUrl;
            img.alt = p.name;
            modalImg.prepend(img);
        }
    }

    setEl("modalCategory", categoryLabels[p.category] || p.category);
    setEl("modalName", p.name);
    setEl("modalPrice", `${p.price} kr`);
    setEl("modalDesc", p.description);
    setEl("modalStock", `<span class="modal-stock-dot ${stock.dot}"></span> ${stock.label}`, true);

    const addBtn = document.getElementById("modalAddToCart");
    if (addBtn) {
        if (p.stock <= 0) {
            addBtn.textContent = "Utsolgt";
            addBtn.disabled = true;
        } else {
            addBtn.textContent = "Legg i handlekurv";
            addBtn.disabled = false;
            addBtn.onclick = () => {
                addToCart(p);
                showToast(`${p.name} lagt i handlekurven`);
                closeModal();
            };
        }
    }

    const scrollY = window.scrollY;
    document.body.style.top = `-${scrollY}px`;
    document.body.classList.add("modal-open");

    const overlay = document.getElementById("modalOverlay");
    if (overlay) overlay.classList.add("open");
}

function closeModal() {
    const scrollY = parseInt(document.body.style.top || "0") * -1;
    document.body.classList.remove("modal-open");
    document.body.style.top = "";
    document.documentElement.style.scrollBehavior = "auto";
    window.scrollTo(0, scrollY);
    setTimeout(() => { document.documentElement.style.scrollBehavior = ""; }, 100);

    const overlay = document.getElementById("modalOverlay");
    if (overlay) overlay.classList.remove("open");
}

document.getElementById("modalClose")?.addEventListener("click", closeModal);
document.getElementById("modalOverlay")?.addEventListener("click", e => {
    if (e.target === document.getElementById("modalOverlay")) closeModal();
});

// ─── FILTER-TABS ──────────────────────────────────────────────

document.querySelectorAll(".products-filter-button").forEach(btn => {
    btn.addEventListener("click", () => {
        document.querySelectorAll(".products-filter-button").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        loadProducts(btn.dataset.filter);
    });
});

// ─── NAVBAR ───────────────────────────────────────────────────

const navbar = document.getElementById("navbar");
const hamburger = document.getElementById("hamburger");
const navLinks = document.getElementById("navLinks");

window.addEventListener("scroll", () => {
    if (navbar) navbar.classList.toggle("scrolled", window.scrollY > 20);
    document.getElementById("backToTop")?.classList.toggle("visible", window.scrollY > 400);
});

hamburger?.addEventListener("click", () => {
    hamburger.classList.toggle("open");
    navLinks?.classList.toggle("open");
    document.body.style.overflow = navLinks?.classList.contains("open") ? "hidden" : "";
});

navLinks?.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", () => {
        hamburger?.classList.remove("open");
        navLinks?.classList.remove("open");
        document.body.style.overflow = "";
    });
});

document.addEventListener("keydown", function(event) {
    if (event.ctrlKey && event.shiftKey && event.key === "A") {
        const adminLink = document.getElementById("adminLink");
        if (adminLink) adminLink.style.display = "inline";
    }
});

let tapCount = 0;
document.getElementById("logo")?.addEventListener("click", function() {
    tapCount++;
    if (tapCount === 5) {
        const adminLink = document.getElementById("adminLink");
        if (adminLink) adminLink.style.display = "inline";
        tapCount = 0;
    }
    setTimeout(() => { tapCount = 0; }, 2000);
});

// ─── TILBAKE TIL TOPPEN ───────────────────────────────────────

document.getElementById("backToTop")?.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
});

// ─── FADE-UP ──────────────────────────────────────────────────

const fadeObserver = new IntersectionObserver((entries) => {
    entries.forEach(e => {
        if (e.isIntersecting) {
            e.target.classList.add("visible");
            fadeObserver.unobserve(e.target);
        }
    });
}, { threshold: 0.1 });

document.querySelectorAll(".fade-up").forEach(el => fadeObserver.observe(el));

// ─── GALLERI / SLIDER ─────────────────────────────────────────

let galleryImages = [];
let currentSlide = 0;
let autoplayTimer = null;

const sliderTrack = document.getElementById("sliderTrack");
const sliderDots  = document.getElementById("sliderDots");
const galleryEmpty = document.getElementById("galleryEmpty");
const sliderWrapper = document.getElementById("sliderWrapper");

onSnapshot(collection(db, "gallery"), (snapshot) => {
    galleryImages = snapshot.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (a.order || 0) - (b.order || 0));
    renderSlider();
});

function renderSlider() {
    if (!sliderWrapper) return;
    if (galleryImages.length === 0) {
        sliderWrapper.style.display = "none";
        if (galleryEmpty) galleryEmpty.style.display = "block";
        return;
    }

    sliderWrapper.style.display = "block";
    if (galleryEmpty) galleryEmpty.style.display = "none";

    sliderTrack.innerHTML = galleryImages.map((img, i) => `
        <div class="slider-slide ${i === currentSlide ? "active" : ""}">
            <img src="${img.imageUrl}" alt="${img.caption || "Galleri"}">
            ${img.caption ? `<div class="slider-slide-caption">${img.caption}</div>` : ""}
        </div>
    `).join("");

    sliderDots.innerHTML = galleryImages.map((_, i) => `
        <button class="slider-dot ${i === currentSlide ? "active" : ""}" data-index="${i}"></button>
    `).join("");

    sliderDots.querySelectorAll(".slider-dot").forEach(dot => {
        dot.addEventListener("click", () => goToSlide(parseInt(dot.dataset.index)));
    });

    updateSliderPosition();
    startAutoplay();
}

function goToSlide(index) {
    const slides = sliderTrack?.querySelectorAll(".slider-slide");
    const dots   = sliderDots?.querySelectorAll(".slider-dot");
    if (slides?.[currentSlide]) slides[currentSlide].classList.remove("active");
    if (dots?.[currentSlide])   dots[currentSlide].classList.remove("active");

    currentSlide = (index + galleryImages.length) % galleryImages.length;

    if (slides?.[currentSlide]) slides[currentSlide].classList.add("active");
    if (dots?.[currentSlide])   dots[currentSlide].classList.add("active");

    updateSliderPosition();
    startAutoplay();
}

function updateSliderPosition() {
    if (sliderTrack) sliderTrack.style.transform = `translateX(-${currentSlide * 100}%)`;
}

function startAutoplay() {
    clearInterval(autoplayTimer);
    autoplayTimer = setInterval(() => goToSlide(currentSlide + 1), 4500);
}

document.getElementById("sliderPrev")?.addEventListener("click", () => goToSlide(currentSlide - 1));
document.getElementById("sliderNext")?.addEventListener("click", () => goToSlide(currentSlide + 1));

let touchStartX = 0;
sliderWrapper?.addEventListener("touchstart", e => { touchStartX = e.touches[0].clientX; }, { passive: true });
sliderWrapper?.addEventListener("touchend", e => {
    const diff = touchStartX - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 50) goToSlide(currentSlide + (diff > 0 ? 1 : -1));
});

// ─── TOAST ────────────────────────────────────────────────────

function showToast(msg) {
    const t = document.getElementById("toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("show");
    setTimeout(() => t.classList.remove("show"), 3000);
}

// ─── INIT ─────────────────────────────────────────────────────

updateCartBadge();
loadProductsFromFirestore();