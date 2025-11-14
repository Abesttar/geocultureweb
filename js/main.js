/* ===============================
   SUPABASE CONFIG
================================= */
const SUPABASE_URL = "https://pihzwzribtpykdgiwoqy.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBpaHp3enJpYnRweWtkZ2l3b3F5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE5OTgxNDIsImV4cCI6MjA3NzU3NDE0Mn0.4IySpA1iRjNqmWfDFGTEiAih1VQaYE4YI-YL7ncLSRY";
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

/* DOM ELEMENTS */
const searchBox = document.getElementById("searchBox");
const categoryFilter = document.getElementById("categoryFilter");
const addStoryBtn = document.getElementById("addStoryBtn");
const closeModal = document.getElementById("closeModal");
const submitStory = document.getElementById("submitStory");

/* ===============================
   MAP SETUP
================================= */
const map = L.map("map", { zoomControl: false }).setView([-6.9175, 107.6191], 7);
L.control.zoom({ position: "bottomright" }).addTo(map);

const street = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png");
const satellite = L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}");
street.addTo(map);

document.getElementById("normalMap").onclick = () => {
    map.removeLayer(satellite);
    street.addTo(map);
};
document.getElementById("satelliteMap").onclick = () => {
    map.removeLayer(street);
    satellite.addTo(map);
};

const markerCluster = L.markerClusterGroup();
map.addLayer(markerCluster);

/* ===============================
   GLOBAL STORAGE
================================= */
let allSites = [];

/* ===============================
   LOAD DATA
================================= */
async function loadSites() {
    const { data, error } = await supabaseClient.from("geostories").select("*");

    if (error) {
        console.error("Load error:", error);
        return;
    }

    allSites = data;
    renderMarkers(allSites);
}
loadSites();

/* ===============================
   RENDER MARKERS
================================= */
function renderMarkers(list) {
    markerCluster.clearLayers();

    list.forEach(s => {
        if (!s.lat || !s.lng) return;

        const marker = L.marker([s.lat, s.lng]);
        marker.bindPopup(`<strong>${s.name}</strong><br>${s.category}<br><br>${s.description}`);
        markerCluster.addLayer(marker);
    });
}

/* ===============================
   FILTERING
================================= */
function applyFilters() {
    const q = searchBox.value.toLowerCase();
    const cat = categoryFilter.value;

    const filtered = allSites.filter(s => {
        const matchText = s.name.toLowerCase().includes(q);
        const matchCat = cat === "all" || s.category === cat;
        return matchText && matchCat;
    });

    renderMarkers(filtered);

    if (filtered.length > 0) {
        map.setView([filtered[0].lat, filtered[0].lng], 12);
    }
}

searchBox.oninput = applyFilters;
categoryFilter.onchange = applyFilters;

/* ===============================
   MODAL
================================= */
addStoryBtn.onclick = () => {
    modal.classList.add("active");
};
closeModal.onclick = () => {
    modal.classList.remove("active");
};

/* ===============================
   ADD STORY TO SUPABASE
================================= */
submitStory.onclick = async () => {
    const name = nameInput.value.trim();
    const category = categoryInput.value;
    const lat = parseFloat(latInput.value);
    const lng = parseFloat(lngInput.value);
    const description = descInput.value.trim();

    if (!name || !category || !lat || !lng) {
        alert("Semua field wajib diisi!");
        return;
    }

    const { error } = await supabaseClient.from("geostories").insert({
        name,
        category,
        description,
        lat,
        lng
    });

    if (error) {
        console.error("Insert error:", error);
        alert("Gagal menyimpan cerita.");
        return;
    }

    modal.classList.remove("active");
    loadSites();
};
