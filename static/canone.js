// canone.js - stima del canone e area admin, nella stessa pagina
const COLONNE = ["superficie_mq", "distanza_centro_km", "piano"];

const moduloCanone = document.getElementById("modulo-canone");
const risultato = document.getElementById("risultato");
const moduloCsv = document.getElementById("modulo-csv");
const esitoCsv = document.getElementById("esito-csv");
const moduloModello = document.getElementById("modulo-modello");
const esitoModello = document.getElementById("esito-modello");
const infoLimiti = document.getElementById("info-limiti");
const tabellaLimiti = document.getElementById("tabella-limiti");


// ---------- i limiti: li leggiamo dal server e adattiamo la pagina ----------

function applicaLimiti(limiti) {
    const righe = tabellaLimiti.querySelector("tbody");
    righe.textContent = "";

    if (limiti === null) {
        // nessun CSV caricato: il modulo non ha limiti
        for (const colonna of COLONNE) {
            const campo = document.getElementById(colonna);
            campo.removeAttribute("min");
            campo.removeAttribute("max");
            document.getElementById("aiuto-" + colonna).textContent =
                "Nessun limite: carica un CSV nell'area admin.";
        }
        infoLimiti.textContent = "Limiti non ancora calcolati: carica un CSV.";
        tabellaLimiti.hidden = true;
        return;
    }

    for (const colonna of COLONNE) {
        const c = limiti.colonne[colonna];

        // i limiti diventano min e max del campo e un suggerimento sotto la casella
        const campo = document.getElementById(colonna);
        campo.min = c.min;
        campo.max = c.max;
        document.getElementById("aiuto-" + colonna).textContent =
            "Valori ammessi: da " + c.min + " a " + c.max;

        // una riga della tabella nell'area admin
        const riga = document.createElement("tr");
        for (const valore of [colonna, c.min, c.max, c.media ?? "-"]) {
            const cella = document.createElement("td");
            cella.textContent = valore;
            riga.appendChild(cella);
        }
        righe.appendChild(riga);
    }

    let testo = "Calcolati su " + limiti.righe + " appartamenti";
    if (limiti.aggiornato_il) {
        testo += ", il " + limiti.aggiornato_il.replace("T", " alle ");
    }
    infoLimiti.textContent = testo + ".";
    tabellaLimiti.hidden = false;
}

async function caricaLimiti() {
    const risposta = await fetch("/limiti");
    applicaLimiti(risposta.ok ? await risposta.json() : null);
}


// ---------- sezione 1: la stima del canone ----------

moduloCanone.addEventListener("submit", async function (evento) {
    evento.preventDefault();   // la pagina non si ricarica

    // 1. raccogliamo i dati del modulo, con i nomi dei campi della classe Appartamento
    const appartamento = {
        superficie_mq: Number(document.getElementById("superficie_mq").value),
        distanza_centro_km: Number(document.getElementById("distanza_centro_km").value),
        piano: Number(document.getElementById("piano").value)
    };

    // 2. li mandiamo al server, alla rotta /previsione
    const risposta = await fetch("/previsione", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(appartamento)
    });
    const dati = await risposta.json();

    // 3. se il server rifiuta i dati, mostriamo il motivo in rosso
    if (!risposta.ok) {
        risultato.className = "errore";
        risultato.textContent = typeof dati.detail === "string"
            ? dati.detail
            : "Il server ha rifiutato i dati: controlla i valori";
        return;
    }

    // 4. altrimenti scriviamo il canone nella pagina
    risultato.className = "";
    risultato.textContent = "Canone stimato: " + dati.canone_mensile + " € al mese";
});


// ---------- sezione 2: l'area admin ----------

// manda un file al server con una richiesta POST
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
        esitoCsv.className = "esito errore";
        esitoCsv.textContent = esito.corpo.detail;
        return;
    }
    esitoCsv.className = "esito";
    esitoCsv.textContent = "Limiti calcolati e salvati in limiti.json";
    applicaLimiti(esito.corpo);
    risultato.textContent = "";   // la vecchia stima non vale più con i nuovi limiti
});

moduloModello.addEventListener("submit", async function (evento) {
    evento.preventDefault();
    const esito = await inviaFile("/admin/modello", document.getElementById("file-modello"));
    if (!esito.ok) {
        esitoModello.className = "esito errore";
        esitoModello.textContent = esito.corpo.detail;
        return;
    }
    esitoModello.className = "esito";
    esitoModello.textContent = esito.corpo.messaggio;
    risultato.textContent = "";
});


// all'apertura della pagina leggiamo i limiti già salvati
caricaLimiti();
