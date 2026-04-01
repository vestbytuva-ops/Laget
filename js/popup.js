import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getFirestore, doc, onSnapshot } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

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

const openSoonEl = document.getElementById("openSoon");

// Sjekk status i sanntid
onSnapshot(doc(db, "settings", "storeStatus"), (doc) => {
    if (doc.exists() && doc.data().isOpenSoon === true) {
        openSoonEl.style.display = "flex"; // Bruk flex for sentrering
        document.body.style.overflow = "hidden"; // Hindre scrolling
    } else {
        openSoonEl.style.display = "none";
        document.body.style.overflow = "auto";
    }
});