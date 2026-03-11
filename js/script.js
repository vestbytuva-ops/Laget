// ===========================================================
// PRODUKTDATA
// Lokal array som brukes inntil Firebase kobles til.
// TODO Firebase: Erstatt med onSnapshot() fra Firestore-collection "products"
// ===========================================================
let products = [
    {
        id: 1,
        name: "Tørkede blomsterbuketter",
        category: "blomster",
        price: 149,
        stock: 8,
        description: "Vakre buketter av tørkede blomster i naturlige farger. Perfekt som gave eller til dekorasjon i hjemmet. Hver bukett er unik og håndplukket.",
        imageUrl: ""
    },
    {
        id: 2,
        name: "Strikket pannebånd",
        category: "aksessoarer",
        price: 129,
        stock: 12,
        description: "Mykt og varmt pannebånd i ull, strikket for hånd. Finnes i flere naturlige farger. Perfekt for kalde dager.",
        imageUrl: ""
    },
    {
        id: 3,
        name: "Bivokslys (3-pk)",
        category: "interior",
        price: 99,
        stock: 15,
        description: "Håndstøpte lys av ren bivoks med en naturlig, varm honningduft. Brenner lenger enn vanlige lys og er helt naturlige.",
        imageUrl: ""
    },
    {
        id: 4,
        name: "Makramé veggdekor",
        category: "interior",
        price: 249,
        stock: 3,
        description: "Vakker veggdekorasjon i makramé-teknikk, knyttet for hånd med naturlig bomullstråd. Et unikt kunstverk til hjemmet ditt.",
        imageUrl: ""
    },
    {
        id: 5,
        name: "Julepynt i tre",
        category: "sesong",
        price: 79,
        stock: 0,
        description: "Håndskårne juledekorasjoner i bjørk. Sett med 6 ulike figurer — stjerne, hjerte, juletre, reinsdyr, engel og snøkrystall.",
        imageUrl: ""
    },
    {
        id: 6,
        name: "Tøypose med trykk",
        category: "aksessoarer",
        price: 69,
        stock: 20,
        description: "Miljøvennlig handlenett i økologisk bomull med vårt eget håndtrykte design. Erstatt plastposen med stil!",
        imageUrl: ""
    },
    {
        id: 7,
        name: "Pressede blomster i ramme",
        category: "blomster",
        price: 189,
        stock: 5,
        description: "Kunstferdig arrangerte pressede blomster i en enkel treramme. Hvert bilde er unikt laget med lokale blomster.",
        imageUrl: ""
    },
    {
        id: 8,
        name: "Påskepynt – eggekrans",
        category: "sesong",
        price: 119,
        stock: 2,
        description: "Håndlaget krans med dekorerte egg og tørkede blomster. Perfekt vårdekorasjon til døren eller veggen.",
        imageUrl: ""
    }
];

let nextId = 9;
let editingId = null;
let adminImageBase64 = "";

// ===========================================================
// KATEGORINAVN
// ===========================================================
const categoryLabels = {
    sesong: "Sesong",
    aksessoarer: "Aksessoarer",
    interior: "Interiør",
    blomster: "Blomster"
};

// ===========================================================
// HJELPEFUNKSJONER
// ===========================================================
function getStockStatus(stock) {
    if (stock <= 0) return { label: "Utsolgt", cls: "out-of-stock", dot: "black" };
    if (stock <= 4) return { label: "Få igjen", cls: "low-stock", dot: "yellow" };
    return { label: "På lager", cls: "in-stock", dot: "green" };
}

function showToast(message) {
    const t = document.getElementById("toast");
    t.textContent = message;
    t.classList.add("show");
    setTimeout(() => t.classList.remove("show"), 2600);
}

