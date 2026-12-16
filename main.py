# main.py - ping-pong, stima del canone e area admin
import json
from datetime import datetime
from pathlib import Path

import joblib
import pandas as pd
from fastapi import FastAPI, HTTPException, UploadFile
from fastapi.responses import FileResponse, RedirectResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

# 1. i file e le colonne che il server conosce
FILE_MODELLO = Path("modello_appartamenti.joblib")
FILE_LIMITI = Path("limiti.json")
COLONNE = ["superficie_mq", "distanza_centro_km", "piano"]

# 2. creiamo l'applicazione e rendiamo raggiungibile la cartella static
app = FastAPI()
app.mount("/static", StaticFiles(directory="static"), name="static")

# 3. carichiamo il modello e i limiti una sola volta, all'avvio del server
modello = joblib.load(FILE_MODELLO)


def leggi_file_limiti():
    # restituisce i limiti salvati, oppure None se il CSV non è ancora stato caricato
    if FILE_LIMITI.exists():
        return json.loads(FILE_LIMITI.read_text(encoding="utf-8"))
    return None


limiti = leggi_file_limiti()


# 4. i dati che il server riceve
class Colpo(BaseModel):
    parola: str


class Appartamento(BaseModel):
    # stessi nomi e stesso ordine delle colonne usate per addestrare il modello
    superficie_mq: float
    distanza_centro_km: float
    piano: int


# 5. le pagine: ping-pong, canone e area admin
@app.get("/")
def home():
    return FileResponse("static/index.html")


@app.get("/canone")
def pagina_canone():
    return FileResponse("static/canone.html")


@app.get("/admin")
def pagina_admin():
    # l'area admin è una sezione della pagina del canone
    return RedirectResponse("/canone#admin")


# 6. le rotte del ping-pong
@app.get("/ping")
def ping():
    return {"risposta": "pong"}


@app.get("/gioca")
def gioca(parola: str):
    if parola == "ping":
        return {"risposta": "pong"}
    return {"risposta": "Non ho capito: scrivi ping"}


@app.post("/gioca")
def gioca_post(colpo: Colpo):
    if colpo.parola == "ping":
        return {"risposta": "pong"}
    return {"risposta": "Non ho capito: scrivi ping"}


# 7. la previsione: riceve un appartamento e restituisce il canone stimato dal modello
@app.post("/previsione")
def previsione(appartamento: Appartamento):
    dati_appartamento = appartamento.model_dump()

    # fuori dai limiti il modello estrapola: non ci si può fidare, quindi rifiutiamo
    if limiti is not None:
        fuori = []
        for colonna, valore in dati_appartamento.items():
            minimo = limiti["colonne"][colonna]["min"]
            massimo = limiti["colonne"][colonna]["max"]
            if valore < minimo or valore > massimo:
                fuori.append(f"{colonna} = {valore} (ammesso da {minimo:g} a {massimo:g})")
        if fuori:
            raise HTTPException(status_code=422, detail="Valori fuori dai limiti: " + "; ".join(fuori))

    dati = pd.DataFrame([dati_appartamento])
    canone = modello.predict(dati)[0]
    return {"canone_mensile": round(float(canone))}


# 8. i limiti: minimo, massimo e media di ogni colonna, salvati nel file limiti.json
@app.get("/limiti")
def leggi_limiti():
    if limiti is None:
        raise HTTPException(status_code=404, detail="Limiti non ancora calcolati: carica un CSV")
    return limiti


# 9. admin: carica un CSV, calcola i limiti e li salva in limiti.json
@app.post("/admin/csv")
def carica_csv(file: UploadFile):
    global limiti

    try:
        tabella = pd.read_csv(file.file)
    except Exception:
        raise HTTPException(status_code=400, detail="Il file non è un CSV leggibile")

    mancanti = [c for c in COLONNE if c not in tabella.columns]
    if mancanti:
        raise HTTPException(status_code=400, detail=f"Mancano le colonne: {mancanti}")

    tabella = tabella[COLONNE]
    if tabella.empty:
        raise HTTPException(status_code=400, detail="Il CSV non contiene righe")
    if not all(pd.api.types.is_numeric_dtype(tabella[c]) for c in COLONNE):
        raise HTTPException(status_code=400, detail="Le colonne devono contenere solo numeri")
    if tabella.isna().any().any():
        raise HTTPException(status_code=400, detail="Il CSV ha celle vuote")

    limiti = {
        "righe": len(tabella),
        "aggiornato_il": datetime.now().isoformat(timespec="seconds"),
        "colonne": {
            c: {
                "min": float(tabella[c].min()),
                "max": float(tabella[c].max()),
                "media": round(float(tabella[c].mean()), 1),
            }
            for c in COLONNE
        },
    }
    FILE_LIMITI.write_text(json.dumps(limiti, indent=2), encoding="utf-8")
    return limiti


# 10. admin: carica un nuovo modello .joblib e lo sostituisce, se è valido
@app.post("/admin/modello")
def carica_modello(file: UploadFile):
    global modello

    provvisorio = Path("nuovo_modello.joblib")
    provvisorio.write_bytes(file.file.read())
    try:
        nuovo = joblib.load(provvisorio)
        colonne = list(nuovo.feature_names_in_)
        nuovo.predict(pd.DataFrame([dict.fromkeys(colonne, 1)]))
    except Exception:
        provvisorio.unlink(missing_ok=True)
        raise HTTPException(status_code=400, detail="Il file non è un modello scikit-learn valido")

    if colonne != COLONNE:
        provvisorio.unlink(missing_ok=True)
        raise HTTPException(
            status_code=400,
            detail=f"Colonne del modello: {colonne}. Il server si aspetta: {COLONNE}",
        )

    provvisorio.replace(FILE_MODELLO)
    modello = nuovo
    return {"messaggio": "Modello sostituito", "colonne": colonne}