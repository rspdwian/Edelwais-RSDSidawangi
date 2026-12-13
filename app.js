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

let barisSedangDiedit = null;
const KAPASITAS_TT = 32;
let isInitialLoadDone = false;
let bagianMutuAktif = 'bagianMutuAwal';
let subMutuAktif = 'subMutuData';
let subMutuAkhirAktif = 'subAkhirRencana';

let chartBayarInstance = null;
let chartDiagnosaInstance = null;
let chartTrenInstance = null;
let chartMutuInstances = {};

let dataBayarTerakhir = { bpjs: 0, umum: 0, jpkm: 0, lain: 0 };
let dataDiagnosaTerakhir = {};

const daftarIndikatorNasional = [
    {
        id: 'N1',
        nama: 'Kepatuhan Identifikasi Pasien',
        tipe: 'kepatuhan',
        warna: '#3b82f6',
        target: 100,
        definisi: 'Persentase pasien rawat inap yang teridentifikasi dengan benar menggunakan minimal 2 identitas (Nama Lengkap & Tanggal Lahir / No RM) sebelum tindakan/pemberian obat.',
        numDesc: 'Jumlah pasien yang teridentifikasi secara benar sesuai standar',
        denumDesc: 'Jumlah seluruh pasien yang mendapatkan tindakan/prosedur/obat',
        sumber: 'Checklist observasi harian & rekam medis',
        instrumen: 'Form Observasi Identifikasi Pasien'
    },
    {
        id: 'N2',
        nama: 'Kepatuhan Hand Higiene',
        tipe: 'kepatuhan',
        warna: '#10b981',
        target: 85,
        definisi: 'Persentase peluang kebersihan tangan yang dilakukan sesuai 5 momen WHO oleh petugas kesehatan di Ruang Edelweis.',
        numDesc: 'Jumlah peluang kebersihan tangan yang dilakukan sesuai 5 momen',
        denumDesc: 'Jumlah total peluang kebersihan tangan yang terobservasi',
        sumber: 'Observasi langsung 5 momen hand hygiene',
        instrumen: 'Lembar Audit Hand Hygiene WHO'
    },
    {
        id: 'N3',
        nama: 'Teridentifikasinya Kejadian Dekubitus',
        tipe: 'kejadian',
        warna: '#f59e0b',
        target: 0,
        definisi: 'Kejadian luka tekan (decubitus / pressure injury) yang muncul selama masa perawatan di Ruang Edelweis.',
        numDesc: 'Jumlah pasien yang mengalami kejadian dekubitus baru selama dirawat',
        denumDesc: 'Jumlah total pasien berisiko / pasien yang dirawat pada periode observasi',
        sumber: 'Pengkajian kulit harian & laporan insiden keselamatan pasien',
        instrumen: 'Form Skrining Risiko Dekubitus & Laporan Insiden'
    },
    {
        id: 'N4',
        nama: 'Kesalahan Pemberian Obat',
        tipe: 'kejadian',
        warna: '#ef4444',
        target: 0,
        definisi: 'Insiden kesalahan pemberian obat (tidak tepat pasien, obat, dosis, rute, atau waktu) pada pasien rawat inap.',
        numDesc: 'Jumlah kejadian kesalahan pemberian obat yang teridentifikasi',
        denumDesc: 'Jumlah total pasien yang mendapatkan terapi obat pada periode observasi',
        sumber: 'Laporan insiden & monitoring pemberian obat harian',
        instrumen: 'Form Pelaporan Insiden Keselamatan Pasien (IKP)'
    },
    {
        id: 'N5',
        nama: 'Kepatuhan Upaya Pencegahan Risiko Pasien Jatuh',
        tipe: 'kepatuhan',
        warna: '#8b5cf6',
        target: 100,
        definisi: 'Persentase pasien berisiko jatuh yang mendapatkan intervensi pencegahan jatuh sesuai standar secara konsisten.',
        numDesc: 'Jumlah pasien berisiko jatuh yang mendapat seluruh upaya pencegahan jatuh',
        denumDesc: 'Jumlah total pasien yang teridentifikasi berisiko jatuh',
        sumber: 'Asesmen risiko jatuh (Humpty Dumpty / Morse) & ceklis harian',
        instrumen: 'Lembar Monitoring Pencegahan Risiko Jatuh'
    },
    {
        id: 'N6',
        nama: 'Kepuasan Pasien',
        tipe: 'kepatuhan',
        warna: '#14b8a6',
        target: 76.61,
        definisi: 'Tingkat kepuasan pasien/keluarga terhadap pelayanan keperawatan dan fasilitas di Ruang Edelweis.',
        numDesc: 'Jumlah pasien/responden yang menyatakan puas terhadap layanan',
        denumDesc: 'Jumlah total pasien/responden yang mengisi survei atau terdata',
        sumber: 'Rekap survei kepuasan pasien & evaluasi layanan harian',
        instrumen: 'Kuesioner / Rekap Kepuasan Pasien'
    }
];

const daftarIndikatorUnit = [
    {
        id: 'U1',
        nama: 'Kejadian Pulang Paksa',
        tipe: 'kejadian',
        warna: '#f97316',
        target: 5,
        definisi: 'Pasien rawat inap yang pulang atas permintaan sendiri (APS) sebelum dinyatakan pulang oleh dokter penanggung jawab.',
        numDesc: 'Jumlah pasien keluar dengan status Pulang Paksa / APS',
        denumDesc: 'Jumlah total pasien yang dirawat / keluar pada periode tersebut',
        sumber: 'Buku register pasien & rekap status keluar Ruang Edelweis',
        instrumen: 'Data Pasien Ruang Edelweis'
    }
];

const daftarIndikatorPrioritas = [
    {
        id: 'P1',
        nama: 'Kepatuhan Identifikasi Pasien',
        tipe: 'kepatuhan',
        warna: '#6366f1',
        target: 100,
        definisi: 'Indikator prioritas rumah sakit terkait ketepatan identifikasi pasien sebelum tindakan invasif, transfusi, dan pemberian obat.',
        numDesc: 'Jumlah pasien teridentifikasi tepat sesuai standar prioritas',
        denumDesc: 'Jumlah total pasien yang menjalani prosedur/tindakan prioritas',
        sumber: 'Audit mutu prioritas & rekam medis pasien',
        instrumen: 'Checklist Mutu Prioritas Identifikasi'
    },
    {
        id: 'P2',
        nama: 'Meningkatkan Komunikasi Efektif dengan Metode SBAR dan TBAK yang Ditandatangani oleh Dokter 1x24 Jam',
        tipe: 'kepatuhan',
        warna: '#0284c7',
        target: 100,
        definisi: 'Pelaporan kondisi pasien melalui metode SBAR dan instruksi lisan TBAK yang terverifikasi tanda tangan dokter dalam waktu <= 24 jam.',
        numDesc: 'Jumlah pelaporan SBAR/TBAK yang diverifikasi tanda tangan dokter <= 24 jam',
        denumDesc: 'Jumlah total pelaporan SBAR/TBAK yang tercatat',
        sumber: 'Catatan perkembangan pasien terintegrasi (CPPT) & buku operan',
        instrumen: 'Form Audit SBAR & TBAK 1x24 Jam'
    },
    {
        id: 'P3',
        nama: 'Kepatuhan Upaya Resiko Pasien Jatuh',
        tipe: 'kepatuhan',
        warna: '#ec4899',
        target: 100,
        definisi: 'Kepatuhan pelaksanaan protokol pencegahan jatuh pada pasien rawat inap prioritas sesuai tingkat risiko.',
        numDesc: 'Jumlah pasien risiko jatuh yang mendapat tindakan pencegahan lengkap',
        denumDesc: 'Jumlah total pasien risiko jatuh yang terdata',
        sumber: 'Lembar asesmen & intervensi jatuh harian',
        instrumen: 'Form Audit Pencegahan Jatuh Prioritas'
    }
];

const semuaIndikatorMutu = [
    ...daftarIndikatorNasional,
    ...daftarIndikatorUnit,
    ...daftarIndikatorPrioritas
];

const daftarPerawatPIC = [
    ["Ida Yuyun Yuningsih, S.Kep.Ners", "Turini, S.Kep.Ns"],
    ["Nurwulan Ika, A.Md.Kep", "Saeful Munawar, S.Kep.Ners"],
    ["Ceceh Adam, A.Md.Kep", "Sri Widaningsih, A.Md.Kep"],
    ["Fuji Firmansyah, A.Md.Kep", "Dwian Sidik Nugraha, A.Md.Kep"],
    ["Alkarim, A.Md.Kep", "Khabibatul Maula, A.Md.Kep"],
    ["Wulan Sondari, A.Md.Kep", "Iis Aisyah, A.Md.Kep"]
];

window.onload = function() {
    const isLogged = localStorage.getItem('isLoggedIn');
    const user = localStorage.getItem('loggedInUser');

    if (isLogged === 'true' && user) {
        const elUser = document.getElementById('loggedInUser');
        if (elUser) elUser.textContent = user;
        const authApp = document.getElementById('authApp');
        if (authApp) authApp.style.display = 'none';
        const mainApp = document.getElementById('mainApp');
        if (mainApp) {
            mainApp.style.display = 'block';
            setTimeout(() => mainApp.classList.add('show'), 50);
        }
    } else {
        const authApp = document.getElementById('authApp');
        if (authApp) authApp.style.display = 'flex';
        const mainApp = document.getElementById('mainApp');
        if (mainApp) mainApp.style.display = 'none';
    }

    const tanggalSekarang = new Date();
    const bulanRealtime = tanggalSekarang.getMonth() + 1;
    const tahunRealtime = tanggalSekarang.getFullYear();

    const filterBulan = document.getElementById('filterBulan');
    if (filterBulan) filterBulan.value = bulanRealtime;

    const filterTriwulan = document.getElementById('filterTriwulan');
    if (filterTriwulan) filterTriwulan.value = Math.ceil(bulanRealtime / 3);

    const selectTahun = document.getElementById('filterTahun');
    if (selectTahun) {
        let tahunAda = Array.from(selectTahun.options).some(o => o.value == tahunRealtime);
        if (!tahunAda) {
            const opt = document.createElement('option');
            opt.value = tahunRealtime;
            opt.textContent = tahunRealtime;
            selectTahun.insertBefore(opt, selectTahun.firstChild);
        }
        selectTahun.value = tahunRealtime;
    }

    const selProfTahun = document.getElementById('profilPeriodeTahun');
    if (selProfTahun) {
        let adaProfThn = Array.from(selProfTahun.options).some(o => o.value == tahunRealtime);
        if (!adaProfThn) {
            const optP = document.createElement('option');
            optP.value = tahunRealtime;
            optP.textContent = tahunRealtime;
            selProfTahun.insertBefore(optP, selProfTahun.firstChild);
        }
        selProfTahun.value = tahunRealtime;
    }

    const selProfBulan = document.getElementById('profilPeriodeBulan');
    if (selProfBulan) selProfBulan.value = bulanRealtime;

    const today = tanggalSekarang.toISOString().split('T')[0];
    const tglAwal = document.getElementById('filterTglAwal');
    const tglAkhir = document.getElementById('filterTglAkhir');
    if (tglAwal) tglAwal.value = today;
    if (tglAkhir) tglAkhir.value = today;

    inisialisasiKontrolMutuAkhir();
    inisialisasiTabelMutuHarian();
    muatDataPasienDariFirebase();
};

function pindahHalaman(tujuan) {
    window.location.href = tujuan;
}

function switchBagianMutu(bagianId, btn) {
    bagianMutuAktif = bagianId;
    document.querySelectorAll('.mutu-section-panel, .mutu-bagian-panel').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.mutu-main-tab, .mutu-bagian-btn').forEach(b => b.classList.remove('active'));

    const target = document.getElementById(bagianId);
    if (target) target.classList.add('active');
    if (btn) btn.classList.add('active');

    hitungTotalMutuHarian();
}

function switchSubMenuMutu(subKey, btn) {
    const mapId = {
        data: 'subMutuData',
        grafik: 'subMutuGrafik',
        kesimpulan: 'subMutuKesimpulan'
    };
    const subId = mapId[subKey] || subKey;
    subMutuAktif = subId;

    document.querySelectorAll('#bagianMutuAwal .mutu-sub-panel, #bagianMutuAwal .mutu-subpage').forEach(sec => sec.classList.remove('active'));
    document.querySelectorAll('#bagianMutuAwal .mutu-sub-tab, #bagianMutuAwal .mutu-subnav-btn').forEach(b => b.classList.remove('active'));

    const target = document.getElementById(subId);
    if (target) target.classList.add('active');
    if (btn) btn.classList.add('active');

    if (subId === 'subMutuGrafik' || subId === 'subMutuKesimpulan') {
        setTimeout(() => {
            hitungTotalMutuHarian();
        }, 60);
    } else {
        hitungTotalMutuHarian();
    }
}

function switchSubMenuMutuAkhir(subKey, btn) {
    const mapId = {
        rencana: 'subAkhirRencana',
        profil: 'subAkhirProfil',
        rawdata: 'subAkhirRawdata',
        agregasi: 'subAkhirAgregasi',
        runchart: 'subAkhirRunchart',
        analisa: 'subAkhirAnalisa',
        grafikakhir: 'subAkhirGrafikakhir'
    };
    const subId = mapId[subKey] || subKey;
    subMutuAkhirAktif = subId;

    document.querySelectorAll('#bagianMutuAkhir .mutu-sub-panel, #bagianMutuAkhir .mutu-subpage').forEach(sec => sec.classList.remove('active'));
    document.querySelectorAll('#bagianMutuAkhir .mutu-sub-tab, #bagianMutuAkhir .mutu-subnav-btn').forEach(b => b.classList.remove('active'));

    const target = document.getElementById(subId);
    if (target) target.classList.add('active');
    if (btn) btn.classList.add('active');

    setTimeout(() => {
        renderMutuAkhirSemua();
    }, 60);
}

function inisialisasiKontrolMutuAkhir() {
    const selRaw = document.getElementById('filterIndikatorRawData');
    const selRun = document.getElementById('pilihIndikatorRunChart') || document.getElementById('runchartIndikatorSelect');
    const selAgregasi = document.getElementById('pilihIndikatorAgregasiAkhir') || document.getElementById('agregasiIndikatorSelect');

    if (selRaw) {
        semuaIndikatorMutu.forEach(ind => {
            const sudahAda = Array.from(selRaw.options).some(o => o.value === ind.id);
            if (!sudahAda) {
                const opt = document.createElement('option');
                opt.value = ind.id;
                opt.textContent = `${ind.id} - ${ind.nama}`;
                selRaw.appendChild(opt);
            }
        });
        if (!selRaw.value) selRaw.value = 'U1';
    }

    if (selAgregasi && selAgregasi.options.length === 0) {
        semuaIndikatorMutu.forEach(ind => {
            const opt = document.createElement('option');
            opt.value = ind.id;
            opt.textContent = `${ind.id} - ${ind.nama}`;
            selAgregasi.appendChild(opt);
        });
        if (semuaIndikatorMutu.some(x => x.id === 'U1')) selAgregasi.value = 'U1';
    }

    if (selRun && selRun.options.length === 0) {
        semuaIndikatorMutu.forEach(ind => {
            const opt = document.createElement('option');
            opt.value = ind.id;
            opt.textContent = `${ind.id} - ${ind.nama}`;
            selRun.appendChild(opt);
        });
    }
}

function getKeyPeriodeMutuAkhir() {
    const { bulanVal, tahunVal } = getPeriodeMutuAktif();
    return `${tahunVal}_Bulan_${bulanVal}`;
}

function ambilDataHarianIndikator(ind) {
    const { bulanVal, tahunVal } = getPeriodeMutuAktif();
    const jmlHari = new Date(tahunVal, bulanVal, 0).getDate();
    const isKejadian = ind.tipe === 'kejadian';

    const harian = [];
    let sumNum = 0;
    let sumDenum = 0;

    for (let d = 1; d <= jmlHari; d++) {
        const inpNum = document.getElementById(`mutu-${ind.id}-${d}-NUM`);
        const inpDen = document.getElementById(`mutu-${ind.id}-${d}-DENUM`);
        const vNum = parseFloat(inpNum ? inpNum.value : 0) || 0;
        const vDen = parseFloat(inpDen ? inpDen.value : 0) || 0;

        sumNum += vNum;
        sumDenum += vDen;

        let pct = 0;
        if (vDen > 0) {
            if (isKejadian) {
                const kej = vNum > vDen ? vDen : vNum;
                pct = parseFloat((((vDen - kej) / vDen) * 100).toFixed(2));
            } else {
                pct = parseFloat(((vNum / vDen) * 100).toFixed(2));
            }
        } else if (isKejadian) {
            pct = 100;
        }

        const tglStr = `${String(d).padStart(2, '0')}/${String(bulanVal).padStart(2, '0')}/${tahunVal}`;
        harian.push({
            hari: d,
            tanggal: tglStr,
            num: vNum,
            denum: vDen,
            pct
        });
    }

    const totalPct = hitungPersenIndikator(ind, sumNum, sumDenum);
    return {
        id: ind.id,
        nama: ind.nama,
        tipe: ind.tipe,
        warna: ind.warna,
        target: ind.target,
        harian,
        sumNum,
        sumDenum,
        totalPct
    };
}

const daftarPerawatRencana = [
    "Sinem, S.Kep.Ners",
    "Ida Yuyun Yuningsih, S.Kep.Ners",
    "Ratna Wati, A.Md.Kep",
    "Tuti Herlina, S.Kep",
    "Turini, S.Kep.Ns",
    "Nurwulan Ika, A.Md.Kep",
    "Wulan Sondari, A.Md.Kep",
    "Ceceh Adam, A.Md.Kep",
    "Sri Widaningsih, A.Md.Kep",
    "Saeful Munawar, S.Kep.Ners",
    "Dwian Sidik Nugraha, A.Md.Kep",
    "Iis Aisyah, A.Md.Kep",
    "Khabibatul Maula, A.Md.Kep",
    "Fuji Firmansyah, A.Md.Kep",
    "Alkarim, A.Md.Kep"
];

let rekapTahunanRencanaCache = {};
let tokenRencanaTahunan = 0;

function dapatkanDaftarPerawatLengkap() {
    const sumberList = [...daftarPerawatRencana];
    const dl = document.getElementById('listOpsiPJ');
    if (dl) {
        dl.querySelectorAll('option').forEach(o => {
            const v = (o.value || '').trim();
            if (v && !sumberList.includes(v)) sumberList.push(v);
        });
    }
    return sumberList;
}

function inisialisasiDropdownFormRencana() {
    const selInd = document.getElementById('rencanaJudulIndikator');
    if (selInd && selInd.options.length === 0) {
        semuaIndikatorMutu.forEach(ind => {
            const opt = document.createElement('option');
            opt.value = ind.id;
            opt.textContent = `${ind.id} - ${ind.nama}`;
            selInd.appendChild(opt);
        });
        if (semuaIndikatorMutu.some(x => x.id === 'U1')) selInd.value = 'U1';
    }

    const selStaf = document.getElementById('rencanaStafPengumpul');
    if (selStaf && selStaf.options.length === 0) {
        const sumberList = dapatkanDaftarPerawatLengkap();
        sumberList.forEach(nama => {
            const opt = document.createElement('option');
            opt.value = nama;
            opt.textContent = nama;
            selStaf.appendChild(opt);
        });
        if (sumberList.includes('Nurwulan Ika, A.Md.Kep')) {
            selStaf.value = 'Nurwulan Ika, A.Md.Kep';
        }
    }
}