// ===========================================================
// RENDER PRODUKTER
// ===========================================================
function renderProducts(filter) {
    if (filter === undefined) filter = "alle";
    const grid = document.getElementById("productsGrid");
    const filtered = filter === "alle" ? products : products.filter(p => p.category === filter);

    if (filtered.length === 0) {
        grid.innerHTML = '<p style="text-align:center;color:#5a5455;grid-column:1/-1;padding:40px 0;">Ingen produkter i denne kategorien ennå.</p>';
        return;
    }

    grid.innerHTML = filtered.map(p => {
        const stock = getStockStatus(p.stock);
        const imgHtml = p.imageUrl
            ? '<img src="' + p.imageUrl + '" alt="' + p.name + '">'
            : '<div class="placeholder-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg></div>';

        return '<div class="product-card" data-id="' + p.id + '">' +
            '<div class="product-card-img">' +
                imgHtml +
                '<span class="stock-badge ' + stock.cls + '">' + stock.label + '</span>' +
            '</div>' +
            '<div class="product-card-body">' +
                '<span class="product-category">' + (categoryLabels[p.category] || p.category) + '</span>' +
                '<h3>' + p.name + '</h3>' +
                '<p class="product-desc">' + p.description + '</p>' +
                '<span class="product-price">' + p.price + ' kr</span>' +
            '</div>' +
        '</div>';
    }).join("");

    // Klikk-handler for produktkort -> åpne modal
    document.querySelectorAll(".product-card").forEach(function(card) {
        card.addEventListener("click", function() {
            var id = parseInt(this.getAttribute("data-id"));
            openModal(id);
        });
    });
}

// ===========================================================
// PRODUKT-MODAL
// ===========================================================
function openModal(id) {
    var p = products.find(function(x) { return x.id === id; });
    if (!p) return;

    var stock = getStockStatus(p.stock);
    var modalImg = document.getElementById("modalImg");
    var closeBtn = modalImg.querySelector(".modal-close");

    // Fjern alt innhold unntatt lukke-knappen
    while (modalImg.firstChild) modalImg.removeChild(modalImg.firstChild);
    modalImg.appendChild(closeBtn);

    if (p.imageUrl) {
        var img = document.createElement("img");
        img.src = p.imageUrl;
        img.alt = p.name;
        modalImg.insertBefore(img, closeBtn);
    } else {
        var placeholder = document.createElement("div");
        placeholder.className = "placeholder-icon";
        placeholder.innerHTML = '<svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>';
        modalImg.insertBefore(placeholder, closeBtn);
    }

    document.getElementById("modalCategory").textContent = categoryLabels[p.category] || p.category;
    document.getElementById("modalName").textContent = p.name;
    document.getElementById("modalPrice").textContent = p.price + " kr";
    document.getElementById("modalDesc").textContent = p.description;
    document.getElementById("modalStock").innerHTML =
        '<span class="modal-stock-dot ' + stock.dot + '"></span>' + stock.label;

    document.getElementById("modalOverlay").classList.add("open");
    document.body.style.overflow = "hidden";
}

function closeModal() {
    document.getElementById("modalOverlay").classList.remove("open");
    document.body.style.overflow = "";
}

document.getElementById("modalClose").addEventListener("click", closeModal);
document.getElementById("modalOverlay").addEventListener("click", function(e) {
    if (e.target === this) closeModal();
});

// ===========================================================
// FILTRERING
// ===========================================================
document.getElementById("filterTabs").addEventListener("click", function(e) {
    if (!e.target.classList.contains("filter-tab")) return;
    document.querySelectorAll(".filter-tab").forEach(function(b) { b.classList.remove("active"); });
    e.target.classList.add("active");
    renderProducts(e.target.getAttribute("data-filter"));
});

// ===========================================================
// NAVIGASJON – NAV-LENKER SOM FILTRERER
// ===========================================================
document.querySelectorAll(".nav-links a[href='#produkter']").forEach(function(link) {
    link.addEventListener("click", function(e) {
        e.preventDefault();
        var cat = this.textContent.trim().toLowerCase();
        // Map norsk navn til filterverdier
        var catMap = { "sesong": "sesong", "aksessoarer": "aksessoarer", "interiør": "interior", "blomster": "blomster" };
        var filterVal = catMap[cat] || "alle";

        // Oppdater aktive tabs
        document.querySelectorAll(".filter-tab").forEach(function(b) {
            b.classList.toggle("active", b.getAttribute("data-filter") === filterVal);
        });
        renderProducts(filterVal);

        document.getElementById("produkter").scrollIntoView({ behavior: "smooth" });
        // Lukk mobilmeny
        document.getElementById("navLinks").classList.remove("open");
        document.getElementById("hamburger").classList.remove("open");
    });
});

// ===== SMOOTH SCROLL FOR ANDRE LENKER =====
document.querySelectorAll('a[href^="#"]:not([href="#produkter"])').forEach(function(anchor) {
    anchor.addEventListener("click", function(e) {
        e.preventDefault();
        var target = document.querySelector(this.getAttribute("href"));
        if (target) {
            target.scrollIntoView({ behavior: "smooth", block: "start" });
            document.getElementById("navLinks").classList.remove("open");
            document.getElementById("hamburger").classList.remove("open");
        }
    });
});

