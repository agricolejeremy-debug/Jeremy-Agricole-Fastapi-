// admin.js - carica il CSV e il modello sul server e mostra i limiti
const moduloCsv = document.getElementById("modulo-csv");
const moduloModello = document.getElementById("modulo-modello");
const risultatoCsv = document.getElementById("risultato-csv");
const risultatoModello = document.getElementById("risultato-modello");
const limitiPre = document.getElementById("limiti");

// scrive i limiti nella pagina, come testo
function mostraLimiti(limiti) {
    let testo = "Righe del CSV: " + limiti.righe + "\n";
    for (const colonna in limiti.colonne) {
        const c = limiti.colonne[colonna];
        testo += colonna + ": da " + c.min + " a " + c.max + "\n";
    }
    limitiPre.textContent = testo;
}

// all'apertura della pagina leggiamo i limiti già salvati
async function caricaLimiti() {
    const risposta = await fetch("/limiti");
    if (!risposta.ok) {
        limitiPre.textContent = "Non ancora calcolati: carica un CSV.";
        return;
    }
    mostraLimiti(await risposta.json());
}

// manda un file al server con una richiesta POST e restituisce risposta e dati
async function inviaFile(indirizzo, input) {
    const dati = new FormData();
    dati.append("file", input.files[0]);
    const risposta = await fetch(indirizzo, { method: "POST", body: dati });
    return { ok: risposta.ok, corpo: await risposta.json() };
}

moduloCsv.addEventListener("submit", async function (evento) {
    evento.preventDefault();
    const esito = await inviaFile("/admin/csv", document.getElementById("file-csv"));
    if (!esito.ok) {
        risultatoCsv.className = "errore";
        risultatoCsv.textContent = esito.corpo.detail;
        return;
    }
    risultatoCsv.className = "";
    risultatoCsv.textContent = "Limiti calcolati e salvati in limiti.json";
    mostraLimiti(esito.corpo);
});

moduloModello.addEventListener("submit", async function (evento) {
    evento.preventDefault();
    const esito = await inviaFile("/admin/modello", document.getElementById("file-modello"));
    if (!esito.ok) {
        risultatoModello.className = "errore";
        risultatoModello.textContent = esito.corpo.detail;
        return;
    }
    risultatoModello.className = "";
    risultatoModello.textContent = esito.corpo.messaggio;
});

caricaLimiti();