function inisialisasiFormProfilIndikator() {
    const selJudul = document.getElementById('profilJudulIndikator') || document.getElementById('profilIndikatorSelect');
    if (selJudul && selJudul.options.length === 0) {
        semuaIndikatorMutu.forEach(ind => {
            const opt = document.createElement('option');
            opt.value = ind.id;
            opt.textContent = `${ind.id} - ${ind.nama}`;
            selJudul.appendChild(opt);
        });
        const defaultU1 = semuaIndikatorMutu.find(x => x.id === 'U1');
        selJudul.value = defaultU1 ? 'U1' : (semuaIndikatorMutu[0] ? semuaIndikatorMutu[0].id : '');
    }

    const selPJ = document.getElementById('profilPenanggungJawab');
    if (selPJ && selPJ.options.length === 0) {
        const listPerawat = dapatkanDaftarPerawatLengkap();
        listPerawat.forEach(nama => {
            const opt = document.createElement('option');
            opt.value = nama;
            opt.textContent = nama;
            selPJ.appendChild(opt);
        });
        if (listPerawat.includes('Dwian Sidik Nugraha, A.Md.Kep')) {
            selPJ.value = 'Dwian Sidik Nugraha, A.Md.Kep';
        }
    }

    const { bulanVal, tahunVal } = getPeriodeMutuAktif();
    const selBln = document.getElementById('profilPeriodeBulan');
    const selThn = document.getElementById('profilPeriodeTahun');
    if (selBln && !selBln.getAttribute('data-user-changed')) selBln.value = bulanVal;
    if (selThn && !selThn.getAttribute('data-user-changed')) selThn.value = tahunVal;
}

function setValIfExists(id, val) {
    const el = document.getElementById(id);
    if (el) el.value = val;
}

function resetNilaiDefaultProfilIndikator(kodeInd) {
    const indObj = semuaIndikatorMutu.find(x => x.id === kodeInd) || semuaIndikatorMutu[0];
    const { bulanVal, tahunVal } = getPeriodeMutuAktif();

    document.querySelectorAll('.profil-dimensi-cb').forEach(cb => {
        cb.checked = false;
    });

    setValIfExists('profilDasarPemikiran', '');
    setValIfExists('profilTujuan', '');
    setValIfExists('profilDefinisiOperasional', indObj ? indObj.definisi : '');
    setValIfExists('profilDefinisi', indObj ? indObj.definisi : '');
    setValIfExists('profilJudul', indObj ? indObj.nama : '');
    setValIfExists('profilTarget', indObj ? indObj.target : 85);
    setValIfExists('profilTipeIndikator', '');
    setValIfExists('profilUkuranIndikator', '');
    setValIfExists('profilNumerator', indObj ? indObj.numDesc : '');
    setValIfExists('profilDenominator', indObj ? indObj.denumDesc : '');
    setValIfExists('profilTargetPencapaian', '≤ 5%');
    setValIfExists('profilKriteriaInklusi', '');
    setValIfExists('profilKriteriaEksklusi', '');
    setValIfExists('profilFormula', 'Jumlah Pasien Pulan dalam 1 Bulan / jumlah seluruh pasien yang di rawat dalam 1 Bulan X 100');
    setValIfExists('profilSumberData', indObj ? indObj.sumber : 'Data dan Rekam Medis');
    setValIfExists('profilFrekuensiPengumpulan', '');

    const selBln = document.getElementById('profilPeriodeBulan');
    const selThn = document.getElementById('profilPeriodeTahun');
    if (selBln) selBln.value = bulanVal;
    if (selThn) selThn.value = tahunVal;

    setValIfExists('profilPeriodeAnalisa1', '1. Analisis dilakukan setiap triwulan/tahunan');
    setValIfExists('profilPeriodeAnalisa2', '2. Pelaporan dilakukan setiap bulan/ triwulan/tahunan');
    setValIfExists('profilMetodePengumpulan', 'Tabel, run chart atau grafik');
    setValIfExists('profilSampel', '');
    setValIfExists('profilRencanaAnalisis', '');
    setValIfExists('profilInstrumenPengambilan', indObj ? indObj.instrumen : 'Instrumen pasien pulang paksa');

    const selPJ = document.getElementById('profilPenanggungJawab');
    if (selPJ && selPJ.options.length > 0) {
        selPJ.selectedIndex = 0;
    }
}

function terapkanDataProfilKeForm(data, kodeInd) {
    resetNilaiDefaultProfilIndikator(kodeInd);
    if (!data) return;

    if (Array.isArray(data.dimensiMutu)) {
        document.querySelectorAll('.profil-dimensi-cb').forEach(cb => {
            cb.checked = data.dimensiMutu.includes(cb.value);
        });
    }

    if (data.judulIndikator !== undefined) setValIfExists('profilJudul', data.judulIndikator);
    if (data.dasarPemikiran !== undefined) setValIfExists('profilDasarPemikiran', data.dasarPemikiran);
    if (data.tujuan !== undefined) setValIfExists('profilTujuan', data.tujuan);
    if (data.definisiOperasional !== undefined) {
        setValIfExists('profilDefinisiOperasional', data.definisiOperasional);
        setValIfExists('profilDefinisi', data.definisiOperasional);
    }
    if (data.tipeIndikator !== undefined) setValIfExists('profilTipeIndikator', data.tipeIndikator);
    if (data.ukuranIndikator !== undefined) setValIfExists('profilUkuranIndikator', data.ukuranIndikator);
    if (data.numerator !== undefined) setValIfExists('profilNumerator', data.numerator);
    if (data.denominator !== undefined) setValIfExists('profilDenominator', data.denominator);
    if (data.targetPencapaian !== undefined) {
        setValIfExists('profilTargetPencapaian', data.targetPencapaian);
        const numTarget = parseFloat(String(data.targetPencapaian).replace(/[^0-9.]/g, ''));
        if (!isNaN(numTarget)) setValIfExists('profilTarget', numTarget);
    }
    if (data.kriteriaInklusi !== undefined) setValIfExists('profilKriteriaInklusi', data.kriteriaInklusi);
    if (data.kriteriaEksklusi !== undefined) setValIfExists('profilKriteriaEksklusi', data.kriteriaEksklusi);
    if (data.formula !== undefined) setValIfExists('profilFormula', data.formula);
    if (data.sumberData !== undefined) setValIfExists('profilSumberData', data.sumberData);
    if (data.frekuensiPengumpulan !== undefined) setValIfExists('profilFrekuensiPengumpulan', data.frekuensiPengumpulan);

    const selBln = document.getElementById('profilPeriodeBulan');
    const selThn = document.getElementById('profilPeriodeTahun');
    if (selBln && data.periodeBulan) selBln.value = data.periodeBulan;
    if (selThn && data.periodeTahun) selThn.value = data.periodeTahun;

    if (data.periodeAnalisa1 !== undefined) setValIfExists('profilPeriodeAnalisa1', data.periodeAnalisa1);
    if (data.periodeAnalisa2 !== undefined) setValIfExists('profilPeriodeAnalisa2', data.periodeAnalisa2);
    if (data.metodePengumpulan !== undefined) setValIfExists('profilMetodePengumpulan', data.metodePengumpulan);
    if (data.sampel !== undefined) setValIfExists('profilSampel', data.sampel);
    if (data.rencanaAnalisis !== undefined) setValIfExists('profilRencanaAnalisis', data.rencanaAnalisis);
    if (data.instrumenPengambilan !== undefined) setValIfExists('profilInstrumenPengambilan', data.instrumenPengambilan);

    const selPJ = document.getElementById('profilPenanggungJawab');
    if (selPJ && data.penanggungJawab) {
        const adaOpsi = Array.from(selPJ.options).some(o => o.value === data.penanggungJawab);
        if (!adaOpsi) {
            const optBaru = document.createElement('option');
            optBaru.value = data.penanggungJawab;
            optBaru.textContent = data.penanggungJawab;
            selPJ.appendChild(optBaru);
        }
        selPJ.value = data.penanggungJawab;
    }
}

function muatProfilIndikator(fromStorage = false) {
    inisialisasiFormProfilIndikator();
    const selJudul = document.getElementById('profilJudulIndikator') || document.getElementById('profilIndikatorSelect');
    const kodeInd = selJudul ? (selJudul.value || 'U1') : 'U1';
    const { bulanVal, tahunVal } = getPeriodeMutuAktif();
    const keySave = `${tahunVal}_${bulanVal}_${kodeInd}`;

    let lokalMap = {};
    try {
        lokalMap = JSON.parse(localStorage.getItem('profilIndikatorEdelweis') || '{}');
    } catch (e) {
        lokalMap = {};
    }

    terapkanDataProfilKeForm(lokalMap[keySave] || null, kodeInd);

    if (!fromStorage) {
        database.ref(`mutuAkhirProfilIndikator/${keySave}`).once('value', (snap) => {
            const remoteVal = snap.val();
            if (remoteVal) {
                lokalMap[keySave] = remoteVal;
                try {
                    localStorage.setItem('profilIndikatorEdelweis', JSON.stringify(lokalMap));
                } catch (e) {}
                terapkanDataProfilKeForm(remoteVal, kodeInd);
            }
        });
    }
}

function muatProfilIndikatorDariPenyimpanan() {
    muatProfilIndikator(false);
}

function onGantiJudulProfilIndikator() {
    muatProfilIndikatorDariPenyimpanan();
}

function simpanProfilIndikatorForm(tampilkanAlert = false) {
    const selJudul = document.getElementById('profilJudulIndikator') || document.getElementById('profilIndikatorSelect');
    const kodeInd = selJudul ? (selJudul.value || 'U1') : 'U1';
    const indObj = semuaIndikatorMutu.find(x => x.id === kodeInd) || semuaIndikatorMutu[0];
    const { bulanVal, tahunVal } = getPeriodeMutuAktif();
    const keySave = `${tahunVal}_${bulanVal}_${kodeInd}`;

    const dimensiTerpilih = Array.from(document.querySelectorAll('.profil-dimensi-cb:checked')).map(cb => cb.value);
    const selBln = document.getElementById('profilPeriodeBulan');
    const selThn = document.getElementById('profilPeriodeTahun');

    const getV = (id, fallback = '') => {
        const el = document.getElementById(id);
        return el ? el.value : fallback;
    };

    const judulCustom = getV('profilJudul', indObj ? indObj.nama : '');
    const targetCustom = getV('profilTargetPencapaian', getV('profilTarget', '≤ 5%'));
    const defCustom = getV('profilDefinisiOperasional', getV('profilDefinisi', ''));

    const payload = {
        kodeIndikator: kodeInd,
        judulIndikator: judulCustom,
        dasarPemikiran: getV('profilDasarPemikiran'),
        dimensiMutu: dimensiTerpilih,
        tujuan: getV('profilTujuan'),
        definisiOperasional: defCustom,
        tipeIndikator: getV('profilTipeIndikator'),
        ukuranIndikator: getV('profilUkuranIndikator'),
        numerator: getV('profilNumerator'),
        denominator: getV('profilDenominator'),
        targetPencapaian: targetCustom,
        kriteriaInklusi: getV('profilKriteriaInklusi'),
        kriteriaEksklusi: getV('profilKriteriaEksklusi'),
        formula: getV('profilFormula'),
        sumberData: getV('profilSumberData'),
        frekuensiPengumpulan: getV('profilFrekuensiPengumpulan'),
        periodePengumpulan: '1 bulan',
        periodeBulan: selBln ? selBln.value : String(bulanVal),
        periodeTahun: selThn ? selThn.value : String(tahunVal),
        periodeAnalisa1: getV('profilPeriodeAnalisa1'),
        periodeAnalisa2: getV('profilPeriodeAnalisa2'),
        metodePengumpulan: getV('profilMetodePengumpulan'),
        sampel: getV('profilSampel'),
        rencanaAnalisis: getV('profilRencanaAnalisis'),
        instrumenPengambilan: getV('profilInstrumenPengambilan'),
        penanggungJawab: getV('profilPenanggungJawab'),
        diperbaruiPada: new Date().toISOString()
    };

    let lokalMap = {};
    try {
        lokalMap = JSON.parse(localStorage.getItem('profilIndikatorEdelweis') || '{}');
    } catch (e) {
        lokalMap = {};
    }
    lokalMap[keySave] = payload;
    try {
        localStorage.setItem('profilIndikatorEdelweis', JSON.stringify(lokalMap));
    } catch (e) {}

    database.ref(`mutuAkhirProfilIndikator/${keySave}`).set(payload).then(() => {
        if (tampilkanAlert) {
            alert(`Profil Indikator (${kodeInd} - ${payload.judulIndikator}) berhasil disimpan!`);
        }
    }).catch(() => {
        if (tampilkanAlert) {
            alert(`Profil Indikator (${kodeInd}) tersimpan secara lokal!`);
        }
    });
}

function simpanProfilIndikator() {
    simpanProfilIndikatorForm(true);
}
function perbaruiTampilanElemenAgregasiRencana() {
    const selInd = document.getElementById('rencanaJudulIndikator');
    const elNum = document.getElementById('rencanaElemenNum');
    const elDenum = document.getElementById('rencanaElemenDenum');
    if (!selInd || !elNum || !elDenum) return;

    const kodeInd = selInd.value || (semuaIndikatorMutu[0] ? semuaIndikatorMutu[0].id : 'N1');
    const indObj = semuaIndikatorMutu.find(x => x.id === kodeInd) || semuaIndikatorMutu[0];
    const tahunVal = parseInt((document.getElementById('filterTahun') || {}).value) || 2026;
    const dataInd = rekapTahunanRencanaCache[kodeInd] || { sumNum: 0, sumDenum: 0 };

    elNum.textContent = `${dataInd.sumNum} — ${indObj.numDesc} (Total 1 Tahun ${tahunVal}: ${dataInd.sumNum})`;
    elDenum.textContent = `${dataInd.sumDenum} — ${indObj.denumDesc} (Total 1 Tahun ${tahunVal}: ${dataInd.sumDenum})`;
}

function onGantiIndikatorRencanaData() {
    perbaruiTampilanElemenAgregasiRencana();
    muatIsianFormRencanaDariFirebase();
}

function muatIsianFormRencanaDariFirebase() {
    const selInd = document.getElementById('rencanaJudulIndikator');
    const kodeInd = selInd ? (selInd.value || 'U1') : 'U1';
    const tahunVal = parseInt((document.getElementById('filterTahun') || {}).value) || 2026;
    const keySave = `${tahunVal}_${kodeInd}`;

    database.ref(`mutuAkhirRencanaForm/${keySave}`).once('value', (snap) => {
        const val = snap.val() || {};

        for (let i = 1; i <= 10; i++) {
            const ytEl = document.getElementById(`rencanaYT_${i}`);
            if (ytEl) ytEl.value = val[`yt_${i}`] || 'Ya';
        }

        const elSampel = document.getElementById('rencanaBesarSampel');
        const elForm = document.getElementById('rencanaFormPengumpulan');
        const elFrek = document.getElementById('rencanaFrekuensi');
        const elEntri = document.getElementById('rencanaProsesEntri');
        const elMetode = document.getElementById('rencanaMetodeValidasi');
        const elStaf = document.getElementById('rencanaStafPengumpul');
        const elUji = document.getElementById('rencanaUjiCoba');

        if (elSampel) elSampel.value = val.besarSampel !== undefined ? val.besarSampel : '';
        if (elForm) elForm.value = val.formPengumpulan !== undefined ? val.formPengumpulan : '';
        if (elFrek) elFrek.value = val.frekuensi !== undefined ? val.frekuensi : '';
        if (elEntri) elEntri.value = val.prosesEntri !== undefined ? val.prosesEntri : '';
        if (elMetode) elMetode.value = val.metodeValidasi || 'KPK / MCA';
        if (elStaf && val.stafPengumpul) elStaf.value = val.stafPengumpul;
        if (elUji) elUji.value = val.ujiCoba || 'Tidak';
    });
}

function renderRencanaDanProfilAkhir() {
    inisialisasiDropdownFormRencana();
    muatProfilIndikatorDariPenyimpanan();

    const tahunVal = parseInt((document.getElementById('filterTahun') || {}).value) || 2026;
    const currentToken = ++tokenRencanaTahunan;

    ambilRekapTahunanDariFirebase(tahunVal).then((tahunan) => {
        if (currentToken !== tokenRencanaTahunan) return;
        const mapBaru = {};
        [...tahunan.nasional, ...tahunan.unit, ...tahunan.prioritas].forEach(item => {
            mapBaru[item.id] = item;
        });
        rekapTahunanRencanaCache = mapBaru;
        perbaruiTampilanElemenAgregasiRencana();
    });

    muatIsianFormRencanaDariFirebase();
}

function simpanRencanaPengumpulanData(tampilkanAlert = false) {
    const selInd = document.getElementById('rencanaJudulIndikator');
    const kodeInd = selInd ? (selInd.value || 'U1') : 'U1';
    const indObj = semuaIndikatorMutu.find(x => x.id === kodeInd) || semuaIndikatorMutu[0];
    const tahunVal = parseInt((document.getElementById('filterTahun') || {}).value) || 2026;
    const keySave = `${tahunVal}_${kodeInd}`;

    const payload = {
        kodeIndikator: kodeInd,
        judulIndikator: indObj ? indObj.nama : '',
        sumberData: 'Pasien',
        besarSampel: (document.getElementById('rencanaBesarSampel') || {}).value || '',
        formPengumpulan: (document.getElementById('rencanaFormPengumpulan') || {}).value || '',
        frekuensi: (document.getElementById('rencanaFrekuensi') || {}).value || '',
        prosesEntri: (document.getElementById('rencanaProsesEntri') || {}).value || '',
        metodeValidasi: (document.getElementById('rencanaMetodeValidasi') || {}).value || 'KPK / MCA',
        stafPengumpul: (document.getElementById('rencanaStafPengumpul') || {}).value || '',
        ujiCoba: (document.getElementById('rencanaUjiCoba') || {}).value || 'Tidak',
        diperbaruiPada: new Date().toISOString()
    };

    for (let i = 1; i <= 10; i++) {
        const ytEl = document.getElementById(`rencanaYT_${i}`);
        payload[`yt_${i}`] = ytEl ? ytEl.value : 'Ya';
    }

    database.ref(`mutuAkhirRencanaForm/${keySave}`).set(payload).then(() => {
        if (tampilkanAlert) {
            alert(`Form Rencana Pengumpulan Data untuk ${kodeInd} (${tahunVal}) berhasil disimpan ke Firebase!`);
        }
    });
}

function simpanRencanaMutu() {
    simpanRencanaPengumpulanData(true);
}

