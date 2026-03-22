import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import {
    getFirestore, doc, updateDoc, increment, addDoc, collection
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

const categoryLabels = {
    sesong: "Sesong",
    aksessoarer: "Aksessoarer",
    interior: "Interiør",
    blomster: "Blomster"
};

function getCart() {
    try { return JSON.parse(localStorage.getItem("laget_cart")) || []; }
    catch { return []; }
}

function saveCart(cart) {
    localStorage.setItem("laget_cart", JSON.stringify(cart));
}

function updateQty(id, delta) {
    const cart = getCart();
    const item = cart.find(i => i.id === id);
    if (!item) return;
    item.qty = Math.max(1, Math.min(item.qty + delta, item.stock));
    saveCart(cart);
    renderCart();
}

function removeItem(id) {
    saveCart(getCart().filter(i => i.id !== id));
    renderCart();
}

function renderCart() {
    const cart    = getCart();
    const emptyEl = document.getElementById("cartEmpty");
    const gridEl  = document.getElementById("cartGrid");
    const listEl  = document.getElementById("cartItemsList");
    const linesEl = document.getElementById("summaryLines");
    const totalEl = document.getElementById("summaryTotal");

    if (cart.length === 0) {
        emptyEl.style.display = "block";
        gridEl.style.display  = "none";
        return;
    }

    emptyEl.style.display = "none";
    gridEl.style.display  = "grid";

    listEl.innerHTML = cart.map(item => `
        <div class="cart-item">
            <div class="cart-item-img">
                ${item.imageUrl
                    ? `<img src="${item.imageUrl}" alt="${item.name}">`
                    : `<svg viewBox="0 0 24 24" fill="none" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>`
                }
            </div>
            <div class="cart-item-info">
                <div class="cart-item-cat">${categoryLabels[item.category] || item.category}</div>
                <div class="cart-item-name">${item.name}</div>
                <div class="cart-item-price">${item.price * item.qty} kr</div>
            </div>
            <div class="cart-item-right">
                <div class="qty-controls">
                    <button class="qty-btn" data-action="minus" data-id="${item.id}">−</button>
                    <span class="qty-num">${item.qty}</span>
                    <button class="qty-btn" data-action="plus" data-id="${item.id}">+</button>
                </div>
                <button class="remove-btn" data-remove="${item.id}">Fjern</button>
            </div>
        </div>
    `).join("");

    listEl.querySelectorAll(".qty-btn").forEach(btn => {
        btn.addEventListener("click", () =>
            updateQty(btn.dataset.id, btn.dataset.action === "plus" ? 1 : -1)
        );
    });

    listEl.querySelectorAll(".remove-btn").forEach(btn => {
        btn.addEventListener("click", () => removeItem(btn.dataset.remove));
    });

    linesEl.innerHTML = cart.map(item => `
        <div class="summary-line">
            <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:160px;">${item.name} × ${item.qty}</span>
            <span>${item.price * item.qty} kr</span>
        </div>
    `).join("") + '<hr class="summary-divider">';

    const total = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
    totalEl.textContent = `${total} kr`;
}

function showConfirmation(cart, email, ordreId) {
    const total = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
    document.getElementById("cartView").style.display = "none";
    document.getElementById("confirmView").style.display = "block";
    document.body.style.overflow = "hidden";
    document.getElementById("confirmMsg").textContent =
        `Bestillingen din er registrert. En bekreftelse er sendt til ${email} – sjekk søppelpost om du ikke finner den.`;
    document.getElementById("confirmDetails").innerHTML =
        `<div class="confirm-order-id">Ordrenummer #${ordreId}</div>` +
        cart.map(i => `<div class="confirm-row"><span>${i.name} × ${i.qty}</span><span>${i.price * i.qty} kr</span></div>`).join("") +
        `<div class="confirm-row total"><span>Totalt</span><span>${total} kr</span></div>`;
}

document.getElementById("orderBtn").addEventListener("click", async () => {
    const cart     = getCart();
    const email    = document.getElementById("cartEmail").value.trim();
    const statusEl = document.getElementById("orderStatus");
    const btn      = document.getElementById("orderBtn");

    if (!email || !email.includes("@")) {
        statusEl.textContent = "Skriv inn en gyldig e-post.";
        statusEl.style.color = "#e63946";
        statusEl.style.display = "block";
        return;
    }
    if (cart.length === 0) return;

    btn.disabled = true;
    btn.textContent = "Behandler...";
    statusEl.style.display = "none";

    const ordreId = Date.now().toString().slice(-6);
    const total   = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
    const dato    = new Date();

    try {
        // Reduser lager
        await Promise.all(cart.map(i =>
            updateDoc(doc(db, "products", i.id), { stock: increment(-i.qty) })
        ));

        // Lagre ordre i Firestore
        await addDoc(collection(db, "orders"), {
            ordreId,
            email,
            produkter: cart.map(i => ({
                id:     i.id,
                navn:   i.name,
                antall: i.qty,
                pris:   i.price * i.qty
            })),
            totalt: total,
            status: "ny",
            dato:   dato.toISOString(),
            datoVist: dato.toLocaleDateString("no-NO", {
                day: "numeric", month: "long", year: "numeric",
                hour: "2-digit", minute: "2-digit"
            })
        });

        // Send e-post
        await window.emailjs.send("service_q00gteb", "template_bnzv2ok", {
            to_email:     email,
            product_name: cart.map(i => `${i.name} × ${i.qty} — ${i.price * i.qty} kr`).join("\n"),
            price:        `${total} kr totalt`,
            image_url:    cart[0]?.imageUrl || "",
            order_id:     ordreId
        });

        const confirmed = [...cart];
        saveCart([]);
        showConfirmation(confirmed, email, ordreId);

    } catch (err) {
        console.error(err);
        statusEl.textContent = "Noe gikk galt. Ta kontakt med oss direkte.";
        statusEl.style.color = "#e63946";
        statusEl.style.display = "block";
        btn.disabled = false;
        btn.textContent = "Prøv igjen";
    }
});

function showToast(msg) {
    const t = document.getElementById("toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("show");
    setTimeout(() => t.classList.remove("show"), 3000);
}

renderCart();