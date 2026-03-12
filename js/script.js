// ===========================================================
// FIREBASE INIT
// ===========================================================
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import {
    getFirestore,
    collection,
    doc,
    addDoc,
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

async function addProduct(name, price, category, stock, description, imageUrl) {
    try {
        await addDoc(collection(db, "products"), {
            name: name,
            price: Number(price),
            category: category,
            stock: Number(stock),
            description: description,
            imageUrl: imageUrl
        });
        alert("Produktet ble lagt til!");
    } catch (e) {
        console.error("Feil ved legg til:", e);
    }
}

async function deleteProduct(productId) {
    if (confirm("Er du sikker på at du vil slette dette produktet?")) {
        try {
            await deleteDoc(doc(db, "products", productId));
        } catch (e) {
            console.error("Feil ved sletting:", e);
        }
    }
}
// ===========================================================
// PRODUKT-MODAL & KJØP
// ===========================================================
async function handlePurchase(product) {
    const emailInput = document.getElementById("customerEmail");
    const statusText = document.getElementById("purchaseStatus");
    const buyBtn = document.getElementById("modalBuyBtn");
    const kundensEpost = emailInput ? emailInput.value.trim() : "";

    // 1. Sjekk om e-posten er gyldig
    if (!kundensEpost || !kundensEpost.includes("@")) {
        statusText.innerText = "Vennligst skriv inn en gyldig e-post.";
        statusText.style.color = "#e63946"; // En fin rød-farge
        statusText.style.display = "block";
        return;
    }

    // Vis at vi jobber
    buyBtn.disabled = true;
    buyBtn.innerText = "Behandler...";
    statusText.style.display = "none";

    try {
        // 2. Minke lagerbeholdning i Firestore (-1)
        const productRef = doc(db, "products", product.id);
        await updateDoc(productRef, {
            stock: increment(-1)
        });

        // 3. Send e-post via EmailJS
        const templateParams = {
            to_email: kundensEpost,
            product_name: product.name,
            price: product.price
        };

        await emailjs.send("service_q00gteb", "template_f8yehsg", templateParams);

        // 4. Suksess-melding i modalen
        statusText.innerText = "Takk! Bestillingen er sendt til din e-post.";
        statusText.style.color = "#517033"; // Din grønn-farge
        statusText.style.display = "block";
        emailInput.value = ""; 

        // Lukk modalen automatisk etter 2.5 sekunder
        setTimeout(() => {
            closeModal();
            buyBtn.disabled = false;
            buyBtn.innerText = "Bestill produkt";
        }, 2500);

    } catch (error) {
        console.error("Feil ved kjøp:", error);
        statusText.innerText = "Noe gikk galt. Prøv igjen senere.";
        statusText.style.color = "red";
        statusText.style.display = "block";
        buyBtn.disabled = false;
        buyBtn.innerText = "Bestill produkt";
    }
}

function openModal(id) {
    const p = products.find(x => x.id === id);
    if (!p) return;

    const stock = getStockStatus(p.stock);
    const modalImg = document.getElementById("modalImg");
    
    // Tøm bildebeholderen før vi legger inn nytt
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

    // --- KJØP-KNAPP LOGIKK ---
    let buyBtn = document.getElementById("modalBuyBtn");
    if (!buyBtn) {
        buyBtn = document.createElement("button");
        buyBtn.id = "modalBuyBtn";
        buyBtn.className = "btn btn-green";
        buyBtn.style.marginTop = "20px";
        buyBtn.style.width = "100%";
        document.querySelector(".modal-body").appendChild(buyBtn);
    }
    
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
// FILTER-TABS, NAVBAR & ANIMASJON
// ===========================================================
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
    document.body.style.overflow = navLinks.classList.contains("open") ? "hidden" : "";
});

navLinks.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", () => {
        hamburger.classList.remove("open");
        navLinks.classList.remove("open");
        document.body.style.overflow = "";
    });
});

document.getElementById("backToTop").addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
});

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
        <div class="slider-slide ${i === currentSlide ? "active" : ""}" data-index="${i}">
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
    resetAutoplay();
}

function updateSliderPosition() {
    if (sliderTrack) sliderTrack.style.transform = `translateX(-${currentSlide * 100}%)`;
}

function startAutoplay() {
    clearInterval(autoplayTimer);
    autoplayTimer = setInterval(() => goToSlide(currentSlide + 1), 4500);
}

function resetAutoplay() {
    startAutoplay();
}

document.getElementById("sliderPrev")?.addEventListener("click", () => goToSlide(currentSlide - 1));
document.getElementById("sliderNext")?.addEventListener("click", () => goToSlide(currentSlide + 1));

// ===========================================================
// INIT
// ===========================================================
loadProductsFromFirestore();