function formatNamaInisialRaw(namaLengkap) {
    if (!namaLengkap) return '-';
    const bersih = String(namaLengkap).replace(/⚠️.*$/, '').trim();
    const sapaanMatch = bersih.match(/^(An\.?|Tn\.?|Ny\.?|Nn\.?|By\.?|Sdr\.?)\s+/i);
    let prefix = 'An.';
    let sisaNama = bersih;

    if (sapaanMatch) {
        const rawPrefix = sapaanMatch[1].replace(/\.$/, '');
        prefix = rawPrefix.charAt(0).toUpperCase() + rawPrefix.slice(1).toLowerCase() + '.';
        sisaNama = bersih.slice(sapaanMatch[0].length).trim();
    }

    const hurufMatch = sisaNama.match(/[A-Za-z]/);
    const inisial = hurufMatch ? hurufMatch[0].toUpperCase() + '.' : '-';
    return `${prefix} ${inisial}`;
}

function parseTanggalDMY(tglStr) {
    if (!tglStr || tglStr === '-') return null;
    const parts = String(tglStr).trim().split('/');
    if (parts.length !== 3) return null;
    const d = new Date(parseInt(parts[2], 10), parseInt(parts[1], 10) - 1, parseInt(parts[0], 10));
    return isNaN(d.getTime()) ? null : d;
}

function renderRawDanAgregasiAkhir(semuaData) {
    const tbodyRaw = document.getElementById('tbodyRawDataMutuAkhir') || document.getElementById('rawDataTableBody');
    const filterRawSel = document.getElementById('filterIndikatorRawData') || document.getElementById('rawIndikatorSelect');
    const kodeFilter = filterRawSel ? filterRawSel.value : 'U1';
    const lblPeriodeEl = document.getElementById('lblPeriodeMutu');
    const teksPeriode = lblPeriodeEl ? lblPeriodeEl.textContent : 'Periode Aktif';

    if (tbodyRaw) {
        if (kodeFilter !== 'ALL' && kodeFilter !== 'U1') {
            const rowsRaw = [];
            semuaData.forEach(item => {
                if (item.id !== kodeFilter) return;
                item.harian.forEach(h => {
                    rowsRaw.push({
                        nama: item.id,
                        no: item.nama,
                        tgl: h.tanggal,
                        pp: item.tipe === 'kejadian' ? h.num : '',
                        tdk: item.tipe === 'kejadian' ? Math.max(0, h.denum - h.num) : h.num,
                        jml: h.denum,
                        ruangan: 'Edelweis',
                        dokter: '-'
                    });
                });
            });

            if (rowsRaw.length === 0) {
                tbodyRaw.innerHTML = `<tr><td colspan="8">Tidak ada RAW data untuk indikator ini</td></tr>`;
            } else {
                const totPP = rowsRaw.reduce((s, r) => s + (parseFloat(r.pp) || 0), 0);
                const totTdk = rowsRaw.reduce((s, r) => s + (parseFloat(r.tdk) || 0), 0);
                const totJml = rowsRaw.reduce((s, r) => s + (parseFloat(r.jml) || 0), 0);
                tbodyRaw.innerHTML = rowsRaw.map(r => `
                    <tr>
                        <td><strong>${r.nama}</strong></td>
                        <td class="nowrap">${r.no}</td>
                        <td class="nowrap">${r.tgl}</td>
                        <td>${r.pp === '' ? '' : r.pp}</td>
                        <td>${r.tdk}</td>
                        <td>${r.jml}</td>
                        <td>${r.ruangan}</td>
                        <td style="text-align: left;">${r.dokter}</td>
                    </tr>
                `).join('') + `
                    <tr style="font-weight: 800; background-color: #f8fafc;">
                        <td colspan="3" style="text-align: right;">Total</td>
                        <td>${totPP}</td>
                        <td>${totTdk}</td>
                        <td>${totJml}</td>
                        <td colspan="2"></td>
                    </tr>
                `;
            }
        } else {
            const { bulanVal, tahunVal } = getPeriodeMutuAktif();
            const jmlHari = new Date(tahunVal, bulanVal, 0).getDate();

            const listPasien = [];
            document.querySelectorAll('#tabelPasienBody tr').forEach(row => {
                listPasien.push({
                    nama: row.cells[1] ? row.cells[1].textContent.replace(/⚠️.*$/, '').trim() : '-',
                    rm: row.cells[2] ? row.cells[2].textContent.trim() : '-',
                    tglMasuk: row.cells[5] ? row.cells[5].textContent.trim() : '-',
                    dokter: row.getAttribute('data-dokter') || (row.cells[8] ? row.cells[8].textContent.trim() : '-'),
                    tglKeluar: row.cells[9] ? row.cells[9].textContent.trim() : '-',
                    statusKeluar: row.cells[10] ? row.cells[10].textContent.trim() : '-'
                });
            });

            const rowsRaw = [];
            let totalPulangPaksa = 0;
            let totalTidak = 0;
            let totalJumlahPasien = 0;

            for (let d = 1; d <= jmlHari; d++) {
                const tglTarget = new Date(tahunVal, bulanVal - 1, d);
                const tglStr = `${String(d).padStart(2, '0')}/${String(bulanVal).padStart(2, '0')}/${tahunVal}`;

                const pasienHariIni = listPasien.filter(p => {
                    const tMasuk = parseTanggalDMY(p.tglMasuk);
                    if (!tMasuk) return false;
                    const tKeluar = parseTanggalDMY(p.tglKeluar);
                    return tMasuk <= tglTarget && (tKeluar === null || tKeluar >= tglTarget);
                });

                const adaKejadianPulangPaksaHariIni = pasienHariIni.some(p => {
                    const tKeluar = parseTanggalDMY(p.tglKeluar);
                    return tKeluar !== null &&
                        tKeluar.getTime() === tglTarget.getTime() &&
                        String(p.statusKeluar).trim() === 'Pulang Paksa';
                });

                if (adaKejadianPulangPaksaHariIni) {
                    pasienHariIni.forEach(p => {
                        const tKeluar = parseTanggalDMY(p.tglKeluar);
                        const isPulangPaksa = tKeluar !== null &&
                            tKeluar.getTime() === tglTarget.getTime() &&
                            String(p.statusKeluar).trim() === 'Pulang Paksa';

                        const valPP = isPulangPaksa ? 1 : '';
                        const valTdk = isPulangPaksa ? '' : 1;
                        const valJml = 1;

                        if (isPulangPaksa) totalPulangPaksa += 1;
                        else totalTidak += 1;
                        totalJumlahPasien += valJml;

                        rowsRaw.push({
                            namaInisial: formatNamaInisialRaw(p.nama),
                            noRM: p.rm,
                            tgl: tglStr,
                            valPP,
                            valTdk,
                            valJml,
                            ruangan: 'Edelweis',
                            dokter: p.dokter || '-'
                        });
                    });
                }
            }

            if (rowsRaw.length === 0) {
                tbodyRaw.innerHTML = `<tr><td colspan="8">Tidak ada kejadian Pulang Paksa pada periode ${teksPeriode}</td></tr>`;
            } else {
                tbodyRaw.innerHTML = rowsRaw.map(r => `
                    <tr>
                        <td style="font-weight: 600;">${r.namaInisial}</td>
                        <td class="nowrap">${r.noRM}</td>
                        <td class="nowrap">${r.tgl}</td>
                        <td style="font-weight: ${r.valPP === 1 ? '700' : '400'};">${r.valPP}</td>
                        <td>${r.valTdk}</td>
                        <td>${r.valJml}</td>
                        <td>Edelweis</td>
                        <td style="text-align: left;">${r.dokter}</td>
                    </tr>
                `).join('') + `
                    <tr style="font-weight: 800; background-color: #f8fafc;">
                        <td colspan="3" style="text-align: right;">Total</td>
                        <td>${totalPulangPaksa}</td>
                        <td>${totalTidak}</td>
                        <td>${totalJumlahPasien}</td>
                        <td colspan="2"></td>
                    </tr>
                `;
            }
        }
    }

    renderAgregasiTabulasiTahunanAkhir();
}

let tokenRenderAgregasiAkhir = 0;

function renderAgregasiTabulasiTahunanAkhir() {
    const tbodyAgregasi = document.getElementById('tbodyAgregasiTabulasiMutuAkhir') || document.getElementById('agregasiTableBody');
    if (!tbodyAgregasi) return;

    const tahunVal = parseInt((document.getElementById('filterTahun') || {}).value) || 2026;
    const lblTahun = document.getElementById('lblTahunAgregasiAkhir');
    if (lblTahun) lblTahun.textContent = String(tahunVal);

    const selInd = document.getElementById('pilihIndikatorAgregasiAkhir') || document.getElementById('agregasiIndikatorSelect');
    const kodeInd = selInd && selInd.value ? selInd.value : 'U1';

    const inpTarget = document.getElementById('inputTargetAgregasiAkhir') || document.getElementById('agregasiTargetInput');
    const targetVal = inpTarget ? (parseFloat(inpTarget.value) || 0) : 100;

    const namaBulanSingkatTabel = [
        'Jan', 'Feb', 'Mar', 'April', 'Mei', 'Juni',
        'Juli', 'Agsts', 'Sept', 'Okt', 'Nov', 'Des'
    ];

    const currentToken = ++tokenRenderAgregasiAkhir;
    const { bulanVal: bulanAktif, tahunVal: tahunAktif } = getPeriodeMutuAktif();

    const promises = [];
    for (let bulan = 1; bulan <= 12; bulan++) {
        const keyPeriode = `${tahunVal}_Bulan_${bulan}`;
        promises.push(
            database.ref(`mutuBulananEdelweis/${keyPeriode}`).once('value').then((snap) => ({
                bulan,
                data: snap.val() || null
            }))
        );
    }

    Promise.all(promises).then((hasilBulanan) => {
        if (currentToken !== tokenRenderAgregasiAkhir) return;

        let htmlRows = '';
        hasilBulanan.forEach(({ bulan, data }) => {
            const jmlHari = new Date(tahunVal, bulan, 0).getDate();
            const pakaiDomAktif = (tahunVal === tahunAktif && bulan === bulanAktif);

            let sumNum = 0;
            let sumDenum = 0;

            for (let d = 1; d <= jmlHari; d++) {
                let vNum = 0;
                let vDen = 0;

                if (pakaiDomAktif) {
                    const inpNum = document.getElementById(`mutu-${kodeInd}-${d}-NUM`);
                    const inpDen = document.getElementById(`mutu-${kodeInd}-${d}-DENUM`);
                    if (inpNum || inpDen) {
                        vNum = parseFloat(inpNum ? inpNum.value : 0) || 0;
                        vDen = parseFloat(inpDen ? inpDen.value : 0) || 0;
                    } else if (data) {
                        vNum = parseFloat(data[`${kodeInd}_${d}_NUM`] || 0) || 0;
                        vDen = parseFloat(data[`${kodeInd}_${d}_DENUM`] || 0) || 0;
                    }
                } else if (data) {
                    vNum = parseFloat(data[`${kodeInd}_${d}_NUM`] || 0) || 0;
                    vDen = parseFloat(data[`${kodeInd}_${d}_DENUM`] || 0) || 0;
                }

                sumNum += vNum;
                sumDenum += vDen;
            }

            const permil = sumDenum > 0 ? Math.round((sumNum / sumDenum) * 1000) : 0;
            const kepatuhan = sumDenum > 0 ? Math.round((sumNum / sumDenum) * 100) : 0;
            const persentaseVarians = Math.round(targetVal - kepatuhan);

            htmlRows += `
                <tr>
                    <td class="col-bulan-excel">${namaBulanSingkatTabel[bulan - 1]}</td>
                    <td>${sumNum}</td>
                    <td>${sumDenum}</td>
                    <td>${permil}</td>
                    <td>${kepatuhan}%</td>
                    <td>${Math.round(targetVal)}%</td>
                    <td>${persentaseVarians}%</td>
                </tr>
            `;
        });

        tbodyAgregasi.innerHTML = htmlRows;
    }).catch(() => {
        if (currentToken !== tokenRenderAgregasiAkhir) return;
        tbodyAgregasi.innerHTML = namaBulanSingkatTabel.map((nm) => `
            <tr>
                <td class="col-bulan-excel">${nm}</td>
                <td>0</td>
                <td>0</td>
                <td>0</td>
                <td>0%</td>
                <td>${Math.round(targetVal)}%</td>
                <td>${Math.round(targetVal)}%</td>
            </tr>
        `).join('');
    });
}

