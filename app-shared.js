const firebaseConfig = {
    apiKey: "AIzaSyDEiwmlQ1sY49AK5vosIYs_GBR_x-Q7VqY",
    authDomain: "rsdsidawangiedelwais.firebaseapp.com",
    databaseURL: "https://rsdsidawangiedelwais-default-rtdb.firebaseio.com",
    projectId: "rsdsidawangiedelwais",
    storageBucket: "rsdsidawangiedelwais.firebasestorage.app",
    messagingSenderId: "630911540003",
    appId: "1:630911540003:web:b430c9f2c1c124ace40a96"
};

firebase.initializeApp(firebaseConfig);
const database = firebase.database();

function cekLoginHalaman() {
    let user = localStorage.getItem('loggedInUser');
    if (!user) {
        user = 'Petugas';
        localStorage.setItem('isLoggedIn', 'true');
        localStorage.setItem('loggedInUser', user);
    }
    const elUser = document.getElementById('loggedInUser');
    if (elUser) elUser.textContent = user;
}

function handleLogout() {
    localStorage.removeItem('isLoggedIn');
    localStorage.removeItem('loggedInUser');
    window.location.href = 'halamanutama.html';
}

function initFilterPeriode() {
    const tanggalSekarang = new Date();
    const bulanRealtime = tanggalSekarang.getMonth() + 1;
    const tahunRealtime = tanggalSekarang.getFullYear();

    const savedMode = localStorage.getItem('edelweis_filterMode') || 'bulan';
    const savedBulan = localStorage.getItem('edelweis_filterBulan') || bulanRealtime;
    const savedTahun = localStorage.getItem('edelweis_filterTahun') || tahunRealtime;
    const savedTriwulan = localStorage.getItem('edelweis_filterTriwulan') || Math.ceil(bulanRealtime / 3);
    const today = tanggalSekarang.toISOString().split('T')[0];
    const savedTglAwal = localStorage.getItem('edelweis_filterTglAwal') || today;
    const savedTglAkhir = localStorage.getItem('edelweis_filterTglAkhir') || today;

    const selectTahun = document.getElementById('filterTahun');
    if (selectTahun) {
        let tahunAda = false;
        for (let i = 0; i < selectTahun.options.length; i++) {
            if (selectTahun.options[i].value == savedTahun) {
                tahunAda = true;
                break;
            }
        }
        if (!tahunAda) {
            const opt = document.createElement('option');
            opt.value = savedTahun;
            opt.textContent = savedTahun;
            selectTahun.insertBefore(opt, selectTahun.firstChild);
        }
        selectTahun.value = savedTahun;
    }

    if (document.getElementById('filterMode')) document.getElementById('filterMode').value = savedMode;
    if (document.getElementById('filterBulan')) document.getElementById('filterBulan').value = savedBulan;
    if (document.getElementById('filterTriwulan')) document.getElementById('filterTriwulan').value = savedTriwulan;
    if (document.getElementById('filterTglAwal')) document.getElementById('filterTglAwal').value = savedTglAwal;
    if (document.getElementById('filterTglAkhir')) document.getElementById('filterTglAkhir').value = savedTglAkhir;

    terapkanTampilanModeFilter();
}

function simpanFilterKeStorage() {
    if (document.getElementById('filterMode')) localStorage.setItem('edelweis_filterMode', document.getElementById('filterMode').value);
    if (document.getElementById('filterBulan')) localStorage.setItem('edelweis_filterBulan', document.getElementById('filterBulan').value);
    if (document.getElementById('filterTahun')) localStorage.setItem('edelweis_filterTahun', document.getElementById('filterTahun').value);
    if (document.getElementById('filterTriwulan')) localStorage.setItem('edelweis_filterTriwulan', document.getElementById('filterTriwulan').value);
    if (document.getElementById('filterTglAwal')) localStorage.setItem('edelweis_filterTglAwal', document.getElementById('filterTglAwal').value);
    if (document.getElementById('filterTglAkhir')) localStorage.setItem('edelweis_filterTglAkhir', document.getElementById('filterTglAkhir').value);
}

