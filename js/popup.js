import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getFirestore, doc, onSnapshot, updateDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCQOcAuUmI8qIc1V6pCTz2PGUdYfN54B8k",
  authDomain: "lagetnettside.firebaseapp.com",
  projectId: "lagetnettside"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

window.onload = () => {
  const popup = document.getElementById("openSoon");

  const docRef = doc(db, "settings", "main");

  onSnapshot(docRef, (docSnap) => {
    if (docSnap.exists() && docSnap.data().comingSoon) {
      popup.style.display = "block";
    } else {
      popup.style.display = "none";
    }
  });
};

async function turnOn() {
  await updateDoc(doc(db, "settings", "main"), {
    comingSoon: true
  });
}

async function turnOff() {
  await updateDoc(doc(db, "settings", "main"), {
    comingSoon: false
  });
}