function renderRunChartMutuAkhir(semuaData = null) {
    const dataList = semuaData || semuaIndikatorMutu.map(ambilDataHarianIndikator);
    const selRun = document.getElementById('pilihIndikatorRunChart') || document.getElementById('runchartIndikatorSelect');
    const kodeDipilih = selRun && selRun.value ? selRun.value : 'N1';
    const item = dataList.find(d => d.id === kodeDipilih) || dataList[0];
    if (!item) return;

    const labels = item.harian.map(h => String(h.hari));
    const values = item.harian.map(h => h.pct);
    const medianVal = values.length
        ? [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)]
        : 0;
    const rataRata = values.length
        ? (values.reduce((acc, v) => acc + v, 0) / values.length).toFixed(2)
        : '0.00';

    const barSummary = document.getElementById('runcartSummaryBar');
    if (barSummary) {
        barSummary.innerHTML = `
            <div class="runcart-kpi"><span>Indikator Aktif</span><strong>${item.id}</strong></div>
            <div class="runcart-kpi"><span>Rata-Rata Harian</span><strong>${rataRata}%</strong></div>
            <div class="runcart-kpi"><span>Median Harian</span><strong>${medianVal}%</strong></div>
            <div class="runcart-kpi"><span>Capaian Periode</span><strong>${item.totalPct}%</strong></div>
        `;
    }

    const canvasEl = document.getElementById('chartRunChartMutuAkhir') || document.getElementById('runChartCanvas');
    if (!canvasEl || typeof Chart === 'undefined') return;

    if (chartMutuInstances['MutuAkhirRunChart']) {
        chartMutuInstances['MutuAkhirRunChart'].destroy();
    }

    const medianSeries = labels.map(() => medianVal);
    const targetSeries = labels.map(() => item.target);

    chartMutuInstances['MutuAkhirRunChart'] = new Chart(canvasEl.getContext('2d'), {
        type: 'line',
        data: {
            labels,
            datasets: [
                {
                    label: `Capaian Harian ${item.id} (%)`,
                    data: values,
                    borderColor: item.warna || '#0d9488',
                    backgroundColor: (item.warna || '#0d9488') + '20',
                    tension: 0.25,
                    borderWidth: 2.5,
                    pointRadius: 3
                },
                {
                    label: `Median (${medianVal}%)`,
                    data: medianSeries,
                    borderColor: '#f59e0b',
                    borderDash: [5, 5],
                    borderWidth: 2,
                    pointRadius: 0,
                    fill: false
                },
                {
                    label: `Target (${item.target}%)`,
                    data: targetSeries,
                    borderColor: '#10b981',
                    borderDash: [2, 3],
                    borderWidth: 2,
                    pointRadius: 0,
                    fill: false
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: false,
            scales: {
                y: {
                    beginAtZero: true,
                    max: 105,
                    ticks: { callback: v => `${v}%` }
                }
            },
            plugins: {
                legend: { position: 'bottom' }
            }
        }
    });
}

function renderAnalisaIndikatorAkhir(semuaData) {
    const container = document.getElementById('containerAnalisaIndikatorAkhir') || document.getElementById('analisaCardsContainer');
    if (!container) return;

    const keyPeriode = getKeyPeriodeMutuAkhir();
    database.ref(`mutuAkhirAnalisa/${keyPeriode}`).once('value', (snap) => {
        const tersimpan = snap.val() || {};

        container.innerHTML = semuaData.map(item => {
            const entry = tersimpan[item.id] || {};
            const analisaText = entry.analisa || '';
            const tindakLanjutText = entry.tindakLanjut || '';
            const statusGap = item.totalPct >= item.target
                ? `<span class="badge badge-success">Tercapai (${item.totalPct}% ≥ ${item.target}%)</span>`
                : `<span class="badge badge-warning">Gap ${(item.target - item.totalPct).toFixed(2)}% (${item.totalPct}% vs ${item.target}%)</span>`;

            return `
                <div class="analisa-indikator-card">
                    <div class="analisa-indikator-header">
                        <div>
                            <strong>${item.id} - ${item.nama}</strong>
                            <div style="font-size: 12px; color: #64748b;">NUM: ${item.sumNum} | DENUM: ${item.sumDenum} | Capaian: <strong>${item.totalPct}%</strong></div>
                        </div>
                        <div>${statusGap}</div>
                    </div>
                    <div class="analisa-grid-fields">
                        <div class="form-group" style="margin-bottom: 0;">
                            <label for="analisa-teks-${item.id}">Analisa Capaian / Akar Masalah</label>
                            <textarea id="analisa-teks-${item.id}" rows="2" placeholder="Uraikan analisa tren, faktor pendukung, atau kendala...">${analisaText}</textarea>
                        </div>
                        <div class="form-group" style="margin-bottom: 0;">
                            <label for="analisa-tl-${item.id}">Rencana Tindak Lanjut (RTL)</label>
                            <textarea id="analisa-tl-${item.id}" rows="2" placeholder="Tuliskan langkah perbaikan dan penanggung jawab...">${tindakLanjutText}</textarea>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    });
}

function simpanAnalisaMutuAkhir(tampilkanAlert = false) {
    const keyPeriode = getKeyPeriodeMutuAkhir();
    const payload = {};
    semuaIndikatorMutu.forEach(ind => {
        const elAnalisa = document.getElementById(`analisa-teks-${ind.id}`);
        const elTL = document.getElementById(`analisa-tl-${ind.id}`);
        payload[ind.id] = {
            analisa: elAnalisa ? elAnalisa.value : '',
            tindakLanjut: elTL ? elTL.value : ''
        };
    });

    database.ref(`mutuAkhirAnalisa/${keyPeriode}`).set(payload).then(() => {
        if (tampilkanAlert) {
            alert('Analisa indikator mutu akhir berhasil disimpan ke Firebase!');
        }
    });
}

function simpanAnalisaMutu() {
    simpanAnalisaMutuAkhir(true);
}

function renderGrafikMutuAkhirRekap(semuaData) {
    const canvasEl = document.getElementById('chartGrafikMutuAkhirRekap') || document.getElementById('grafikMutuAkhirCanvas');
    if (!canvasEl || typeof Chart === 'undefined') return;

    if (chartMutuInstances['MutuAkhirRekapGrafik']) {
        chartMutuInstances['MutuAkhirRekapGrafik'].destroy();
    }

    const labels = semuaData.map(d => d.id);
    const capaian = semuaData.map(d => d.totalPct);
    const target = semuaData.map(d => d.target);

    chartMutuInstances['MutuAkhirRekapGrafik'] = new Chart(canvasEl.getContext('2d'), {
        type: 'bar',
        data: {
            labels,
            datasets: [
                {
                    label: 'Capaian Aktual (%)',
                    data: capaian,
                    backgroundColor: '#0d9488',
                    borderColor: '#0f766e',
                    borderWidth: 1,
                    borderRadius: 4
                },
                {
                    label: 'Target (%)',
                    data: target,
                    backgroundColor: '#94a3b8',
                    borderColor: '#64748b',
                    borderWidth: 1,
                    borderRadius: 4
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: false,
            scales: {
                y: {
                    beginAtZero: true,
                    max: 105,
                    ticks: { callback: v => `${v}%` }
                }
            },
            plugins: {
                legend: { position: 'bottom' },
                tooltip: {
                    callbacks: {
                        title: (items) => {
                            const idx = items[0].dataIndex;
                            return semuaData[idx] ? `${semuaData[idx].id} - ${semuaData[idx].nama}` : '';
                        }
                    }
                }
            }
        }
    });
}

function renderMutuAkhirSemua() {
    const lblPeriode = document.getElementById('lblPeriodeMutu');
    const teksPeriode = (lblPeriode && lblPeriode.textContent) || 'Periode Aktif';
    document.querySelectorAll('.lblPeriodeAkhir').forEach(el => {
        el.textContent = teksPeriode;
    });

    const semuaData = semuaIndikatorMutu.map(ambilDataHarianIndikator);
    renderRencanaDanProfilAkhir();
    renderRawDanAgregasiAkhir(semuaData);
    renderRunChartMutuAkhir(semuaData);
    renderAnalisaIndikatorAkhir(semuaData);
    renderGrafikMutuAkhirRekap(semuaData);
}

function getPeriodeMutuAktif() {
    const modeEl = document.getElementById('filterMode');
    const mode = modeEl ? modeEl.value : 'bulan';
    const tahunEl = document.getElementById('filterTahun');
    const tahunVal = parseInt(tahunEl ? tahunEl.value : 2026) || 2026;
    if (mode === 'triwulan') {
        const twEl = document.getElementById('filterTriwulan');
        const tw = parseInt(twEl ? twEl.value : 1) || 1;
        const bulanAwalTw = (tw - 1) * 3 + 1;
        return { bulanVal: bulanAwalTw, tahunVal };
    }
    const blnEl = document.getElementById('filterBulan');
    const bulanVal = parseInt(blnEl ? blnEl.value : 1) || 1;
    return { bulanVal, tahunVal };
}

function handlePerubahanTanggalForm() {
    const tglMasukVal = document.getElementById('pTglMasuk').value;
    const tglKeluarVal = document.getElementById('pTglKeluar').value;
    const selectStatusKeluar = document.getElementById('pStatusKeluar');
    const hintTglKeluar = document.getElementById('hintTglKeluar');

    if (hintTglKeluar) {
        if (tglMasukVal && tglKeluarVal && tglKeluarVal < tglMasukVal) {
            hintTglKeluar.textContent = 'Tanggal Keluar tidak boleh lebih awal dari Tanggal Masuk!';
            hintTglKeluar.classList.add('warning');
        } else {
            hintTglKeluar.textContent = 'Jika diisi, Status Keluar wajib diganti dari "Masih di rawat".';
            hintTglKeluar.classList.remove('warning');
        }
    }

    if (tglKeluarVal && selectStatusKeluar) {
        if (selectStatusKeluar.value === 'Masih di rawat') {
            selectStatusKeluar.value = '';
        }
    }

    validasiStatusKeluarRealtime();
    hitungLamaRawatOtomatis();
}

function validasiStatusKeluarRealtime() {
    const tglKeluarEl = document.getElementById('pTglKeluar');
    const selectStatusKeluar = document.getElementById('pStatusKeluar');
    const hintStatusKeluar = document.getElementById('hintStatusKeluar');
    if (!tglKeluarEl || !selectStatusKeluar) return;

    const tglKeluarVal = tglKeluarEl.value;
    const optMasihRawat = selectStatusKeluar.querySelector('option[value="Masih di rawat"]');

    if (tglKeluarVal) {
        if (optMasihRawat) optMasihRawat.disabled = true;
        if (hintStatusKeluar) {
            if (!selectStatusKeluar.value || selectStatusKeluar.value === 'Masih di rawat') {
                hintStatusKeluar.textContent = 'Wajib pilih status keluar selain "Masih di rawat" karena Tanggal Keluar sudah diisi.';
                hintStatusKeluar.classList.add('warning');
            } else {
                hintStatusKeluar.textContent = 'Status keluar sudah sesuai.';
                hintStatusKeluar.classList.remove('warning');
            }
        }
    } else {
        if (optMasihRawat) optMasihRawat.disabled = false;
        if (hintStatusKeluar) {
            hintStatusKeluar.textContent = '';
            hintStatusKeluar.classList.remove('warning');
        }
    }
}

function renderKelompokMutuKeTbody(tbodyId, daftarItem, jmlHari) {
    const tbody = document.getElementById(tbodyId);
    if (!tbody) return;
    tbody.innerHTML = '';

    daftarItem.forEach((ind, idx) => {
        const noUrut = idx + 1;
        const idKey = ind.id;

        let trNum = document.createElement('tr');
        let htmlNum = `<td rowspan="3">${noUrut}</td><td rowspan="3" style="text-align: left; font-weight: 600;">${ind.nama}</td><td>NUM</td>`;
        for (let d = 1; d <= 31; d++) {
            htmlNum += `<td class="col-tgl-${d}" style="${d > jmlHari ? 'display:none;' : ''}"><input type="number" id="mutu-${idKey}-${d}-NUM" data-ind="${idKey}" data-tgl="${d}" data-jenis="NUM" value="0" oninput="simpanDataMutuBulanan()"></td>`;
        }
        htmlNum += `<td id="total-num-${idKey}" style="font-weight: 700; background: #f8fafc;">0</td>`;
        trNum.innerHTML = htmlNum;
        tbody.appendChild(trNum);

        let trDenum = document.createElement('tr');
        let htmlDenum = `<td>DENUM</td>`;
        for (let d = 1; d <= 31; d++) {
            htmlDenum += `<td class="col-tgl-${d}" style="${d > jmlHari ? 'display:none;' : ''}"><input type="number" id="mutu-${idKey}-${d}-DENUM" data-ind="${idKey}" data-tgl="${d}" data-jenis="DENUM" value="0" oninput="simpanDataMutuBulanan()"></td>`;
        }
        htmlDenum += `<td id="total-denum-${idKey}" style="font-weight: 700; background: #f8fafc;">0</td>`;
        trDenum.innerHTML = htmlDenum;
        tbody.appendChild(trDenum);

        let trPersen = document.createElement('tr');
        let htmlPersen = `<td>%</td>`;
        for (let d = 1; d <= 31; d++) {
            htmlPersen += `<td class="col-tgl-${d}" id="val-${idKey}-${d}" style="${d > jmlHari ? 'display:none;' : ''}; font-size: 10px; font-weight: 600; color: #0d9488;">0%</td>`;
        }
        htmlPersen += `<td id="total-persen-${idKey}" style="font-weight: 800; background: #f0fdfa; color: #0d9488;">0%</td>`;
        trPersen.innerHTML = htmlPersen;
        tbody.appendChild(trPersen);
    });
}

function inisialisasiTabelMutuHarian() {
    const { bulanVal, tahunVal } = getPeriodeMutuAktif();
    const jmlHari = new Date(tahunVal, bulanVal, 0).getDate();

    document.querySelectorAll('.header-tgl-mutu').forEach(th => {
        th.setAttribute('colspan', jmlHari);
    });

    let subHeaderHtml = '';
    for (let d = 1; d <= 31; d++) {
        subHeaderHtml += `<th class="th-tgl-${d}" width="28" style="${d > jmlHari ? 'display:none;' : ''}">${d}</th>`;
    }
    document.querySelectorAll('.sub-header-tgl-mutu').forEach(tr => {
        tr.innerHTML = subHeaderHtml;
    });

    renderKelompokMutuKeTbody('tbodyMutuNasional', daftarIndikatorNasional, jmlHari);
    renderKelompokMutuKeTbody('tbodyMutuUnit', daftarIndikatorUnit, jmlHari);
    renderKelompokMutuKeTbody('tbodyMutuPrioritas', daftarIndikatorPrioritas, jmlHari);

    muatDataMutuBulananDariFirebase();
}

function sinkronisasiMutuOtomatisDariPasien(paksa = false) {
    const { bulanVal, tahunVal } = getPeriodeMutuAktif();
    const jmlHari = new Date(tahunVal, bulanVal, 0).getDate();
    const keyPeriode = `${tahunVal}_Bulan_${bulanVal}`;

    database.ref(`mutuBulananEdelweis/${keyPeriode}`).once('value', (mutuSnap) => {
        const sudahAdaDataMutu = mutuSnap.exists() && mutuSnap.val() !== null;
        if (sudahAdaDataMutu && !paksa) {
            hitungTotalMutuHarian();
            return;
        }

        database.ref('pasienEdelweis').once('value', (snapshot) => {
            const listPasien = snapshot.val() || [];

            for (let d = 1; d <= jmlHari; d++) {
                let tglTarget = new Date(tahunVal, bulanVal - 1, d);
                let jmlPasienTercatatHariIni = 0;
                let jmlPulangPaksaHariIni = 0;

                listPasien.forEach(p => {
                    const tglMasukTxt = p.tglMasuk;
                    const tglKeluarTxt = p.tglKeluar;
                    if (!tglMasukTxt || tglMasukTxt === '-') return;

                    const pMasuk = tglMasukTxt.split('/');
                    const tMasuk = new Date(pMasuk[2], pMasuk[1] - 1, pMasuk[0]);

                    let tKeluar = null;
                    if (tglKeluarTxt && tglKeluarTxt !== '-') {
                        const pKel = tglKeluarTxt.split('/');
                        tKeluar = new Date(pKel[2], pKel[1] - 1, pKel[0]);
                    }

                    if (tMasuk <= tglTarget && (tKeluar === null || tKeluar >= tglTarget)) {
                        jmlPasienTercatatHariIni++;
                    }

                    if (tKeluar !== null && tKeluar.getTime() === tglTarget.getTime() && String(p.statusKeluar) === 'Pulang Paksa') {
                        jmlPulangPaksaHariIni++;
                    }
                });

                semuaIndikatorMutu.forEach(ind => {
                    const inputNum = document.getElementById(`mutu-${ind.id}-${d}-NUM`);
                    const inputDenum = document.getElementById(`mutu-${ind.id}-${d}-DENUM`);

                    if (inputNum && inputDenum) {
                        inputDenum.value = jmlPasienTercatatHariIni;

                        if (ind.id === 'U1') {
                            inputNum.value = jmlPulangPaksaHariIni;
                        } else if (ind.tipe === 'kejadian') {
                            inputNum.value = 0;
                        } else {
                            inputNum.value = jmlPasienTercatatHariIni;
                        }
                    }
                });
            }
            hitungTotalMutuHarian();
            simpanDataMutuBulanan();
        });
    });
}

const pluginLabelBatangKesimpulan = {
    id: 'pluginLabelBatangKesimpulan',
    afterDatasetsDraw(chart) {
        const { ctx } = chart;
        ctx.save();
        ctx.font = 'bold 10.5px sans-serif';
        ctx.fillStyle = '#0f172a';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';

        const meta = chart.getDatasetMeta(0);
        if (meta && meta.data) {
            meta.data.forEach((bar, index) => {
                const val = chart.data.datasets[0].data[index];
                if (val !== undefined && val !== null) {
                    ctx.fillText(`${val}%`, bar.x, bar.y - 3);
                }
            });
        }
        ctx.restore();
    }
};

function renderTabelBlokKesimpulan(tbodyId, items) {
    const tbody = document.getElementById(tbodyId);
    if (!tbody) return;

    const warnaSelPersen = [
        '#60a5fa',
        '#f59e0b',
        '#9ca3af',
        '#facc15',
        '#38bdf8',
        '#22c55e'
    ];

    let html = '';
    items.forEach((item, idx) => {
        const bgPct = warnaSelPersen[idx % warnaSelPersen.length];
        const persenBulat = `${Math.round(item.persenNum)}%`;

        html += `
            <tr>
                <td rowspan="2" style="text-align: center; font-weight: 700;">${idx + 1}</td>
                <td rowspan="2" style="text-align: left; font-weight: 500;">${item.nama}</td>
                <td class="kes-nd-label" width="52">NUM</td>
                <td class="kes-total-val" width="64">${item.sumNum}</td>
                <td rowspan="2" class="kes-pct-cell" style="background-color: ${bgPct}; color: #0f172a;">${persenBulat}</td>
            </tr>
            <tr>
                <td class="kes-nd-label">DENUM</td>
                <td class="kes-total-val">${item.sumDenum}</td>
            </tr>
        `;
    });

    tbody.innerHTML = html;
}

function renderGrafikBlokKesimpulan(canvasId, keyInstance, items, judulSumbuY = 'Persentase') {
    const canvasEl = document.getElementById(canvasId);
    if (!canvasEl || typeof Chart === 'undefined') return;

    if (chartMutuInstances[keyInstance]) {
        chartMutuInstances[keyInstance].destroy();
    }

    const warnaBatang = [
        '#3b82f6',
        '#f97316',
        '#eab308',
        '#2563eb',
        '#16a34a',
        '#0ea5e9'
    ];

    const labels = items.map((_, i) => String(i + 1));
    const values = items.map(item => Math.round(item.persenNum));
    const bgColors = items.map((_, i) => warnaBatang[i % warnaBatang.length]);

    const angkaVals = values.filter(v => !isNaN(v));
    const minVal = angkaVals.length ? Math.min(...angkaVals) : 0;
    const maxVal = angkaVals.length ? Math.max(...angkaVals) : 100;

    let yMin = 0;
    let yMax = 100;
    if (angkaVals.length > 0 && !(minVal === 0 && maxVal === 0)) {
        yMin = Math.max(0, Math.floor((minVal - 2) / 1) * 1);
        yMax = Math.min(100, Math.ceil((maxVal + 2) / 1) * 1);
        if (yMax <= yMin) yMax = Math.min(100, yMin + 5);
    }

    const ctx = canvasEl.getContext('2d');
    chartMutuInstances[keyInstance] = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: judulSumbuY,
                data: values,
                backgroundColor: bgColors,
                borderColor: bgColors,
                borderWidth: 1,
                barPercentage: 0.72,
                categoryPercentage: 0.78
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: false,
            layout: {
                padding: { top: 18 }
            },
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        title: (ctxItems) => {
                            const idx = ctxItems[0].dataIndex;
                            return items[idx] ? `${items[idx].id} - ${items[idx].nama}` : '';
                        },
                        label: (ctxItem) => `Persentase: ${ctxItem.parsed.y}%`
                    }
                }
            },
            scales: {
                x: {
                    title: {
                        display: true,
                        text: judulSumbuY,
                        font: { size: 11, weight: 'bold' },
                        color: '#0f172a'
                    },
                    grid: { display: false },
                    ticks: { font: { size: 11 }, color: '#0f172a' }
                },
                y: {
                    min: yMin,
                    max: yMax,
                    ticks: {
                        callback: (val) => `${val}%`,
                        font: { size: 10.5 },
                        color: '#334155'
                    },
                    grid: { color: '#e2e8f0' }
                }
            }
        },
        plugins: [pluginLabelBatangKesimpulan]
    });
}

let tokenRenderKesimpulanTahunan = 0;

function hitungPersenIndikator(ind, sumNum, sumDenum) {
    const isKejadian = ind.tipe === 'kejadian';
    if (sumDenum > 0) {
        if (isKejadian) {
            const kejadian = sumNum > sumDenum ? sumDenum : sumNum;
            return parseFloat((((sumDenum - kejadian) / sumDenum) * 100).toFixed(2));
        }
        return parseFloat(((sumNum / sumDenum) * 100).toFixed(2));
    }
    return isKejadian ? 100 : 0;
}

function ambilRekapTahunanDariFirebase(tahunVal) {
    return new Promise((resolve) => {
        const promises = [];
        for (let bulan = 1; bulan <= 12; bulan++) {
            const keyPeriode = `${tahunVal}_Bulan_${bulan}`;
            promises.push(
                database.ref(`mutuBulananEdelweis/${keyPeriode}`).once('value').then((snap) => ({
                    bulan,
                    data: snap.val() || null
                }))
            );
        }

        Promise.all(promises).then((hasilBulanan) => {
            const { bulanVal: bulanAktif, tahunVal: tahunAktif } = getPeriodeMutuAktif();
            const rekapMap = {};

            semuaIndikatorMutu.forEach((ind) => {
                rekapMap[ind.id] = {
                    id: ind.id,
                    nama: ind.nama,
                    tipe: ind.tipe,
                    sumNum: 0,
                    sumDenum: 0,
                    persenNum: 0
                };
            });

            hasilBulanan.forEach(({ bulan, data }) => {
                const jmlHari = new Date(tahunVal, bulan, 0).getDate();
                const pakaiDomAktif = (tahunVal === tahunAktif && bulan === bulanAktif);

                semuaIndikatorMutu.forEach((ind) => {
                    for (let d = 1; d <= jmlHari; d++) {
                        let vNum = 0;
                        let vDen = 0;

                        if (pakaiDomAktif) {
                            const inpNum = document.getElementById(`mutu-${ind.id}-${d}-NUM`);
                            const inpDen = document.getElementById(`mutu-${ind.id}-${d}-DENUM`);
                            if (inpNum || inpDen) {
                                vNum = parseFloat(inpNum ? inpNum.value : 0) || 0;
                                vDen = parseFloat(inpDen ? inpDen.value : 0) || 0;
                            } else if (data) {
                                vNum = parseFloat(data[`${ind.id}_${d}_NUM`] || 0) || 0;
                                vDen = parseFloat(data[`${ind.id}_${d}_DENUM`] || 0) || 0;
                            }
                        } else if (data) {
                            vNum = parseFloat(data[`${ind.id}_${d}_NUM`] || 0) || 0;
                            vDen = parseFloat(data[`${ind.id}_${d}_DENUM`] || 0) || 0;
                        }

                        rekapMap[ind.id].sumNum += vNum;
                        rekapMap[ind.id].sumDenum += vDen;
                    }
                });
            });

            semuaIndikatorMutu.forEach((ind) => {
                const entry = rekapMap[ind.id];
                entry.persenNum = hitungPersenIndikator(ind, entry.sumNum, entry.sumDenum);
            });

            resolve({
                nasional: daftarIndikatorNasional.map((ind) => rekapMap[ind.id]),
                prioritas: daftarIndikatorPrioritas.map((ind) => rekapMap[ind.id]),
                unit: daftarIndikatorUnit.map((ind) => rekapMap[ind.id])
            });
        }).catch(() => {
            const rekapMap = {};
            semuaIndikatorMutu.forEach((ind) => {
                const totNumEl = document.getElementById(`total-num-${ind.id}`);
                const totDenEl = document.getElementById(`total-denum-${ind.id}`);
                const sumNum = parseFloat(totNumEl ? totNumEl.textContent : 0) || 0;
                const sumDenum = parseFloat(totDenEl ? totDenEl.textContent : 0) || 0;
                rekapMap[ind.id] = {
                    id: ind.id,
                    nama: ind.nama,
                    tipe: ind.tipe,
                    sumNum,
                    sumDenum,
                    persenNum: hitungPersenIndikator(ind, sumNum, sumDenum)
                };
            });

            resolve({
                nasional: daftarIndikatorNasional.map((ind) => rekapMap[ind.id]),
                prioritas: daftarIndikatorPrioritas.map((ind) => rekapMap[ind.id]),
                unit: daftarIndikatorUnit.map((ind) => rekapMap[ind.id])
            });
        });
    });
}

function updateKesimpulanMutu(rekapList) {
    const tahunVal = parseInt((document.getElementById('filterTahun') || {}).value) || 2026;
    const lblKes = document.getElementById('lblPeriodeKesimpulanMutu');
    if (lblKes) {
        lblKes.textContent = `TAHUN ${tahunVal} (JANUARI - DESEMBER)`;
    }

    const currentToken = ++tokenRenderKesimpulanTahunan;

    ambilRekapTahunanDariFirebase(tahunVal).then((tahunan) => {
        if (currentToken !== tokenRenderKesimpulanTahunan) return;

        renderTabelBlokKesimpulan('tbodyKesimpulanNasional', tahunan.nasional);
        renderTabelBlokKesimpulan('tbodyKesimpulanPrioritas', tahunan.prioritas);
        renderTabelBlokKesimpulan('tbodyKesimpulanUnit', tahunan.unit);

        renderGrafikBlokKesimpulan('chartKesimpulanNasional', 'KesimpulanNasional', tahunan.nasional, 'Persentase');
        renderGrafikBlokKesimpulan('chartKesimpulanPrioritas', 'KesimpulanPrioritas', tahunan.prioritas, 'Persentase');
        renderGrafikBlokKesimpulan('chartKesimpulanUnit', 'KesimpulanUnit', tahunan.unit, 'Persentase');
    });
}

function hitungTotalMutuHarian() {
    const { bulanVal, tahunVal } = getPeriodeMutuAktif();
    const jmlHari = new Date(tahunVal, bulanVal, 0).getDate();

    let labelHari = [];
    for (let d = 1; d <= jmlHari; d++) {
        labelHari.push(d.toString());
    }

    let seriNumNasional = [];
    let rekapKesimpulan = [];

    semuaIndikatorMutu.forEach(ind => {
        const idKey = ind.id;
        const isKejadian = ind.tipe === 'kejadian';

        let sumNumTotal = 0;
        let sumDenumTotal = 0;
        let dataNumHarian = [];
        let dataDenumHarian = [];

        for (let d = 1; d <= jmlHari; d++) {
            const inputNum = document.getElementById(`mutu-${idKey}-${d}-NUM`);
            const inputDenum = document.getElementById(`mutu-${idKey}-${d}-DENUM`);
            const tdPersen = document.getElementById(`val-${idKey}-${d}`);

            const valNum = parseFloat(inputNum ? inputNum.value : 0) || 0;
            const valDenum = parseFloat(inputDenum ? inputDenum.value : 0) || 0;

            sumNumTotal += valNum;
            sumDenumTotal += valDenum;

            dataNumHarian.push(valNum);
            dataDenumHarian.push(valDenum);

            let p = 0;
            if (valDenum > 0) {
                if (isKejadian) {
                    let kejadian = valNum > valDenum ? valDenum : valNum;
                    p = Math.round(((valDenum - kejadian) / valDenum) * 100);
                } else {
                    p = Math.round((valNum / valDenum) * 100);
                }
            } else if (isKejadian) {
                p = 100;
            }
            if (tdPersen) tdPersen.textContent = p + '%';
        }

        const isNasional = daftarIndikatorNasional.some(item => item.id === idKey);
        const isUnit = daftarIndikatorUnit.some(item => item.id === idKey);

        if (isNasional) {
            seriNumNasional.push({
                id: ind.id,
                nama: ind.nama,
                warna: ind.warna,
                data: dataNumHarian
            });
        }

        const elTotNum = document.getElementById(`total-num-${idKey}`);
        const elTotDenum = document.getElementById(`total-denum-${idKey}`);
        const elTotPersen = document.getElementById(`total-persen-${idKey}`);

        if (elTotNum) elTotNum.textContent = sumNumTotal;
        if (elTotDenum) elTotDenum.textContent = sumDenumTotal;

        let totalP = 0;
        if (sumDenumTotal > 0) {
            if (isKejadian) {
                let totalKejadian = sumNumTotal > sumDenumTotal ? sumDenumTotal : sumNumTotal;
                totalP = (((sumDenumTotal - totalKejadian) / sumDenumTotal) * 100).toFixed(2);
            } else {
                totalP = ((sumNumTotal / sumDenumTotal) * 100).toFixed(2);
            }
        } else if (isKejadian) {
            totalP = (100).toFixed(2);
        } else {
            totalP = (0).toFixed(2);
        }
        if (elTotPersen) elTotPersen.textContent = totalP + '%';

        rekapKesimpulan.push({
            id: ind.id,
            nama: ind.nama,
            tipe: ind.tipe,
            kelompok: isNasional ? 'nasional' : (isUnit ? 'unit' : 'prioritas'),
            kelompokSingkat: isNasional ? 'Nasional' : (isUnit ? 'Unit' : 'Prioritas RS'),
            sumNum: sumNumTotal,
            sumDenum: sumDenumTotal,
            persenNum: parseFloat(totalP) || 0,
            persenStr: totalP
        });

        renderGrafikMutuIndikator(idKey, labelHari, dataNumHarian, dataDenumHarian, ind.warna);
    });

    renderGrafikNasionalGabunganNUM(labelHari, seriNumNasional);
    updateKesimpulanMutu(rekapKesimpulan);
    renderMutuAkhirSemua();
}

function renderGrafikNasionalGabunganNUM(labels, seriNumList) {
    const canvasEl = document.getElementById('chartMutuNasionalNUM');
    if (!canvasEl) return;
    const ctx = canvasEl.getContext('2d');

    if (chartMutuInstances['NasionalNUM']) {
        chartMutuInstances['NasionalNUM'].destroy();
    }

    const modelEl = document.getElementById('pilihanModelGrafik');
    const modelPilihan = modelEl ? modelEl.value : 'line';
    let tipeChart = 'line';
    let isFilled = false;

    if (modelPilihan === 'bar') {
        tipeChart = 'bar';
    } else if (modelPilihan === 'area') {
        tipeChart = 'line';
        isFilled = true;
    }

    const datasets = seriNumList.map(item => ({
        label: `${item.id} - ${item.nama} (NUM)`,
        data: item.data,
        borderColor: item.warna,
        backgroundColor: isFilled ? item.warna + '22' : item.warna,
        fill: isFilled,
        tension: 0.3,
        borderWidth: tipeChart === 'bar' ? 1 : 2.5,
        pointRadius: 3,
        barPercentage: 0.85,
        categoryPercentage: 0.8
    }));

    chartMutuInstances['NasionalNUM'] = new Chart(ctx, {
        type: tipeChart,
        data: {
            labels: labels,
            datasets: datasets
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: false,
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: { stepSize: 1, font: { size: 11 } }
                },
                x: {
                    ticks: { font: { size: 11 } }
                }
            },
            plugins: {
                legend: { position: 'bottom', labels: { boxWidth: 14, font: { size: 11 } } }
            }
        }
    });
}

function renderGrafikMutuIndikator(idKey, labels, dataNum, dataDenum, warnaPrimary = '#3b82f6') {
    const canvasId = `chartMutu${idKey}`;
    const canvasEl = document.getElementById(canvasId);
    if (!canvasEl) return;
    const ctx = canvasEl.getContext('2d');

    if (chartMutuInstances[idKey]) {
        chartMutuInstances[idKey].destroy();
    }

    const modelEl = document.getElementById('pilihanModelGrafik');
    const modelPilihan = modelEl ? modelEl.value : 'line';
    let tipeChart = 'line';
    let isFilled = false;

    if (modelPilihan === 'bar') {
        tipeChart = 'bar';
    } else if (modelPilihan === 'area') {
        tipeChart = 'line';
        isFilled = true;
    }

    chartMutuInstances[idKey] = new Chart(ctx, {
        type: tipeChart,
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'NUM',
                    data: dataNum,
                    borderColor: warnaPrimary,
                    backgroundColor: isFilled ? warnaPrimary + '30' : warnaPrimary,
                    fill: isFilled,
                    tension: 0.3,
                    borderWidth: tipeChart === 'bar' ? 1 : 3,
                    pointRadius: 3,
                    barPercentage: 0.8,
                    categoryPercentage: 0.75
                },
                {
                    label: 'DENUM',
                    data: dataDenum,
                    borderColor: '#64748b',
                    backgroundColor: isFilled ? '#64748b20' : '#94a3b8',
                    fill: isFilled,
                    tension: 0.3,
                    borderWidth: tipeChart === 'bar' ? 1 : 3,
                    pointRadius: 3,
                    borderDash: tipeChart === 'bar' ? [] : [4, 4],
                    barPercentage: 0.8,
                    categoryPercentage: 0.75
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: false,
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: { stepSize: 1, font: { size: 11 } }
                },
                x: {
                    ticks: { font: { size: 11 } }
                }
            },
            plugins: {
                legend: { position: 'bottom', labels: { boxWidth: 15, font: { size: 12 } } }
            }
        }
    });
}

function simpanDataMutuBulanan() {
    hitungTotalMutuHarian();
    const { bulanVal, tahunVal } = getPeriodeMutuAktif();
    const keyPeriode = `${tahunVal}_Bulan_${bulanVal}`;

    const inputs = document.querySelectorAll('#pageMutu input[data-ind], #mutu-page input[data-ind], input[data-ind]');
    const mutuData = {};
    inputs.forEach(input => {
        const ind = input.getAttribute('data-ind');
        const tgl = input.getAttribute('data-tgl');
        const jenis = input.getAttribute('data-jenis');
        const key = `${ind}_${tgl}_${jenis}`;
        mutuData[key] = input.value;
    });

    database.ref(`mutuBulananEdelweis/${keyPeriode}`).set(mutuData);
}

function muatDataMutuBulananDariFirebase() {
    const { bulanVal, tahunVal } = getPeriodeMutuAktif();
    const keyPeriode = `${tahunVal}_Bulan_${bulanVal}`;

    database.ref(`mutuBulananEdelweis/${keyPeriode}`).once('value', (snapshot) => {
        const data = snapshot.val();
        if (data) {
            const inputs = document.querySelectorAll('#pageMutu input[data-ind], #mutu-page input[data-ind], input[data-ind]');
            inputs.forEach(input => {
                const ind = input.getAttribute('data-ind');
                const tgl = input.getAttribute('data-tgl');
                const jenis = input.getAttribute('data-jenis');
                const key = `${ind}_${tgl}_${jenis}`;
                if (data[key] !== undefined) {
                    input.value = data[key];
                }
            });
            hitungTotalMutuHarian();
        } else {
            sinkronisasiMutuOtomatisDariPasien(false);
        }
    });
}

function simpanDataPasienKeFirebase() {
    const rows = document.querySelectorAll('#tabelPasienBody tr');
    const dataPasien = [];

    rows.forEach(row => {
        dataPasien.push({
            nama: formatTitleCase(row.cells[1].textContent.replace(/⚠️.*$/, '').trim()),
            rm: row.cells[2].textContent.trim(),
            tglLahir: row.cells[3].textContent.trim(),
            usia: row.cells[4].textContent.trim(),
            tglMasuk: row.cells[5].textContent.trim(),
            statusBayar: row.cells[6].textContent.trim(),
            statusPasien: row.getAttribute('data-statuspasien') || row.cells[7].textContent.trim(),
            dokter: row.getAttribute('data-dokter') || row.cells[8].textContent.trim(),
            tglKeluar: row.cells[9].textContent.trim(),
            statusKeluar: row.cells[10].textContent.trim(),
            lamaRawat: row.cells[11].textContent.trim(),
            diagnosa: row.cells[12].textContent.trim(),
            penanggungJawab: row.cells[13].textContent.trim()
        });
    });

    database.ref('pasienEdelweis').set(dataPasien);
}

function muatDataPasienDariFirebase() {
    database.ref('pasienEdelweis').on('value', (snapshot) => {
        const dataStored = snapshot.val();
        const tbody = document.getElementById('tabelPasienBody');
        if (!tbody) return;
        tbody.innerHTML = '';

        let listPasien = [];
        if (dataStored) {
            listPasien = dataStored;
        } else {
            listPasien = [
                {
                    nama: 'Coba',
                    rm: '08888',
                    tglLahir: '02/02/2022',
                    usia: '4 Thn 8 Bln',
                    tglMasuk: '08/09/2026',
                    statusBayar: 'Umum',
                    statusPasien: 'Pasien baru IGD',
                    dokter: 'dr. Suci Septyuni Permadi, Sp.A',
                    tglKeluar: '17/09/2026',
                    statusKeluar: 'Pulang Izin Dokter',
                    lamaRawat: '10 Hari',
                    diagnosa: 'Morbili',
                    penanggungJawab: 'Nurwulan Ika, A.Md.Kep'
                }
            ];
            database.ref('pasienEdelweis').set(listPasien);
        }

        listPasien.forEach(p => {
            const namaTampil = formatTitleCase(p.nama);
            let badgeStatusKeluar = 'badge-info';
            if (String(p.statusKeluar).includes('Pulang Izin Dokter')) badgeStatusKeluar = 'badge-success';
            else if (String(p.statusKeluar).includes('Pulang Paksa')) badgeStatusKeluar = 'badge-warning';
            else if (String(p.statusKeluar).includes('Meninggal')) badgeStatusKeluar = 'badge-danger';
            else if (String(p.statusKeluar).includes('Rujuk')) badgeStatusKeluar = 'badge-warning';
            else if (String(p.statusKeluar).includes('Pindah Ke')) badgeStatusKeluar = 'badge-warning';

            const rawLamaAngka = parseInt(p.lamaRawat) || 0;
            let isLongStay = (p.statusKeluar === 'Masih di rawat' || p.statusKeluar === '-') && rawLamaAngka > 10;

            const newRow = document.createElement('tr');
            if (isLongStay) newRow.classList.add('row-long-stay');
            newRow.setAttribute('ondblclick', 'pilihPasienUntukEdit(this)');
            newRow.setAttribute('data-dokter', p.dokter);
            newRow.setAttribute('data-statuspasien', p.statusPasien);

            newRow.innerHTML = `
                <td></td>
                <td><strong>${namaTampil}</strong> ${isLongStay ? '⚠️<small>(Long-Stay)</small>' : ''}</td>
                <td class="nowrap">${p.rm}</td>
                <td class="nowrap">${p.tglLahir}</td>
                <td class="nowrap">${p.usia}</td>
                <td class="nowrap">${p.tglMasuk}</td>
                <td>${p.statusBayar}</td>
                <td><span class="badge badge-info">${singkatStatusPasien(p.statusPasien)}</span></td>
                <td>${singkatDokter(p.dokter)}</td>
                <td class="nowrap">${p.tglKeluar}</td>
                <td><span class="badge ${badgeStatusKeluar}">${p.statusKeluar}</span></td>
                <td class="nowrap">${String(p.lamaRawat).includes('Hari') ? p.lamaRawat : p.lamaRawat + ' Hari'}</td>
                <td>${p.diagnosa}</td>
                <td>${p.penanggungJawab}</td>
            `;
            tbody.appendChild(newRow);
        });

        updateDataBulan();
        if (!isInitialLoadDone) {
            isInitialLoadDone = true;
            sinkronisasiMutuOtomatisDariPasien(false);
        } else {
            hitungTotalMutuHarian();
        }
    });
}

function gantiModeFilter() {
    const modeEl = document.getElementById('filterMode');
    if (!modeEl) return;
    const mode = modeEl.value;
    const wrapBulan = document.getElementById('wrapperFilterBulan');
    const wrapTriwulan = document.getElementById('wrapperFilterTriwulan');
    const wrapCustom = document.getElementById('wrapperFilterCustom');
    const badgeMode = document.getElementById('badgeModeFilter');

    if (wrapBulan) wrapBulan.style.display = 'none';
    if (wrapTriwulan) wrapTriwulan.style.display = 'none';
    if (wrapCustom) wrapCustom.style.display = 'none';
    if (badgeMode) badgeMode.classList.remove('custom-mode', 'triwulan-mode');

    if (mode === 'bulan') {
        if (wrapBulan) wrapBulan.style.display = 'flex';
        if (badgeMode) badgeMode.textContent = '🗓️ Mode Bulanan';
    } else if (mode === 'triwulan') {
        if (wrapTriwulan) wrapTriwulan.style.display = 'flex';
        if (wrapBulan) wrapBulan.style.display = 'flex';
        const fb = document.getElementById('filterBulan');
        if (fb) fb.style.display = 'none';
        if (badgeMode) {
            badgeMode.textContent = '📆 Mode Triwulan';
            badgeMode.classList.add('triwulan-mode');
        }
        updateDataBulan();
        return;
    } else {
        if (wrapCustom) wrapCustom.style.display = 'flex';
        if (badgeMode) {
            badgeMode.textContent = '⏱️ Mode Rentang Tanggal';
            badgeMode.classList.add('custom-mode');
        }
    }
    const fb = document.getElementById('filterBulan');
    if (fb) fb.style.display = '';
    updateDataBulan();
}

function backupDatabase() {
    database.ref('pasienEdelweis').once('value', (snapshot) => {
        const data = snapshot.val() || [];
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Backup_Database_Edelweis_${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    });
}

function restoreDatabase(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const parsedData = JSON.parse(e.target.result);
            if (Array.isArray(parsedData)) {
                if (confirm(`Memuat file backup dengan ${parsedData.length} data pasien ke Firebase. Timpa data online saat ini?`)) {
                    database.ref('pasienEdelweis').set(parsedData).then(() => {
                        alert("Restore database online berhasil dilakukan!");
                    });
                }
            } else {
                alert("Format file JSON tidak valid.");
            }
        } catch (err) {
            alert("Gagal membaca file JSON.");
        }
    };
    reader.readAsText(file);
    event.target.value = '';
}

function bersihkanDataLalu() {
    if (confirm("Apakah Anda yakin ingin menghapus semua data pasien di database online yang usianya sudah lebih dari 10 tahun ke belakang?")) {
        database.ref('pasienEdelweis').once('value', (snapshot) => {
            const listPasien = snapshot.val() || [];
            const tahunSekarang = new Date().getFullYear();
            const batasTahunMin = tahunSekarang - 10;

            let dataBaru = listPasien.filter(p => {
                if (!p.tglMasuk || p.tglMasuk === '-') return true;
                const parts = p.tglMasuk.split('/');
                if (parts.length === 3) {
                    return parseInt(parts[2], 10) >= batasTahunMin;
                }
                return true;
            });

            database.ref('pasienEdelweis').set(dataBaru).then(() => {
                alert("Pembersihan data lama di database online berhasil dilakukan!");
            });
        });
    }
}

function cetakLaporanRuangan() {
    const userAktif = localStorage.getItem('loggedInUser') || 'Petugas';
    const elPetugas = document.getElementById('namaPetugasCetak');
    if (elPetugas) elPetugas.textContent = userAktif;

    const tglSkrg = new Date();
    const options = { day: 'numeric', month: 'long', year: 'numeric' };
    const elTgl = document.getElementById('tanggalCetakHariIni');
    if (elTgl) elTgl.textContent = tglSkrg.toLocaleDateString('id-ID', options);

    window.print();
}

function handleLogin(event) {
    event.preventDefault();
    const elUserInput = document.getElementById('loginUsername');
    const username = elUserInput ? elUserInput.value : 'Petugas';

    localStorage.setItem('isLoggedIn', 'true');
    localStorage.setItem('loggedInUser', username);
    const elLogged = document.getElementById('loggedInUser');
    if (elLogged) elLogged.textContent = username;

    const authApp = document.getElementById('authApp');
    if (authApp) {
        authApp.style.transition = 'opacity 0.4s ease, transform 0.4s ease';
        authApp.style.opacity = '0';
        authApp.style.transform = 'scale(0.95)';

        setTimeout(() => {
            authApp.style.display = 'none';
            const mainApp = document.getElementById('mainApp');
            if (mainApp) {
                mainApp.style.display = 'block';
                setTimeout(() => mainApp.classList.add('show'), 50);
            }
            updateDataBulan();
        }, 400);
    } else {
        window.location.href = 'index.html';
    }
}

function handleLogout() {
    localStorage.removeItem('isLoggedIn');
    localStorage.removeItem('loggedInUser');

    const mainApp = document.getElementById('mainApp');
    const authApp = document.getElementById('authApp');
    if (mainApp && authApp) {
        mainApp.classList.remove('show');
        setTimeout(() => {
            mainApp.style.display = 'none';
            authApp.style.display = 'flex';
            authApp.style.opacity = '1';
            authApp.style.transform = 'scale(1)';
            const passEl = document.getElementById('loginPassword');
            if (passEl) passEl.value = '';
        }, 400);
    } else {
        window.location.href = 'login.html';
    }
}

function handleRegister(event) {
    event.preventDefault();
    const regEl = document.getElementById('regUsername');
    const username = regEl ? regEl.value : 'Pengguna';
    alert('Pendaftaran Berhasil untuk username: ' + username + '. Silakan masuk!');
    switchAuthTab('login');
}

function formatTitleCase(str) {
    if (!str) return '';
    return String(str)
        .toLowerCase()
        .replace(/(^|[\s.\/\-])([a-z0-9])/g, (match, sep, ch) => sep + ch.toUpperCase());
}

function exportKeExcel() {
    const table = document.getElementById('tabelDataPasien');
    if (!table) return;
    let html = table.outerHTML;

    html = html.replace(/<span class="badge[^>]*>(.*?)<\/span>/g, '$1');
    html = html.replace(/⚠️<small>\(Long-Stay\)<\/small>/g, '');

    const blob = new Blob(['\ufeff' + html], { type: 'application/vnd.ms-excel' });
    const mode = (document.getElementById('filterMode') || {}).value || 'bulan';
    let labelFile = '';
    if (mode === 'bulan') {
        const fb = document.getElementById('filterBulan');
        const ft = document.getElementById('filterTahun');
        labelFile = `${fb ? fb.options[fb.selectedIndex].text : 'Bulan'}_${ft ? ft.value : '2026'}`;
    } else if (mode === 'triwulan') {
        const ftw = document.getElementById('filterTriwulan');
        const ft = document.getElementById('filterTahun');
        labelFile = `Triwulan_${ftw ? ftw.value : '1'}_${ft ? ft.value : '2026'}`;
    } else {
        const ta = document.getElementById('filterTglAwal');
        const tk = document.getElementById('filterTglAkhir');
        labelFile = `${ta ? ta.value : 'awal'}_s.d_${tk ? tk.value : 'akhir'}`;
    }

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Data_Pasien_Ruang_Edelweis_${labelFile}.xls`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

function setCell(ws, r, c, value, type = 's', style = {}) {
    const addr = XLSX.utils.encode_cell({ r, c });
    const cell = { v: value, t: type, s: style };
    ws[addr] = cell;
    return cell;
}

function mergeRange(ws, r1, c1, r2, c2) {
    if (!ws['!merges']) ws['!merges'] = [];
    ws['!merges'].push({ s: { r: r1, c: c1 }, e: { r: r2, c: c2 } });
}

function applyBorderToRange(ws, r1, c1, r2, c2, borderObj, extraStyle = {}) {
    for (let r = r1; r <= r2; r++) {
        for (let c = c1; c <= c2; c++) {
            const addr = XLSX.utils.encode_cell({ r, c });
            if (!ws[addr]) {
                ws[addr] = { v: '', t: 's', s: {} };
            }
            ws[addr].s = Object.assign({}, ws[addr].s || {}, extraStyle, { border: borderObj });
        }
    }
}

function buatSheetMutuRapi(indeksFilter = null) {
    const { bulanVal, tahunVal } = getPeriodeMutuAktif();
    const namaBulanList = ['JANUARI', 'FEBRUARI', 'MARET', 'APRIL', 'MEI', 'JUNI', 'JULI', 'AGUSTUS', 'SEPTEMBER', 'OKTOBER', 'NOVEMBER', 'DESEMBER'];
    const namaBulan = namaBulanList[bulanVal - 1] || 'NOVEMBER';
    const jmlHari = new Date(tahunVal, bulanVal, 0).getDate();

    const colTotal = 3 + jmlHari;
    const lastCol = colTotal;

    const thinBorder = {
        top: { style: 'thin', color: { rgb: '334155' } },
        bottom: { style: 'thin', color: { rgb: '334155' } },
        left: { style: 'thin', color: { rgb: '334155' } },
        right: { style: 'thin', color: { rgb: '334155' } }
    };

    const titleStyle = {
        font: { name: 'Calibri', sz: 13, bold: true, color: { rgb: '0F172A' } },
        alignment: { horizontal: 'center', vertical: 'center' }
    };

    const metaLabelStyle = {
        font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '0F172A' } },
        alignment: { horizontal: 'left', vertical: 'center' },
        fill: { fgColor: { rgb: 'F1F5F9' } }
    };

    const metaValStyle = {
        font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '0F172A' } },
        alignment: { horizontal: 'left', vertical: 'center' }
    };

    const headerStyle = {
        font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '0F172A' } },
        alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
        fill: { fgColor: { rgb: 'E2E8F0' } }
    };

    const numDenumStyle = {
        font: { name: 'Calibri', sz: 10, bold: false, color: { rgb: '1E293B' } },
        alignment: { horizontal: 'center', vertical: 'center' }
    };

    const persenStyle = {
        font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '0F766E' } },
        alignment: { horizontal: 'center', vertical: 'center' },
        fill: { fgColor: { rgb: 'F0FDFA' } }
    };

    const totalStyle = {
        font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: '0F172A' } },
        alignment: { horizontal: 'center', vertical: 'center' },
        fill: { fgColor: { rgb: 'F8FAFC' } }
    };

    const ws = {};
    const rowsHeight = [];

    setCell(ws, 0, 0, 'INDIKATOR MUTU UNIT', 's', titleStyle);
    mergeRange(ws, 0, 0, 0, lastCol);
    rowsHeight[0] = { hpt: 22 };

    setCell(ws, 1, 0, 'R. EDELWEIS', 's', titleStyle);
    mergeRange(ws, 1, 0, 1, lastCol);
    rowsHeight[1] = { hpt: 20 };

    rowsHeight[2] = { hpt: 10 };

    const metaRows = [
        { r: 3, label: 'RUANG', val: 'EDELWEIS' },
        { r: 4, label: 'BULAN', val: namaBulan },
        { r: 5, label: 'TAHUN', val: String(tahunVal) }
    ];
    metaRows.forEach(m => {
        setCell(ws, m.r, 0, m.label, 's', metaLabelStyle);
        mergeRange(ws, m.r, 0, m.r, 1);
        setCell(ws, m.r, 2, m.val, 's', metaValStyle);
        mergeRange(ws, m.r, 2, m.r, 6);
        applyBorderToRange(ws, m.r, 0, m.r, 6, thinBorder);
        rowsHeight[m.r] = { hpt: 18 };
    });

    rowsHeight[6] = { hpt: 10 };

    const rHdr1 = 7;
    const rHdr2 = 8;
    rowsHeight[rHdr1] = { hpt: 20 };
    rowsHeight[rHdr2] = { hpt: 18 };

    setCell(ws, rHdr1, 0, 'NO', 's', headerStyle);
    mergeRange(ws, rHdr1, 0, rHdr2, 0);

    setCell(ws, rHdr1, 1, 'INDIKATOR', 's', headerStyle);
    mergeRange(ws, rHdr1, 1, rHdr2, 1);

    setCell(ws, rHdr1, 2, 'N/D', 's', headerStyle);
    mergeRange(ws, rHdr1, 2, rHdr2, 2);

    setCell(ws, rHdr1, 3, 'TANGGAL', 's', headerStyle);
    mergeRange(ws, rHdr1, 3, rHdr1, 3 + jmlHari - 1);

    for (let d = 1; d <= jmlHari; d++) {
        setCell(ws, rHdr2, 2 + d, d, 'n', headerStyle);
    }

    setCell(ws, rHdr1, colTotal, 'TOTAL', 's', headerStyle);
    mergeRange(ws, rHdr1, colTotal, rHdr2, colTotal);

    applyBorderToRange(ws, rHdr1, 0, rHdr2, lastCol, thinBorder, headerStyle);

    let indikatorLoop = indeksFilter !== null ? [semuaIndikatorMutu[indeksFilter - 1]] : semuaIndikatorMutu;
    let currRow = 9;

    indikatorLoop.forEach((ind, idx) => {
        let realNo = indeksFilter !== null ? indeksFilter : (idx + 1);
        let idKey = ind.id;
        let namaIndikatorText = `${ind.id} - ${ind.nama}`;

        let rNum = currRow;
        let rDen = currRow + 1;
        let rPct = currRow + 2;

        rowsHeight[rNum] = { hpt: 18 };
        rowsHeight[rDen] = { hpt: 18 };
        rowsHeight[rPct] = { hpt: 18 };

        setCell(ws, rNum, 0, realNo, 'n', {
            font: { name: 'Calibri', sz: 10, bold: true },
            alignment: { horizontal: 'center', vertical: 'center' }
        });
        mergeRange(ws, rNum, 0, rPct, 0);

        setCell(ws, rNum, 1, namaIndikatorText, 's', {
            font: { name: 'Calibri', sz: 10, bold: true },
            alignment: { horizontal: 'left', vertical: 'center', wrapText: true }
        });
        mergeRange(ws, rNum, 1, rPct, 1);

        setCell(ws, rNum, 2, 'NUM', 's', {
            font: { name: 'Calibri', sz: 9.5, bold: true },
            alignment: { horizontal: 'center', vertical: 'center' }
        });
        setCell(ws, rDen, 2, 'DENUM', 's', {
            font: { name: 'Calibri', sz: 9.5, bold: true },
            alignment: { horizontal: 'center', vertical: 'center' }
        });
        setCell(ws, rPct, 2, '%', 's', persenStyle);

        let sumNum = 0;
        let sumDenum = 0;

        for (let d = 1; d <= jmlHari; d++) {
            const colIdx = 2 + d;
            const inpNum = document.getElementById(`mutu-${idKey}-${d}-NUM`);
            const inpDen = document.getElementById(`mutu-${idKey}-${d}-DENUM`);
            const tdPct = document.getElementById(`val-${idKey}-${d}`);

            const vNum = parseFloat(inpNum ? inpNum.value : 0) || 0;
            const vDen = parseFloat(inpDen ? inpDen.value : 0) || 0;
            const vPctStr = tdPct ? tdPct.textContent.trim() : '0%';

            sumNum += vNum;
            sumDenum += vDen;

            setCell(ws, rNum, colIdx, vNum, 'n', numDenumStyle);
            setCell(ws, rDen, colIdx, vDen, 'n', numDenumStyle);
            setCell(ws, rPct, colIdx, vPctStr, 's', persenStyle);
        }

        const totalPctEl = document.getElementById(`total-persen-${idKey}`);
        const totalPctStr = totalPctEl ? totalPctEl.textContent.trim() : '0%';

        setCell(ws, rNum, colTotal, sumNum, 'n', totalStyle);
        setCell(ws, rDen, colTotal, sumDenum, 'n', totalStyle);
        setCell(ws, rPct, colTotal, totalPctStr, 's', persenStyle);

        applyBorderToRange(ws, rNum, 0, rPct, lastCol, thinBorder);

        currRow += 3;
    });

    currRow += 1;
    rowsHeight[currRow - 1] = { hpt: 12 };

    const signTitleRow = currRow;
    const signSpace1 = currRow + 1;
    const signSpace2 = currRow + 2;
    const signNameRow = currRow + 3;

    rowsHeight[signTitleRow] = { hpt: 18 };
    rowsHeight[signSpace1] = { hpt: 18 };
    rowsHeight[signSpace2] = { hpt: 18 };
    rowsHeight[signNameRow] = { hpt: 20 };

    const signStyle = {
        font: { name: 'Calibri', sz: 10, bold: false },
        alignment: { horizontal: 'center', vertical: 'center' }
    };
    const signBoldStyle = {
        font: { name: 'Calibri', sz: 10, bold: true },
        alignment: { horizontal: 'center', vertical: 'center' }
    };

    const picIndex = (realNo) => (realNo - 1) % daftarPerawatPIC.length;

    if (indeksFilter === null) {
        const midStart = Math.max(2, Math.floor(lastCol / 2) - 4);
        const midEnd = Math.min(lastCol, midStart + 7);

        setCell(ws, signTitleRow, midStart, 'Kepala Ruangan', 's', signStyle);
        mergeRange(ws, signTitleRow, midStart, signTitleRow, midEnd);
        mergeRange(ws, signSpace1, midStart, signSpace2, midEnd);

        setCell(ws, signNameRow, midStart, '( Sinem, S.Kep.Ners )', 's', signBoldStyle);
        mergeRange(ws, signNameRow, midStart, signNameRow, midEnd);
    } else {
        const kaEnd = Math.min(6, lastCol - 6);
        const pic1Start = kaEnd + 1;
        const pic1End = Math.max(pic1Start, Math.floor((pic1Start + lastCol) / 2) - 1);
        const pic2Start = pic1End + 1;
        const pic2End = lastCol;

        const pasanganPIC = daftarPerawatPIC[picIndex(indeksFilter)];
        const pic1 = pasanganPIC[0];
        const pic2 = pasanganPIC[1];

        setCell(ws, signTitleRow, 0, 'Kepala Ruangan', 's', signStyle);
        mergeRange(ws, signTitleRow, 0, signTitleRow, kaEnd);
        mergeRange(ws, signSpace1, 0, signSpace2, kaEnd);
        setCell(ws, signNameRow, 0, '( Sinem, S.Kep.Ners )', 's', signBoldStyle);
        mergeRange(ws, signNameRow, 0, signNameRow, kaEnd);

        setCell(ws, signTitleRow, pic1Start, 'PIC 1', 's', signStyle);
        mergeRange(ws, signTitleRow, pic1Start, signTitleRow, pic1End);
        mergeRange(ws, signSpace1, pic1Start, signSpace2, pic1End);
        setCell(ws, signNameRow, pic1Start, pic1, 's', signBoldStyle);
        mergeRange(ws, signNameRow, pic1Start, signNameRow, pic1End);

        setCell(ws, signTitleRow, pic2Start, 'PIC 2', 's', signStyle);
        mergeRange(ws, signTitleRow, pic2Start, signTitleRow, pic2End);
        mergeRange(ws, signSpace1, pic2Start, signSpace2, pic2End);
        setCell(ws, signNameRow, pic2Start, pic2, 's', signBoldStyle);
        mergeRange(ws, signNameRow, pic2Start, signNameRow, pic2End);
    }

    const cols = [
        { wch: 5 },
        { wch: 44 },
        { wch: 8 }
    ];
    for (let d = 1; d <= jmlHari; d++) {
        cols.push({ wch: 6.2 });
    }
    cols.push({ wch: 10 });

    ws['!cols'] = cols;
    ws['!rows'] = rowsHeight;
    ws['!ref'] = XLSX.utils.encode_range({ r: 0, c: 0 }, { r: signNameRow, c: lastCol });
    ws['!pageSetup'] = {
        orientation: 'landscape',
        paperSize: 9,
        fitToWidth: 1,
        fitToHeight: 0
    };
    ws['!sheetViews'] = [{ showGridLines: true }];

    return ws;
}

