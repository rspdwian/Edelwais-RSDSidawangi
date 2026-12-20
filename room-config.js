window.FIREBASE_CONFIG = {
    apiKey: "AIzaSyDEiwmlQ1sY49AK5vosIYs_GBR_x-Q7VqY",
    authDomain: "rsdsidawangiedelwais.firebaseapp.com",
    databaseURL: "https://rsdsidawangiedelwais-default-rtdb.firebaseio.com",
    projectId: "rsdsidawangiedelwais",
    storageBucket: "rsdsidawangiedelwais.firebasestorage.app",
    messagingSenderId: "630911540003",
    appId: "1:630911540003:web:b430c9f2c1c124ace40a96"
};

window.ROOM_CONFIGS = {
    anggrek: {
        key: "anggrek",
        file: "anggrek.html",
        nama: "Ruang Anggrek",
        kapasitasTT: 24,
        kepalaRuangan: "Kepala Ruang Anggrek",
        nipKepalaRuangan: "-",
        dbRoot: "rooms/anggrek"
    },
    bougenville: {
        key: "bougenville",
        file: "bougenville.html",
        nama: "Ruang Bougenville",
        kapasitasTT: 24,
        kepalaRuangan: "Kepala Ruang Bougenville",
        nipKepalaRuangan: "-",
        dbRoot: "rooms/bougenville"
    },
    cempaka: {
        key: "cempaka",
        file: "cempaka.html",
        nama: "Ruang Cempaka",
        kapasitasTT: 24,
        kepalaRuangan: "Kepala Ruang Cempaka",
        nipKepalaRuangan: "-",
        dbRoot: "rooms/cempaka"
    },
    dahlia: {
        key: "dahlia",
        file: "dahlia.html",
        nama: "Ruang Dahlia",
        kapasitasTT: 24,
        kepalaRuangan: "Kepala Ruang Dahlia",
        nipKepalaRuangan: "-",
        dbRoot: "rooms/dahlia"
    },
    edelweis: {
        key: "edelweis",
        file: "edelwais.html",
        nama: "Ruang Edelweis",
        kapasitasTT: 32,
        kepalaRuangan: "Sinem, S.Kep.Ners",
        nipKepalaRuangan: "19720918 199312 2 001",
        dbRoot: "rooms/edelweis"
    },
    kebidanan: {
        key: "kebidanan",
        file: "kebidanan.html",
        nama: "Ruang Kebidanan",
        kapasitasTT: 20,
        kepalaRuangan: "Kepala Ruang Kebidanan",
        nipKepalaRuangan: "-",
        dbRoot: "rooms/kebidanan"
    },
    perina: {
        key: "perina",
        file: "perina.html",
        nama: "Ruang Perina",
        kapasitasTT: 16,
        kepalaRuangan: "Kepala Ruang Perina",
        nipKepalaRuangan: "-",
        dbRoot: "rooms/perina"
    },
    icu: {
        key: "icu",
        file: "icu.html",
        nama: "Ruang ICU",
        kapasitasTT: 10,
        kepalaRuangan: "Kepala Ruang ICU",
        nipKepalaRuangan: "-",
        dbRoot: "rooms/icu"
    }
};

window.getRoomConfig = function (roomKey) {
    const key = String(roomKey || window.CURRENT_ROOM_KEY || "edelweis").toLowerCase();
    return window.ROOM_CONFIGS[key] || window.ROOM_CONFIGS.edelweis;
};

window.getRoomDbPath = function (roomKey, subPath) {
    return `${window.getRoomConfig(roomKey).dbRoot}/${subPath}`;
};

window.getRoomStorageKey = function (roomKey, prefix) {
    return `${prefix}_${window.getRoomConfig(roomKey).key}`;
};