function terapkanTampilanModeFilter() {
    const mode = document.getElementById('filterMode').value;
    const wrapBulan = document.getElementById('wrapperFilterBulan');
    const wrapTriwulan = document.getElementById('wrapperFilterTriwulan');
    const wrapCustom = document.getElementById('wrapperFilterCustom');
    const badgeMode = document.getElementById('badgeModeFilter');

    wrapBulan.style.display = 'none';
    wrapTriwulan.style.display = 'none';
    wrapCustom.style.display = 'none';
    badgeMode.classList.remove('custom-mode', 'triwulan-mode');

    if (mode === 'bulan') {
        wrapBulan.style.display = 'flex';
        document.getElementById('filterBulan').style.display = '';
        badgeMode.textContent = '🗓️ Mode Bulanan';
    } else if (mode === 'triwulan') {
        wrapTriwulan.style.display = 'flex';
        wrapBulan.style.display = 'flex';
        document.getElementById('filterBulan').style.display = 'none';
        badgeMode.textContent = '📆 Mode Triwulan';
        badgeMode.classList.add('triwulan-mode');
    } else {
        wrapCustom.style.display = 'flex';
        document.getElementById('filterBulan').style.display = '';
        badgeMode.textContent = '⏱️ Mode Rentang Tanggal';
        badgeMode.classList.add('custom-mode');
    }
}

function gantiModeFilter() {
    terapkanTampilanModeFilter();
    simpanFilterKeStorage();
    if (typeof updateDataBulan === 'function') updateDataBulan();
}

function getRentangPeriodeAktif() {
    simpanFilterKeStorage();
    const mode = document.getElementById('filterMode').value;
    const tahunSelect = document.getElementById('filterTahun');
    const tahunVal = parseInt(tahunSelect.value) || 2026;
    let teksPeriode = '';
    let awalFilter, akhirFilter;

    if (mode === 'bulan') {
        const bulanSelect = document.getElementById('filterBulan');
        const bulanVal = parseInt(bulanSelect.value);
        teksPeriode = bulanSelect.options[bulanSelect.selectedIndex].text + ' ' + tahunVal;
        awalFilter = new Date(tahunVal, bulanVal - 1, 1);
        akhirFilter = new Date(tahunVal, bulanVal, 0);
    } else if (mode === 'triwulan') {
        const twSelect = document.getElementById('filterTriwulan');
        const twVal = parseInt(twSelect.value) || 1;
        const bulanAwalIdx = (twVal - 1) * 3;
        const bulanAkhirIdx = bulanAwalIdx + 2;
        const romawi = ['I', 'II', 'III', 'IV'][twVal - 1] || twVal;
        teksPeriode = `Triwulan ${romawi} ${tahunVal}`;
        awalFilter = new Date(tahunVal, bulanAwalIdx, 1);
        akhirFilter = new Date(tahunVal, bulanAkhirIdx + 1, 0);
    } else {
        const tglAwalVal = document.getElementById('filterTglAwal').value;
        const tglAkhirVal = document.getElementById('filterTglAkhir').value;
        const pAwal = tglAwalVal.split('-');
        const pAkhir = tglAkhirVal.split('-');
        awalFilter = new Date(pAwal[0], pAwal[1] - 1, pAwal[2]);
        akhirFilter = new Date(pAkhir[0], pAkhir[1] - 1, pAkhir[2]);
        teksPeriode = `${pAwal[2]}/${pAwal[1]}/${pAwal[0]} - ${pAkhir[2]}/${pAkhir[1]}/${pAkhir[0]}`;
    }
    return { mode, tahunVal, teksPeriode, awalFilter, akhirFilter };
}
```[cite: 1]

### Langkah setelah menyalin kode ini
1. Ganti seluruh isi `app-shared.js` di VS Code atau GitHub dengan kode di atas[cite: 1].
2. Pastikan `index.html` di *repository* tetap mengarah ke `halamanutama.html` (huruf kecil semua)[cite: 3, 4].
3. Tunggu sekitar 1–2 menit hingga proses *deploy* GitHub Pages selesai, lalu buka `[https://rspdwian.github.io/Edelwais-RSDSidawangi/](https://rspdwian.github.io/Edelwais-RSDSidawangi/)` dan tekan `Ctrl + F5`.

Setelah `app-shared.js` diperbarui, apakah halaman utama langsung terbuka stabil tanpa bolak-balik lagi?