function exportMutuMultiTabExcel() {
    const { bulanVal, tahunVal } = getPeriodeMutuAktif();
    const namaBulanList = ['JANUARI', 'FEBRUARI', 'MARET', 'APRIL', 'MEI', 'JUNI', 'JULI', 'AGUSTUS', 'SEPTEMBER', 'OKTOBER', 'NOVEMBER', 'DESEMBER'];
    const namaBulan = namaBulanList[bulanVal - 1] || 'NOVEMBER';

    const wb = XLSX.utils.book_new();

    const wsMaster = buatSheetMutuRapi(null);
    XLSX.utils.book_append_sheet(wb, wsMaster, 'Indikator Mutu Keseluruhan');

    const namaTabList = [
        'N1 Identifikasi Pasien',
        'N2 Hand Hygine',
        'N3 Decubitus',
        'N4 Kesalahan Obat',
        'N5 Resiko Jatuh',
        'N6 Kepuasan Pasien',
        'U1 Pulang Paksa',
        'P1 Prioritas Identifikasi',
        'P2 SBAR TBAK 1x24 Jam',
        'P3 Prioritas Jatuh'
    ];

    semuaIndikatorMutu.forEach((indObj, idx) => {
        const wsSub = buatSheetMutuRapi(idx + 1);
        XLSX.utils.book_append_sheet(wb, wsSub, namaTabList[idx] || indObj.id);
    });

    XLSX.writeFile(wb, `Indikator_Mutu_Ruang_Edelweis_${namaBulan}_${tahunVal}.xlsx`, { cellStyles: true });
}