// ===========================================================
// NAVBAR SCROLL-EFFEKT
// ===========================================================
window.addEventListener("scroll", function() {
    document.getElementById("navbar").classList.toggle("scrolled", window.scrollY > 30);
    document.getElementById("backToTop").classList.toggle("visible", window.scrollY > 500);
});

// ===========================================================
// HAMBURGER-MENY
// ===========================================================
document.getElementById("hamburger").addEventListener("click", function() {
    document.getElementById("navLinks").classList.toggle("open");
    this.classList.toggle("open");
});

// ===========================================================
// TILBAKE TIL TOPPEN
// ===========================================================
document.getElementById("backToTop").addEventListener("click", function() {
    window.scrollTo({ top: 0, behavior: "smooth" });
});

// ===========================================================
// SCROLL-ANIMASJONER
// ===========================================================
var fadeObserver = new IntersectionObserver(function(entries) {
    entries.forEach(function(entry) {
        if (entry.isIntersecting) entry.target.classList.add("visible");
    });
}, { threshold: 0.1 });

document.querySelectorAll(".fade-up").forEach(function(el) { fadeObserver.observe(el); });

// ===========================================================
// ADMIN PANEL
// Åpnes med Ctrl + Shift + A
// ===========================================================
document.addEventListener("keydown", function(e) {
    if (e.ctrlKey && e.shiftKey && e.key === "A") {
        e.preventDefault();
        openAdmin();
    }
});

function openAdmin() {
    resetAdminForm();
    renderAdminProducts();
    document.getElementById("adminOverlay").classList.add("open");
    document.body.style.overflow = "hidden";
}

function closeAdmin() {
    document.getElementById("adminOverlay").classList.remove("open");
    document.body.style.overflow = "";
    resetAdminForm();
}

function resetAdminForm() {
    editingId = null;
    adminImageBase64 = "";
    document.getElementById("adminFormTitle").textContent = "Legg til produkt";
    document.getElementById("adminName").value = "";
    document.getElementById("adminCategory").value = "sesong";
    document.getElementById("adminPrice").value = "";
    document.getElementById("adminStock").value = "";
    document.getElementById("adminDesc").value = "";
    document.getElementById("imageUploadText").textContent = "Klikk eller dra et bilde hit";
    // Fjern evt. preview
    var area = document.getElementById("imageUploadArea");
    var existingPreview = area.querySelector(".preview-thumb");
    if (existingPreview) existingPreview.remove();
    // Fjern editing-markering
    document.querySelectorAll(".admin-product-item").forEach(function(el) { el.classList.remove("editing"); });
}

// ===== Bilde-opplasting (base64) =====
document.getElementById("adminImage").addEventListener("change", function(e) {
    var file = e.target.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function(ev) {
        adminImageBase64 = ev.target.result;
        // Vis preview
        var area = document.getElementById("imageUploadArea");
        var existingPreview = area.querySelector(".preview-thumb");
        if (existingPreview) existingPreview.remove();
        var img = document.createElement("img");
        img.src = adminImageBase64;
        img.className = "preview-thumb";
        area.insertBefore(img, area.firstChild);
        document.getElementById("imageUploadText").textContent = file.name;
    };
    reader.readAsDataURL(file);
});

// ===== Lagre produkt =====
document.getElementById("adminSave").addEventListener("click", function() {
    var name = document.getElementById("adminName").value.trim();
    var category = document.getElementById("adminCategory").value;
    var price = parseInt(document.getElementById("adminPrice").value);
    var stock = parseInt(document.getElementById("adminStock").value);
    var description = document.getElementById("adminDesc").value.trim();

    if (!name || isNaN(price) || isNaN(stock)) {
        showToast("Fyll ut alle obligatoriske felt");
        return;
    }

    if (editingId !== null) {
        // Rediger eksisterende produkt
        var idx = products.findIndex(function(p) { return p.id === editingId; });
        if (idx > -1) {
            products[idx].name = name;
            products[idx].category = category;
            products[idx].price = price;
            products[idx].stock = stock;
            products[idx].description = description;
            if (adminImageBase64) products[idx].imageUrl = adminImageBase64;
            // TODO Firebase: updateDoc(doc(db, "products", editingId), { name, category, price, stock, description, imageUrl })
        }
        showToast("Produkt oppdatert!");
    } else {
        // Legg til nytt produkt
        var newProduct = {
            id: nextId++,
            name: name,
            category: category,
            price: price,
            stock: stock,
            description: description,
            imageUrl: adminImageBase64
        };
        products.push(newProduct);
        // TODO Firebase: setDoc(doc(db, "products", newProduct.id.toString()), newProduct)
        showToast("Produkt lagt til!");
    }

    // Oppdater visning
    var activeFilter = document.querySelector(".filter-tab.active");
    renderProducts(activeFilter ? activeFilter.getAttribute("data-filter") : "alle");
    renderAdminProducts();
    resetAdminForm();
});

