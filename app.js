import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { getFirestore, collection, addDoc, onSnapshot, query, where, orderBy } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// REPLACE WITH YOUR FIREBASE CONFIG
const firebaseConfig = {
  apiKey: "AIzaSyB1WNyH2I3qjYxZdmwlBghpVyRgFj19UMs",
  authDomain: "grain-broker-5a319.firebaseapp.com",
  projectId: "grain-broker-5a319",
  storageBucket: "grain-broker-5a319.firebasestorage.app",
  messagingSenderId: "918192159128",
  appId: "1:918192159128:web:9fdb960cbf84e30a0e53ed",
  measurementId: "G-J217BBTFG2"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

let currentUserID = null;
let bookingsData = [];
let companiesData = [];

// --- Auth Functions ---
window.handleSignup = async () => {
    const email = document.getElementById('reg-email').value;
    const pass = document.getElementById('reg-pass').value;
    const name = document.getElementById('reg-name').value;
    try {
        const userCredential = await createUserWithEmailAndPassword(auth, email, pass);
        // Add profile data to firestore if needed
        alert("Account Created!");
    } catch (e) { alert(e.message); }
};

window.handleLogin = async () => {
    const email = document.getElementById('email').value;
    const pass = document.getElementById('pass').value;
    try {
        await signInWithEmailAndPassword(auth, email, pass);
    } catch (e) { alert("Invalid Credentials"); }
};

window.logout = () => signOut(auth);

onAuthStateChanged(auth, (user) => {
    if (user) {
        currentUserID = user.uid;
        document.getElementById('view-auth').style.display = 'none';
        document.getElementById('app-ui').style.display = 'block';
        loadData();
    } else {
        document.getElementById('view-auth').style.display = 'flex';
        document.getElementById('app-ui').style.display = 'none';
    }
});

// --- Navigation ---
window.showView = (viewName) => {
    document.querySelectorAll('.page-content').forEach(v => v.style.display = 'none');
    document.getElementById(`view-${viewName}`).style.display = 'block';
};

// --- Data Operations ---
async function loadData() {
    // Sync Companies
    onSnapshot(collection(db, "companies"), (snap) => {
        companiesData = snap.docs.map(doc => ({id: doc.id, ...doc.data()}));
        renderCompanies();
        updateDropdowns();
    });

    // Sync Bookings
    onSnapshot(query(collection(db, "bookings"), orderBy("timestamp", "desc")), (snap) => {
        bookingsData = snap.docs.map(doc => ({id: doc.id, ...doc.data()}));
        renderBookings();
        calculateAnalytics();
    });
}

window.addCompany = async () => {
    const data = {
        name: document.getElementById('comp-name').value,
        phone: document.getElementById('comp-phone').value,
        client: document.getElementById('comp-client').value,
        state: document.getElementById('comp-state').value,
        userId: currentUserID
    };
    await addDoc(collection(db, "companies"), data);
    alert("Company Added");
};

window.saveBooking = async () => {
    const qty = parseFloat(document.getElementById('book-qty').value);
    const price = parseFloat(document.getElementById('book-price').value);
    const perc = parseFloat(document.getElementById('book-perc').value);
    
    // Logic: Brokerage = (Qty * Price) * (Perc / 100)
    const totalBrokerage = (qty * price) * (perc / 100);

    const booking = {
        grain: document.getElementById('book-grain').value,
        qty: qty,
        price: price,
        perc: perc,
        brokerage: totalBrokerage,
        from: document.getElementById('book-from').value,
        to: document.getElementById('book-to').value,
        timestamp: new Date(),
        userId: currentUserID
    };

    await addDoc(collection(db, "bookings"), booking);
    closeModal();
};

// --- Exports ---
window.exportBookings = () => {
    const ws = XLSX.utils.json_to_sheet(bookingsData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Bookings");
    XLSX.utils.writeFile(wb, "Grain_Bookings.xlsx");
};

window.downloadReport = () => {
    html2canvas(document.getElementById('report-container')).then(canvas => {
        const link = document.createElement('a');
        link.download = 'brokerage-report.png';
        link.href = canvas.toDataURL();
        link.click();
    });
};

// --- Helpers ---
function calculateAnalytics() {
    let totalB = 0;
    let totalQ = 0;
    bookingsData.forEach(b => {
        totalB += b.brokerage;
        totalQ += b.qty;
    });
    document.getElementById('stat-brokerage').innerText = `₹${totalB.toLocaleString('en-IN')}`;
    document.getElementById('stat-qty').innerText = `${totalQ} MT`;
}

function renderBookings() {
    const container = document.getElementById('bookings-list');
    container.innerHTML = bookingsData.map(b => `
        <div class="booking-card">
            <h4>${b.grain} - ${b.qty} MT</h4>
            <div class="meta">
                <span>From: ${b.from}</span>
                <span>To: ${b.to}</span>
            </div>
            <div class="meta" style="margin-top:5px; color: var(--primary); font-weight:bold;">
                <span>Brokerage: ₹${b.brokerage.toFixed(2)}</span>
            </div>
        </div>
    `).join('');
}

// Attach event listeners for buttons
document.getElementById('btn-login').onclick = window.handleLogin;
document.getElementById('btn-signup').onclick = window.handleSignup;
document.getElementById('btn-add-company').onclick = window.addCompany;
document.getElementById('btn-save-booking').onclick = window.saveBooking;

// Modal Controls
window.showBookingModal = () => document.getElementById('modal-booking').style.display = 'flex';
window.closeModal = () => document.getElementById('modal-booking').style.display = 'none';