function formatTglKetik(input) {
    let v = input.value.replace(/\D/g, '');
    if (v.length > 8) v = v.substring(0, 8);
    if (v.length >= 5) {
        input.value = `${v.substring(0, 2)}/${v.substring(2, 4)}/${v.substring(4)}`;
    } else if (v.length >= 3) {
        input.value = `${v.substring(0, 2)}/${v.substring(2)}`;
    } else {
        input.value = v;
    }
}

function konversiKeDDMMYYYY(tglYMD) {
    if (!tglYMD) return '-';
    const parts = tglYMD.split('-');
    if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
    return tglYMD;
}

function konversiKeYYYYMMDD(tglDMY) {
    if (!tglDMY || tglDMY === '-') return '';
    const parts = tglDMY.split('/');
    if (parts.length === 3) return `${parts[2]}-${parts[1]}-${parts[0]}`;
    return '';
}

function singkatDokter(namaLengkap) {
    if (!namaLengkap) return '-';
    return String(namaLengkap).replace('Septyuni Permadi', 'Septyuni').replace('Kusumasari', 'K').replace('Moh Ishaq', 'M Ishaq').replace('Rengganis', 'R').replace('Risyad Pradana', 'Risyad').replace('Anggita Tri Yurisworo', 'Anggita');
}

function singkatStatusPasien(status) {
    if (!status) return '-';
    return String(status).replace('Pasien baru IGD', 'Baru IGD').replace('Pasien Lama IGD', 'Lama IGD').replace('Pasien Baru Poliklinik', 'Baru Poli').replace('Pasien Lama Poliklinik', 'Lama Poli');
}