// ===== Avbryt =====
document.getElementById("adminCancel").addEventListener("click", resetAdminForm);

// ===== Lukk admin =====
document.getElementById("adminClose").addEventListener("click", closeAdmin);
document.getElementById("adminOverlay").addEventListener("click", function(e) {
    if (e.target === this) closeAdmin();
});

// ===== Render admin-produktliste =====
function renderAdminProducts() {
    var list = document.getElementById("adminProductList");
    list.innerHTML = products.map(function(p) {
        var thumbHtml = p.imageUrl
            ? '<img src="' + p.imageUrl + '" alt="' + p.name + '">'
            : '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#b0a79b" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>';

        return '<div class="admin-product-item" data-id="' + p.id + '">' +
            '<div class="admin-product-thumb">' + thumbHtml + '</div>' +
            '<div class="admin-product-info">' +
                '<h4>' + p.name + '</h4>' +
                '<span>' + (categoryLabels[p.category] || p.category) + ' · ' + p.price + ' kr · Lager: ' + p.stock + '</span>' +
            '</div>' +
            '<button class="admin-delete-btn" data-delete="' + p.id + '" title="Slett">' +
                '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>' +
            '</button>' +
        '</div>';
    }).join("");

    // Rediger-klikk
    document.querySelectorAll(".admin-product-item").forEach(function(item) {
        item.addEventListener("click", function(e) {
            // Ikke rediger hvis slett ble klikket
            if (e.target.closest(".admin-delete-btn")) return;
            var id = parseInt(this.getAttribute("data-id"));
            editProduct(id);
            // Marker aktiv
            document.querySelectorAll(".admin-product-item").forEach(function(el) { el.classList.remove("editing"); });
            this.classList.add("editing");
        });
    });

    // Slett-klikk
    document.querySelectorAll(".admin-delete-btn").forEach(function(btn) {
        btn.addEventListener("click", function(e) {
            e.stopPropagation();
            var id = parseInt(this.getAttribute("data-delete"));
            var p = products.find(function(x) { return x.id === id; });
            if (p && confirm('Er du sikker på at du vil slette "' + p.name + '"?')) {
                products = products.filter(function(x) { return x.id !== id; });
                // TODO Firebase: deleteDoc(doc(db, "products", id.toString()))
                showToast("Produkt slettet");
                var activeFilter = document.querySelector(".filter-tab.active");
                renderProducts(activeFilter ? activeFilter.getAttribute("data-filter") : "alle");
                renderAdminProducts();
                if (editingId === id) resetAdminForm();
            }
        });
    });
}

// ===== Fyll skjema for redigering =====
function editProduct(id) {
    var p = products.find(function(x) { return x.id === id; });
    if (!p) return;
    editingId = id;
    document.getElementById("adminFormTitle").textContent = "Rediger: " + p.name;
    document.getElementById("adminName").value = p.name;
    document.getElementById("adminCategory").value = p.category;
    document.getElementById("adminPrice").value = p.price;
    document.getElementById("adminStock").value = p.stock;
    document.getElementById("adminDesc").value = p.description;
    adminImageBase64 = p.imageUrl || "";

    var area = document.getElementById("imageUploadArea");
    var existingPreview = area.querySelector(".preview-thumb");
    if (existingPreview) existingPreview.remove();

    if (p.imageUrl) {
        var img = document.createElement("img");
        img.src = p.imageUrl;
        img.className = "preview-thumb";
        area.insertBefore(img, area.firstChild);
        document.getElementById("imageUploadText").textContent = "Bilde lastet inn";
    } else {
        document.getElementById("imageUploadText").textContent = "Klikk eller dra et bilde hit";
    }
}

// ===========================================================
// INIT
// ===========================================================
renderProducts();