// ===========================================================
// FIREBASE INIT
// ===========================================================
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import {
    getFirestore,
    collection,
    doc,
    updateDoc,
    deleteDoc,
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

// ===========================================================
// VARIABLER
// ===========================================================
const productsContainer = document.getElementById("productsGrid");
let products = [];
let currentFilter = "alle";

const categoryLabels = {
    sesong: "Sesong",
    aksessoarer: "Aksessoarer",
    interior: "Interiør",
    blomster: "Blomster"
};

// ===========================================================
// FIRESTORE – PRODUKTER
// ===========================================================
function loadProductsFromFirestore() {
    onSnapshot(collection(db, "products"), (snapshot) => {
        products = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        loadProducts(currentFilter);
    });
}

// ===========================================================
// RENDER PRODUKTER
// ===========================================================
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

// ===========================================================
// KJØP / WEB3FORMS
// ===========================================================
async function handlePurchase(product) {
    const emailInput = document.getElementById("customerEmail");
    const statusText = document.getElementById("purchaseStatus");
    const buyBtn = document.getElementById("modalBuyBtn");

    const kundensEpost = emailInput ? emailInput.value.trim() : "";

    if (!kundensEpost || !kundensEpost.includes("@")) {
        statusText.innerText = "Skriv inn en gyldig e-post.";
        statusText.style.color = "#e63946";
        statusText.style.display = "block";
        return;
    }

    buyBtn.disabled = true;
    buyBtn.innerText = "Behandler...";
    statusText.style.display = "none";

    const ordreId = Date.now().toString().slice(-6);

    try {
        // 1. Oppdater lager i Firestore
        await updateDoc(doc(db, "products", product.id), {
            stock: increment(-1)
        });

        // 2. Send e-post via Web3Forms
        const response = await fetch("https://api.web3forms.com/submit", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                access_key: "DIN_ACCESS_KEY_HER", // 👈 lim inn din Web3Forms Access Key her
                subject: `Ny bestilling: ${product.name} (#${ordreId})`,
                from_name: "LAGET Nettside",
                replyto: kundensEpost,
                email: kundensEpost,
                botcheck: "",
                // Melding til deg (admin)
                message: `
Ny bestilling mottatt!

Produkt:  ${product.name}
Pris:     ${product.price} kr
Ordre:    #${ordreId}
Kunde:    ${kundensEpost}
                `.trim(),
                // Auto-reply til kunden
                "autoreply": true,
                "autoreply_subject": `Takk for bestillingen din hos LAGET! 🌿`,
                "autoreply_message": `
Hei!

Takk for at du bestilte hos LAGET 🌿

Her er en oppsummering av bestillingen din:
━━━━━━━━━━━━━━━━━━━━━━━━
Produkt:  ${product.name}
Pris:     ${product.price} kr
Ordre:    #${ordreId}
━━━━━━━━━━━━━━━━━━━━━━━━

Vi tar kontakt med deg snart for å avtale henting eller levering.
Har du spørsmål? Svar på denne e-posten.

Med vennlig hilsen,
LAGET – Elevbedrift ved Ås videregående skole
laget.netlify.app
                `.trim()
            })
        });

        const result = await response.json();

        if (result.success) {
            // 3. Suksess
            statusText.innerText = "Takk! Bestillingsbekreftelse er sendt til din e-post. 🎉";
            statusText.style.color = "#517033";
            statusText.style.display = "block";
            emailInput.value = "";

            setTimeout(() => {
                closeModal();
                buyBtn.disabled = false;
                buyBtn.innerText = "Bestill produkt";
                statusText.style.display = "none";
            }, 3000);
        } else {
            throw new Error(result.message || "Web3Forms feil");
        }

    } catch (error) {
        console.error("Feil ved kjøpsprosess:", error);
        statusText.innerText = "Noe gikk galt. Varen er reservert — ta kontakt med oss direkte.";
        statusText.style.color = "#e63946";
        statusText.style.display = "block";
        buyBtn.disabled = false;
        buyBtn.innerText = "Prøv igjen";
    }
}

// ===========================================================
// PRODUKT-MODAL
// ===========================================================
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
    document.getElementById("modalStock").innerHTML =
        `<span class="modal-stock-dot ${stock.dot}"></span> ${stock.label}`;

    const emailInput = document.getElementById("customerEmail");
    const statusText = document.getElementById("purchaseStatus");
    if (emailInput) emailInput.value = "";
    if (statusText) statusText.style.display = "none";

    const buyBtn = document.getElementById("modalBuyBtn");
    buyBtn.innerText = p.stock > 0 ? "Bestill produkt" : "Utsolgt";
    buyBtn.disabled = p.stock <= 0;
    buyBtn.onclick = () => handlePurchase(p);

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

// ===========================================================
// FILTER-TABS
// ===========================================================
document.querySelectorAll(".products-filter-button").forEach(btn => {
    btn.addEventListener("click", () => {
        document.querySelectorAll(".products-filter-button").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        loadProducts(btn.dataset.filter);
    });
});

// ===========================================================
// NAVBAR – SCROLL & HAMBURGER
// ===========================================================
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
    document.body.style.overflow = navLinks.classList.contains("open") ? "hidden" : "";
});

navLinks.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", () => {
        hamburger.classList.remove("open");
        navLinks.classList.remove("open");
        document.body.style.overflow = "";
    });
});

// ===========================================================
// TILBAKE TIL TOPPEN
// ===========================================================
document.getElementById("backToTop").addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
});

// ===========================================================
// FADE-UP ANIMASJON
// ===========================================================
const fadeObserver = new IntersectionObserver((entries) => {
    entries.forEach(e => {
        if (e.isIntersecting) {
            e.target.classList.add("visible");
            fadeObserver.unobserve(e.target);
        }
    });
}, { threshold: 0.1 });

document.querySelectorAll(".fade-up").forEach(el => fadeObserver.observe(el));

// ===========================================================
// GALLERI / SLIDER
// ===========================================================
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
    const slides = sliderTrack.querySelectorAll(".slider-slide");
    const dots   = sliderDots.querySelectorAll(".slider-dot");
    if (slides[currentSlide]) slides[currentSlide].classList.remove("active");
    if (dots[currentSlide])   dots[currentSlide].classList.remove("active");

    currentSlide = (index + galleryImages.length) % galleryImages.length;

    if (slides[currentSlide]) slides[currentSlide].classList.add("active");
    if (dots[currentSlide])   dots[currentSlide].classList.add("active");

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

// ===========================================================
// INIT
// ===========================================================
loadProductsFromFirestore();