function terapkanFilterCepatTabel() {
    const cariEl = document.getElementById('inputCariPasien');
    const rawatEl = document.getElementById('filterCepatStatusRawat');
    const bayarEl = document.getElementById('filterCepatBayar');

    const keyword = (cariEl ? cariEl.value : '').toLowerCase().trim();
    const filterRawat = rawatEl ? rawatEl.value : 'ALL';
    const filterBayar = bayarEl ? bayarEl.value : 'ALL';

    const rows = document.querySelectorAll('#tabelPasienBody tr');
    let urut = 1;

    rows.forEach(row => {
        const inPeriode = row.getAttribute('data-inperiode') === 'true';
        if (!inPeriode) {
            row.style.display = 'none';
            return;
        }

        const statusKeluarTxt = row.cells[10].textContent.trim();
        const isMasihDirawat = statusKeluarTxt === 'Masih di rawat' || statusKeluarTxt === '-';

        let cocokRawat = true;
        if (filterRawat === 'DIRAWAT') cocokRawat = isMasihDirawat;
        else if (filterRawat === 'KELUAR') cocokRawat = !isMasihDirawat;

        const bayarTxt = row.cells[6].textContent.trim();
        const cocokBayar = (filterBayar === 'ALL') || (bayarTxt === filterBayar);

        const cocokCari = !keyword || row.textContent.toLowerCase().includes(keyword);

        if (cocokRawat && cocokBayar && cocokCari) {
            row.style.display = '';
            row.cells[0].textContent = urut++;
        } else {
            row.style.display = 'none';
        }
    });
}

function perbaruiIndikatorAmbangBatas(borNum, alosNum, toiNum) {
    const isBorIdeal = borNum >= 60 && borNum <= 85;
    const isAlosIdeal = alosNum >= 6 && alosNum <= 9;
    const isToiIdeal = toiNum >= 1 && toiNum <= 3;

    const cardBOR = document.getElementById('cardBOR');
    const badgeBOR = document.getElementById('statusAmbangBOR');
    if (cardBOR) {
        cardBOR.classList.remove('status-ideal', 'status-nonideal');
        cardBOR.classList.add(isBorIdeal ? 'status-ideal' : 'status-nonideal');
    }
    if (badgeBOR) {
        badgeBOR.className = 'ambang-badge ' + (isBorIdeal ? 'ideal' : 'nonideal');
        badgeBOR.textContent = isBorIdeal ? '✓ Ideal (60% - 85%)' : '! Di Luar Ideal (60% - 85%)';
    }

    const cardALOS = document.getElementById('cardALOS');
    const badgeALOS = document.getElementById('statusAmbangALOS');
    if (cardALOS) {
        cardALOS.classList.remove('status-ideal', 'status-nonideal');
        cardALOS.classList.add(isAlosIdeal ? 'status-ideal' : 'status-nonideal');
    }
    if (badgeALOS) {
        badgeALOS.className = 'ambang-badge ' + (isAlosIdeal ? 'ideal' : 'nonideal');
        badgeALOS.textContent = isAlosIdeal ? '✓ Ideal (6 - 9 Hari)' : '! Di Luar Standar Ideal (6 - 9 Hari)';
    }

    const cardTOI = document.getElementById('cardTOI');
    const badgeTOI = document.getElementById('statusAmbangTOI');
    if (cardTOI) {
        cardTOI.classList.remove('status-ideal', 'status-nonideal');
        cardTOI.classList.add(isToiIdeal ? 'status-ideal' : 'status-nonideal');
    }
    if (badgeTOI) {
        badgeTOI.className = 'ambang-badge ' + (isToiIdeal ? 'ideal' : 'nonideal');
        badgeTOI.textContent = isToiIdeal ? '✓ Ideal (1 - 3 Hari)' : '! Di Luar Standar Ideal (1 - 3 Hari)';
    }
}

function hitungLamaRawatOtomatis() {
    const tglMasukEl = document.getElementById('pTglMasuk');
    const tglKeluarEl = document.getElementById('pTglKeluar');
    const lamaEl = document.getElementById('pLamaRawat');
    if (!tglMasukEl || !lamaEl) return;

    const tglMasukVal = tglMasukEl.value;
    const tglKeluarVal = tglKeluarEl ? tglKeluarEl.value : '';

    if (tglMasukVal) {
        const partsMasuk = tglMasukVal.split('-');
        const masuk = new Date(partsMasuk[0], partsMasuk[1] - 1, partsMasuk[2]);

        let batasAkhir;
        if (tglKeluarVal) {
            const partsKeluar = tglKeluarVal.split('-');
            batasAkhir = new Date(partsKeluar[0], partsKeluar[1] - 1, partsKeluar[2]);
        } else {
            const skrg = new Date();
            batasAkhir = new Date(skrg.getFullYear(), skrg.getMonth(), skrg.getDate());
        }

        let selisihHari = Math.floor((batasAkhir.getTime() - masuk.getTime()) / (1000 * 3600 * 24)) + 1;
        if (selisihHari < 1) selisihHari = 1;

        lamaEl.value = selisihHari;
    } else {
        lamaEl.value = 0;
    }
}

function switchAuthTab(tab) {
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    if (!loginForm || !registerForm) return;

    if (tab === 'login') {
        document.querySelectorAll('.tab-btn')[0].classList.add('active');
        registerForm.style.opacity = '0';
        setTimeout(() => {
            registerForm.classList.remove('active');
            loginForm.classList.add('active');
            loginForm.style.opacity = '1';
        }, 200);
    } else {
        document.querySelectorAll('.tab-btn')[1].classList.add('active');
        loginForm.style.opacity = '0';
        setTimeout(() => {
            loginForm.classList.remove('active');
            registerForm.classList.add('active');
            registerForm.style.opacity = '1';
        }, 200);
    }
}

function switchPage(pageId, btn) {
    document.querySelectorAll('.app-page').forEach(page => {
        page.style.opacity = '0';
        page.style.transform = 'translateY(15px)';
        page.classList.remove('active');
    });
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));

    const targetPage = document.getElementById(pageId);
    if (targetPage) {
        setTimeout(() => {
            targetPage.classList.add('active');
            setTimeout(() => {
                targetPage.style.opacity = '1';
                targetPage.style.transform = 'translateY(0)';
                if (pageId === 'pageMutu') {
                    hitungTotalMutuHarian();
                }
            }, 50);
        }, 200);
    }

    if (btn) btn.classList.add('active');
}

function togglePassword(inputId, btn) {
    const input = document.getElementById(inputId);
    if (!input) return;
    if (input.type === 'password') {
        input.type = 'text';
        btn.textContent = '🙈';
    } else {
        input.type = 'password';
        btn.textContent = '👁️';
    }
}

function hitungUsiaOtomatis() {
    const tglEl = document.getElementById('pTglLahir');
    const usiaEl = document.getElementById('pUsia');
    if (!tglEl || !usiaEl) return;
    const tglVal = tglEl.value;
    if (tglVal.length !== 10) return;

    const parts = tglVal.split('/');
    const tglLahir = new Date(parseInt(parts[2]), parseInt(parts[1]) - 1, parseInt(parts[0]));
    const hariIni = new Date();

    let tahun = hariIni.getFullYear() - tglLahir.getFullYear();
    let bulan = hariIni.getMonth() - tglLahir.getMonth();

    if (bulan < 0 || (bulan === 0 && hariIni.getDate() < tglLahir.getDate())) {
        tahun--;
        bulan += 12;
    }

    if (!isNaN(tahun) && !isNaN(bulan) && tahun >= 0) {
        usiaEl.value = `${tahun} Thn ${bulan} Bln`;
    }
}

function pilihPasienUntukEdit(tr) {
    barisSedangDiedit = tr;

    document.getElementById('pNama').value = formatTitleCase(tr.cells[1].textContent.replace(/⚠️.*$/, '').trim());
    document.getElementById('pRM').value = tr.cells[2].textContent.trim();
    document.getElementById('pTglLahir').value = tr.cells[3].textContent.trim();
    document.getElementById('pUsia').value = tr.cells[4].textContent.trim();
    document.getElementById('pTglMasuk').value = konversiKeYYYYMMDD(tr.cells[5].textContent.trim());
    document.getElementById('pStatusBayar').value = tr.cells[6].textContent.trim();
    document.getElementById('pStatusPasien').value = tr.getAttribute('data-statuspasien') || tr.cells[7].textContent.trim();
    document.getElementById('pDokter').value = tr.getAttribute('data-dokter') || tr.cells[8].textContent.trim();
    document.getElementById('pTglKeluar').value = konversiKeYYYYMMDD(tr.cells[9].textContent.trim());
    document.getElementById('pStatusKeluar').value = tr.cells[10].textContent.trim();
    document.getElementById('pLamaRawat').value = parseInt(tr.cells[11].textContent) || 0;
    document.getElementById('pDiagnosa').value = tr.cells[12].textContent.trim();
    document.getElementById('pPenanggungJawab').value = tr.cells[13].textContent.trim() === '-' ? '' : tr.cells[13].textContent.trim();

    validasiStatusKeluarRealtime();

    const formTitle = document.getElementById('formTitle');
    const btnSimpan = document.getElementById('btnSimpan');
    const btnHapus = document.getElementById('btnHapus');
    const btnBatal = document.getElementById('btnBatal');
    if (formTitle) formTitle.textContent = '✏️ Edit / Hapus Data Pasien';
    if (btnSimpan) btnSimpan.textContent = 'Perbarui Data Pasien';
    if (btnHapus) btnHapus.style.display = 'block';
    if (btnBatal) btnBatal.style.display = 'block';

    window.scrollTo({ top: 350, behavior: 'smooth' });
}

function hapusPasienDipilih() {
    if (barisSedangDiedit) {
        const namaPasien = formatTitleCase(barisSedangDiedit.cells[1].textContent.replace(/⚠️.*$/, '').trim());
        if (confirm(`Apakah Anda yakin ingin menghapus data pasien ${namaPasien}?`)) {
            barisSedangDiedit.remove();
            simpanDataPasienKeFirebase();
            alert(`Data pasien ${namaPasien} berhasil dihapus!`);
            batalEdit();
        }
    }
}

function batalEdit() {
    barisSedangDiedit = null;
    const form = document.getElementById('formPasien');
    if (form) form.reset();
    const pUsia = document.getElementById('pUsia');
    const pLama = document.getElementById('pLamaRawat');
    if (pUsia) pUsia.value = '';
    if (pLama) pLama.value = 0;
    validasiStatusKeluarRealtime();
    const formTitle = document.getElementById('formTitle');
    const btnSimpan = document.getElementById('btnSimpan');
    const btnHapus = document.getElementById('btnHapus');
    const btnBatal = document.getElementById('btnBatal');
    if (formTitle) formTitle.textContent = '+ Input Data Pasien Baru (Ruang Edelweis)';
    if (btnSimpan) btnSimpan.textContent = 'Simpan Data Pasien';
    if (btnHapus) btnHapus.style.display = 'none';
    if (btnBatal) btnBatal.style.display = 'none';
}

function tambahPasien(event) {
    event.preventDefault();

    hitungLamaRawatOtomatis();

    const nama = formatTitleCase(document.getElementById('pNama').value);
    const rm = document.getElementById('pRM').value;
    const tglLahir = document.getElementById('pTglLahir').value;
    const usia = document.getElementById('pUsia').value;
    const tglMasukInput = document.getElementById('pTglMasuk').value;
    const statusBayar = document.getElementById('pStatusBayar').value;
    const statusPasien = document.getElementById('pStatusPasien').value;
    const dokter = document.getElementById('pDokter').value;
    const tglKeluarInput = document.getElementById('pTglKeluar').value;
    const statusKeluar = document.getElementById('pStatusKeluar').value;
    const lamaRawat = document.getElementById('pLamaRawat').value;
    const diagnosa = document.getElementById('pDiagnosa').value;
    const penanggungJawab = document.getElementById('pPenanggungJawab').value || '-';

    if (tglMasukInput && tglKeluarInput && tglKeluarInput < tglMasukInput) {
        alert('Tanggal Keluar tidak boleh lebih awal dari Tanggal Masuk!');
        return;
    }

    if (tglKeluarInput && (!statusKeluar || statusKeluar === 'Masih di rawat')) {
        alert('Jika Tanggal Keluar sudah diisi, Status Keluar tidak boleh "Masih di rawat". Silakan pilih status keluar yang sesuai.');
        document.getElementById('pStatusKeluar').focus();
        return;
    }

    const tglMasukFormatted = konversiKeDDMMYYYY(tglMasukInput);
    const tglKeluarFormatted = konversiKeDDMMYYYY(tglKeluarInput);

    let badgeStatusKeluar = 'badge-info';
    if (statusKeluar === 'Pulang Izin Dokter') badgeStatusKeluar = 'badge-success';
    else if (statusKeluar === 'Pulang Paksa') badgeStatusKeluar = 'badge-warning';
    else if (statusKeluar === 'Meninggal Dunia') badgeStatusKeluar = 'badge-danger';
    else if (statusKeluar.includes('Rujuk')) badgeStatusKeluar = 'badge-warning';
    else if (statusKeluar.includes('Pindah Ke')) badgeStatusKeluar = 'badge-warning';

    const rawLamaAngka = parseInt(lamaRawat) || 0;
    let isLongStay = (statusKeluar === 'Masih di rawat' || statusKeluar === '-') && rawLamaAngka > 10;

    const rowHtml = `
        <td></td>
        <td><strong>${nama}</strong> ${isLongStay ? '⚠️<small>(Long-Stay)</small>' : ''}</td>
        <td class="nowrap">${rm}</td>
        <td class="nowrap">${tglLahir}</td>
        <td class="nowrap">${usia}</td>
        <td class="nowrap">${tglMasukFormatted}</td>
        <td>${statusBayar}</td>
        <td><span class="badge badge-info">${singkatStatusPasien(statusPasien)}</span></td>
        <td>${singkatDokter(dokter)}</td>
        <td class="nowrap">${tglKeluarFormatted}</td>
        <td><span class="badge ${badgeStatusKeluar}">${statusKeluar}</span></td>
        <td class="nowrap">${lamaRawat} Hari</td>
        <td>${diagnosa}</td>
        <td>${penanggungJawab}</td>
    `;

    if (barisSedangDiedit) {
        barisSedangDiedit.innerHTML = rowHtml;
        barisSedangDiedit.setAttribute('data-dokter', dokter);
        barisSedangDiedit.setAttribute('data-statuspasien', statusPasien);
        if (isLongStay) barisSedangDiedit.classList.add('row-long-stay');
        else barisSedangDiedit.classList.remove('row-long-stay');

        alert('Data pasien ' + nama + ' berhasil diperbarui!');
        batalEdit();
    } else {
        const tbody = document.getElementById('tabelPasienBody');
        const newRow = document.createElement('tr');
        if (isLongStay) newRow.classList.add('row-long-stay');
        newRow.setAttribute('ondblclick', 'pilihPasienUntukEdit(this)');
        newRow.setAttribute('data-dokter', dokter);
        newRow.setAttribute('data-statuspasien', statusPasien);
        newRow.innerHTML = rowHtml;
        tbody.appendChild(newRow);

        alert('Data pasien ' + nama + ' berhasil ditambahkan!');
        batalEdit();
    }

    simpanDataPasienKeFirebase();
}

function refreshVisualBayar() {
    renderGrafikBayar(dataBayarTerakhir.bpjs, dataBayarTerakhir.umum, dataBayarTerakhir.jpkm, dataBayarTerakhir.lain);
}

function refreshVisualDiagnosa() {
    renderGrafikDiagnosa(dataDiagnosaTerakhir);
}

function renderRincianChips(containerId, items, satuan = 'Pasien') {
    const box = document.getElementById(containerId);
    if (!box) return;
    if (!items || items.length === 0) {
        box.innerHTML = `<span class="analytics-num-chip">Belum ada data</span>`;
        return;
    }
    box.innerHTML = items.map(it =>
        `<span class="analytics-num-chip"><span>${it.label}:</span><strong>${it.value} ${satuan}</strong></span>`
    ).join('');
}

function renderGrafikBayar(bpjs, umum, jpkm, lain) {
    dataBayarTerakhir = { bpjs, umum, jpkm, lain };
    const totalBayar = bpjs + umum + jpkm + lain;
    const totalEl = document.getElementById('totalAngkaBayar');
    if (totalEl) totalEl.textContent = `${totalBayar} Pasien`;

    renderRincianChips('rincianAngkaBayar', [
        { label: 'BPJS', value: bpjs },
        { label: 'Umum', value: umum },
        { label: 'JPKM', value: jpkm },
        { label: 'Asuransi Lain', value: lain }
    ], 'Pasien');

    const canvasEl = document.getElementById('chartStatusBayar');
    if (!canvasEl || typeof Chart === 'undefined') return;

    if (chartBayarInstance) {
        chartBayarInstance.destroy();
    }

    const modelEl = document.getElementById('modelGrafikBayar');
    const chartType = modelEl ? modelEl.value : 'doughnut';
    const values = [bpjs, umum, jpkm, lain];
    const labels = ['BPJS', 'Umum', 'JPKM', 'Asuransi Lain'];
    const colors = ['#0d9488', '#3b82f6', '#f59e0b', '#8b5cf6'];

    const isCircular = chartType === 'doughnut' || chartType === 'pie';
    const isLine = chartType === 'line';

    chartBayarInstance = new Chart(canvasEl.getContext('2d'), {
        type: chartType,
        data: {
            labels,
            datasets: [{
                label: 'Jumlah Pasien',
                data: values,
                backgroundColor: isLine ? 'rgba(13, 148, 136, 0.2)' : colors,
                borderColor: isLine ? '#0d9488' : (isCircular ? '#ffffff' : colors),
                borderWidth: isCircular ? 2 : (isLine ? 3 : 1),
                tension: 0.3,
                fill: isLine,
                pointRadius: isLine ? 4 : 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: false,
            scales: isCircular ? {} : {
                y: {
                    beginAtZero: true,
                    ticks: { stepSize: 1 }
                }
            },
            plugins: {
                legend: {
                    display: isCircular,
                    position: 'bottom'
                }
            }
        }
    });
}

function renderGrafikDiagnosa(diagMap) {
    dataDiagnosaTerakhir = diagMap || {};
    const sortedDiag = Object.entries(dataDiagnosaTerakhir)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5);

    const totalKasus = sortedDiag.reduce((acc, [, count]) => acc + count, 0);
    const totalEl = document.getElementById('totalAngkaDiagnosa');
    if (totalEl) totalEl.textContent = `${totalKasus} Kasus`;

    const labels = sortedDiag.map(([name]) => name);
    const values = sortedDiag.map(([, count]) => count);

    renderRincianChips(
        'rincianAngkaDiagnosa',
        sortedDiag.map(([label, value]) => ({ label, value })),
        'Kasus'
    );

    const canvasEl = document.getElementById('chartTopDiagnosa');
    if (!canvasEl || typeof Chart === 'undefined') return;

    if (chartDiagnosaInstance) {
        chartDiagnosaInstance.destroy();
    }

    const modelEl = document.getElementById('modelGrafikDiagnosa');
    const selectedModel = modelEl ? modelEl.value : 'bar';
    const isHorizontal = selectedModel === 'horizontalBar';
    const chartType = isHorizontal ? 'bar' : selectedModel;
    const isCircular = chartType === 'doughnut';
    const isLine = chartType === 'line';
    const palette = ['#6366f1', '#0d9488', '#f59e0b', '#ec4899', '#3b82f6'];

    chartDiagnosaInstance = new Chart(canvasEl.getContext('2d'), {
        type: chartType,
        data: {
            labels: labels.length ? labels : ['Belum Ada Data'],
            datasets: [{
                label: 'Jumlah Kasus',
                data: values.length ? values : [0],
                backgroundColor: isLine ? 'rgba(99, 102, 241, 0.2)' : (isCircular ? palette : '#6366f1'),
                borderColor: isCircular ? '#ffffff' : '#4f46e5',
                borderWidth: isCircular ? 2 : (isLine ? 3 : 1),
                tension: 0.3,
                fill: isLine,
                pointRadius: isLine ? 4 : 0
            }]
        },
        options: {
            indexAxis: isHorizontal ? 'y' : 'x',
            responsive: true,
            maintainAspectRatio: false,
            animation: false,
            scales: isCircular ? {} : {
                [isHorizontal ? 'x' : 'y']: {
                    beginAtZero: true,
                    ticks: { stepSize: 1 }
                }
            },
            plugins: {
                legend: {
                    display: isCircular,
                    position: 'bottom'
                }
            }
        }
    });
}

function renderGrafikTrenTahunan(rows, tahunVal) {
    const canvasEl = document.getElementById('chartTrenBulanan');
    if (!canvasEl || typeof Chart === 'undefined') return;

    if (chartTrenInstance) {
        chartTrenInstance.destroy();
    }

    const namaBulanSingkat = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Ags', 'Sep', 'Okt', 'Nov', 'Des'];
    const borSeries = [];
    const alosSeries = [];
    const toiSeries = [];

    for (let b = 1; b <= 12; b++) {
        const jmlHariBulan = new Date(tahunVal, b, 0).getDate();
        const awalBulan = new Date(tahunVal, b - 1, 1);
        const akhirBulan = new Date(tahunVal, b - 1, jmlHariBulan, 23, 59, 59, 999);

        let totalHariRawatBln = 0;
        let totalPasienKeluarBln = 0;

        rows.forEach(row => {
            const tglMasukTxt = row.cells[5].textContent.trim();
            const tglKeluarTxt = row.cells[9].textContent.trim();
            if (!tglMasukTxt || tglMasukTxt === '-') return;

            const pMasuk = tglMasukTxt.split('/');
            const tMasuk = new Date(pMasuk[2], pMasuk[1] - 1, pMasuk[0]);

            let tKeluar = null;
            let sudahKeluar = false;
            if (tglKeluarTxt && tglKeluarTxt !== '-') {
                const pKel = tglKeluarTxt.split('/');
                tKeluar = new Date(pKel[2], pKel[1] - 1, pKel[0]);
                sudahKeluar = true;
            }

            const statusKeluarTxt = row.cells[10].textContent.trim();
            const isMasihRawatStatus = statusKeluarTxt === 'Masih di rawat' || statusKeluarTxt === '-';

            const tAkhirEfektif = (sudahKeluar && !isMasihRawatStatus && tKeluar)
                ? tKeluar
                : new Date(tahunVal, b - 1, jmlHariBulan);

            const startOverlap = tMasuk > awalBulan ? tMasuk : awalBulan;
            const endOverlap = tAkhirEfektif < akhirBulan ? tAkhirEfektif : akhirBulan;

            if (startOverlap <= endOverlap) {
                const hariDiBulanIni = Math.floor((endOverlap.getTime() - startOverlap.getTime()) / (1000 * 3600 * 24)) + 1;
                if (hariDiBulanIni > 0) {
                    totalHariRawatBln += hariDiBulanIni;
                }
            }

            if (sudahKeluar && !isMasihRawatStatus && tKeluar && tKeluar >= awalBulan && tKeluar <= akhirBulan) {
                totalPasienKeluarBln++;
            }
        });

        const kapasitasHariBln = KAPASITAS_TT * jmlHariBulan;
        const borBln = kapasitasHariBln > 0 ? parseFloat(((totalHariRawatBln / kapasitasHariBln) * 100).toFixed(2)) : 0;
        const alosBln = totalPasienKeluarBln > 0 ? parseFloat((totalHariRawatBln / totalPasienKeluarBln).toFixed(2)) : 0;
        const toiBln = totalPasienKeluarBln > 0 ? parseFloat(((kapasitasHariBln - totalHariRawatBln) / totalPasienKeluarBln).toFixed(2)) : 0;

        borSeries.push(borBln);
        alosSeries.push(alosBln);
        toiSeries.push(toiBln);
    }

    chartTrenInstance = new Chart(canvasEl.getContext('2d'), {
        type: 'line',
        data: {
            labels: namaBulanSingkat,
            datasets: [
                {
                    label: 'BOR (%)',
                    data: borSeries,
                    borderColor: '#3b82f6',
                    backgroundColor: 'rgba(59, 130, 246, 0.15)',
                    tension: 0.3,
                    borderWidth: 2.5,
                    yAxisID: 'yPersen'
                },
                {
                    label: 'ALOS (Hari)',
                    data: alosSeries,
                    borderColor: '#8b5cf6',
                    backgroundColor: 'rgba(139, 92, 246, 0.15)',
                    tension: 0.3,
                    borderWidth: 2.5,
                    yAxisID: 'yHari'
                },
                {
                    label: 'TOI (Hari)',
                    data: toiSeries,
                    borderColor: '#f59e0b',
                    backgroundColor: 'rgba(245, 158, 11, 0.15)',
                    tension: 0.3,
                    borderWidth: 2.5,
                    yAxisID: 'yHari'
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: false,
            scales: {
                yPersen: {
                    type: 'linear',
                    position: 'left',
                    beginAtZero: true,
                    ticks: { callback: v => v + '%' }
                },
                yHari: {
                    type: 'linear',
                    position: 'right',
                    beginAtZero: true,
                    grid: { drawOnChartArea: false },
                    ticks: { callback: v => v + ' hr' }
                }
            },
            plugins: {
                legend: { position: 'bottom' }
            }
        }
    });
}

function setTextIfExists(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
}

function updateDataBulan() {
    const modeEl = document.getElementById('filterMode');
    const mode = modeEl ? modeEl.value : 'bulan';
    const bulanVal = parseInt((document.getElementById('filterBulan') || {}).value) || 1;
    const tahunVal = parseInt((document.getElementById('filterTahun') || {}).value) || 2026;
    const triwulanVal = parseInt((document.getElementById('filterTriwulan') || {}).value) || 1;
    const tglAwalStr = (document.getElementById('filterTglAwal') || {}).value || '';
    const tglAkhirStr = (document.getElementById('filterTglAkhir') || {}).value || '';

    const namaBulan = [
        'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
        'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ];

    let labelPeriode = '';
    let startDate;
    let endDate;
    let jmlHariPeriode;

    if (mode === 'bulan') {
        labelPeriode = `${namaBulan[bulanVal - 1]} ${tahunVal}`;
        jmlHariPeriode = new Date(tahunVal, bulanVal, 0).getDate();
        startDate = new Date(tahunVal, bulanVal - 1, 1, 0, 0, 0, 0);
        endDate = new Date(tahunVal, bulanVal - 1, jmlHariPeriode, 23, 59, 59, 999);
    } else if (mode === 'triwulan') {
        const bulanAwalTw = (triwulanVal - 1) * 3;
        const bulanAkhirTw = bulanAwalTw + 2;
        const romawi = ['I', 'II', 'III', 'IV'][triwulanVal - 1];
        labelPeriode = `Triwulan ${romawi} (${namaBulan[bulanAwalTw]} - ${namaBulan[bulanAkhirTw]}) ${tahunVal}`;
        startDate = new Date(tahunVal, bulanAwalTw, 1, 0, 0, 0, 0);
        const akhirHariTw = new Date(tahunVal, bulanAkhirTw + 1, 0).getDate();
        endDate = new Date(tahunVal, bulanAkhirTw, akhirHariTw, 23, 59, 59, 999);
        jmlHariPeriode = Math.round((endDate.getTime() - startDate.getTime()) / (1000 * 3600 * 24)) + 1;
    } else {
        const pAwal = tglAwalStr ? tglAwalStr.split('-') : [tahunVal, String(bulanVal).padStart(2, '0'), '01'];
        const pAkhir = tglAkhirStr ? tglAkhirStr.split('-') : [tahunVal, String(bulanVal).padStart(2, '0'), '01'];
        startDate = new Date(parseInt(pAwal[0]), parseInt(pAwal[1]) - 1, parseInt(pAwal[2]), 0, 0, 0, 0);
        endDate = new Date(parseInt(pAkhir[0]), parseInt(pAkhir[1]) - 1, parseInt(pAkhir[2]), 23, 59, 59, 999);

        if (startDate > endDate) {
            const temp = startDate;
            startDate = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate(), 0, 0, 0, 0);
            endDate = new Date(temp.getFullYear(), temp.getMonth(), temp.getDate(), 23, 59, 59, 999);
        }

        jmlHariPeriode = Math.max(1, Math.round((endDate.getTime() - startDate.getTime()) / (1000 * 3600 * 24)) + 1);
        labelPeriode = `${konversiKeDDMMYYYY(startDate.toISOString().split('T')[0])} s/d ${konversiKeDDMMYYYY(endDate.toISOString().split('T')[0])}`;
    }

    setTextIfExists('lblPeriode1', labelPeriode);
    setTextIfExists('lblPeriode2', labelPeriode);
    setTextIfExists('lblPeriodePetugas', labelPeriode);
    setTextIfExists('lblPeriodeAnalytics', labelPeriode);
    setTextIfExists('lblPeriodeTabel', labelPeriode);
    setTextIfExists('lblPeriodeMutu', labelPeriode);
    document.querySelectorAll('.lblPeriodeAkhir').forEach(el => {
        el.textContent = labelPeriode;
    });

    const rows = Array.from(document.querySelectorAll('#tabelPasienBody tr'));

    let totalDirawat = 0;
    let masihDirawat = 0;
    let izinDokter = 0;
    let pulangPaksa = 0;
    let meninggal = 0;
    let rujukMandiri = 0;
    let rujukAntarRS = 0;

    let pindahAnggrek = 0;
    let pindahBougenville = 0;
    let pindahCempaka = 0;
    let pindahDahlia = 0;
    let pindahKebidanan = 0;
    let pindahPerina = 0;
    let pindahICU = 0;

    let totalHariPerawatan = 0;
    let totalPasienKeluar = 0;

    let countBPJS = 0;
    let countUmum = 0;
    let countJPKM = 0;
    let countLain = 0;

    let mapDiagnosa = {};
    let mapDPJP = {};

    rows.forEach(row => {
        const tglMasukTxt = row.cells[5].textContent.trim();
        const tglKeluarTxt = row.cells[9].textContent.trim();
        if (!tglMasukTxt || tglMasukTxt === '-') {
            row.setAttribute('data-inperiode', 'false');
            return;
        }

        const pMasuk = tglMasukTxt.split('/');
        const tMasuk = new Date(pMasuk[2], pMasuk[1] - 1, pMasuk[0]);

        let tKeluar = null;
        let sudahKeluar = false;
        if (tglKeluarTxt && tglKeluarTxt !== '-') {
            const pKel = tglKeluarTxt.split('/');
            tKeluar = new Date(pKel[2], pKel[1] - 1, pKel[0]);
            sudahKeluar = true;
        }

        const statusKeluarTxt = row.cells[10].textContent.trim();
        const isMasihRawatStatus = statusKeluarTxt === 'Masih di rawat' || statusKeluarTxt === '-';

        const isMasukDiPeriode = (tMasuk >= startDate && tMasuk <= endDate);
        const isKeluarDiPeriode = (sudahKeluar && !isMasihRawatStatus && tKeluar >= startDate && tKeluar <= endDate);
        const isSedangDirawatPeriode = (tMasuk <= endDate) && (isMasihRawatStatus || !sudahKeluar || (tKeluar && tKeluar >= startDate));

        const tAkhirEfektif = (sudahKeluar && !isMasihRawatStatus && tKeluar) ? tKeluar : endDate;
        const startOverlap = tMasuk > startDate ? tMasuk : startDate;
        const endOverlap = tAkhirEfektif < endDate ? tAkhirEfektif : endDate;

        if (startOverlap <= endOverlap) {
            const hariDiPeriodeIni = Math.floor((endOverlap.getTime() - startOverlap.getTime()) / (1000 * 3600 * 24)) + 1;
            if (hariDiPeriodeIni > 0) {
                totalHariPerawatan += hariDiPeriodeIni;
            }
        }

        const cocokPeriode = isMasukDiPeriode || isKeluarDiPeriode || isSedangDirawatPeriode;
        row.setAttribute('data-inperiode', cocokPeriode ? 'true' : 'false');

        if (cocokPeriode) {
            totalDirawat++;

            const bayarTxt = row.cells[6].textContent.trim();
            if (bayarTxt === 'BPJS') countBPJS++;
            else if (bayarTxt === 'Umum') countUmum++;
            else if (bayarTxt === 'JPKM') countJPKM++;
            else countLain++;

            const diagTxt = row.cells[12].textContent.trim();
            if (diagTxt && diagTxt !== '-') {
                mapDiagnosa[diagTxt] = (mapDiagnosa[diagTxt] || 0) + 1;
            }

            const dokterTxt = (row.getAttribute('data-dokter') || row.cells[8].textContent || '-').trim();
            if (dokterTxt && dokterTxt !== '-') {
                mapDPJP[dokterTxt] = (mapDPJP[dokterTxt] || 0) + 1;
            }

            if (statusKeluarTxt === 'Masih di rawat' || statusKeluarTxt === '-') {
                masihDirawat++;
            } else {
                totalPasienKeluar++;
                if (statusKeluarTxt === 'Pulang Izin Dokter') izinDokter++;
                else if (statusKeluarTxt === 'Pulang Paksa') pulangPaksa++;
                else if (statusKeluarTxt === 'Meninggal Dunia') meninggal++;
                else if (statusKeluarTxt === 'Rujuk Mandiri') rujukMandiri++;
                else if (statusKeluarTxt === 'Rujuk Antar Rumah Sakit') rujukAntarRS++;
                else if (statusKeluarTxt === 'Pindah Ke Anggrek') pindahAnggrek++;
                else if (statusKeluarTxt === 'Pindah Ke Bougenville') pindahBougenville++;
                else if (statusKeluarTxt === 'Pindah Ke Cempaka') pindahCempaka++;
                else if (statusKeluarTxt === 'Pindah Ke Dahlia') pindahDahlia++;
                else if (statusKeluarTxt === 'Pindah Ke Kebidanan') pindahKebidanan++;
                else if (statusKeluarTxt === 'Pindah Ke Perina') pindahPerina++;
                else if (statusKeluarTxt === 'Pindah Ke ICU') pindahICU++;
            }
        }
    });

    terapkanFilterCepatTabel();

    setTextIfExists('valTotal', totalDirawat + ' Pasien');
    setTextIfExists('valMasihRawat', masihDirawat + ' Pasien');
    setTextIfExists('valIzinDokter', izinDokter + ' Pasien');
    setTextIfExists('valPulangPaksa', pulangPaksa + ' Pasien');
    setTextIfExists('valMeninggal', meninggal + ' Pasien');
    setTextIfExists('valRujukMandiri', rujukMandiri + ' Pasien');
    setTextIfExists('valRujukAntarRS', rujukAntarRS + ' Pasien');

    setTextIfExists('valPindahAnggrek', pindahAnggrek + ' Pasien');
    setTextIfExists('valPindahBougenville', pindahBougenville + ' Pasien');
    setTextIfExists('valPindahCempaka', pindahCempaka + ' Pasien');
    setTextIfExists('valPindahDahlia', pindahDahlia + ' Pasien');
    setTextIfExists('valPindahKebidanan', pindahKebidanan + ' Pasien');
    setTextIfExists('valPindahPerina', pindahPerina + ' Pasien');
    setTextIfExists('valPindahICU', pindahICU + ' Pasien');

    const dpjpContainer = document.getElementById('rekapPerDPJP');
    if (dpjpContainer) {
        const sortedDPJP = Object.entries(mapDPJP).sort((a, b) => b[1] - a[1]);
        if (sortedDPJP.length === 0) {
            dpjpContainer.innerHTML = `<div class="rekap-list-item"><span>Belum ada data</span><span class="rekap-list-count">0</span></div>`;
        } else {
            dpjpContainer.innerHTML = sortedDPJP.map(([namaDokter, jml]) =>
                `<div class="rekap-list-item"><span>${namaDokter}</span><span class="rekap-list-count">${jml} Pasien</span></div>`
            ).join('');
        }
    }

    const kapasitasHariPeriode = KAPASITAS_TT * jmlHariPeriode;
    const bor = kapasitasHariPeriode > 0 ? ((totalHariPerawatan / kapasitasHariPeriode) * 100).toFixed(2) : '0.00';
    const alos = totalPasienKeluar > 0 ? (totalHariPerawatan / totalPasienKeluar).toFixed(2) : '0.00';
    const toi = totalPasienKeluar > 0 ? ((kapasitasHariPeriode - totalHariPerawatan) / totalPasienKeluar).toFixed(2) : '0.00';

    setTextIfExists('valBOR', bor + ' %');
    setTextIfExists('valALOS', alos + ' Hari');
    setTextIfExists('valTOI', toi + ' Hari');

    const rumusBOR = document.getElementById('rumusBOR');
    if (rumusBOR) {
        rumusBOR.innerHTML =
            `Rumus: <code>(Hari Perawatan ÷ (${KAPASITAS_TT} TT × ${jmlHariPeriode} Hari)) × 100%</code><br>` +
            `Komponen: ${totalHariPerawatan} ÷ ${kapasitasHariPeriode} = ${bor}%`;
    }

    const rumusALOS = document.getElementById('rumusALOS');
    if (rumusALOS) {
        rumusALOS.innerHTML =
            `Rumus: <code>Total Hari Perawatan ÷ Pasien Keluar</code><br>` +
            `Komponen: ${totalHariPerawatan} hari ÷ ${totalPasienKeluar} pasien = ${alos} hari`;
    }

    const rumusTOI = document.getElementById('rumusTOI');
    if (rumusTOI) {
        rumusTOI.innerHTML =
            `Rumus: <code>((${KAPASITAS_TT} TT × ${jmlHariPeriode} Hari) - Hari Perawatan) ÷ Pasien Keluar</code><br>` +
            `Komponen: (${kapasitasHariPeriode} - ${totalHariPerawatan}) ÷ ${totalPasienKeluar} = ${toi} hari`;
    }

    perbaruiIndikatorAmbangBatas(parseFloat(bor), parseFloat(alos), parseFloat(toi));

    renderGrafikBayar(countBPJS, countUmum, countJPKM, countLain);
    renderGrafikDiagnosa(mapDiagnosa);
    renderGrafikTrenTahunan(rows, tahunVal);

    inisialisasiTabelMutuHarian();
}