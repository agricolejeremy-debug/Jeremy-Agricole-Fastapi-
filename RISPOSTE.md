## L'ambiente di lavoro

domanda 1) Che cos'è un codespace?

Un codespace è un ambiente di sviluppo nel cloud di GitHub: un computer virtuale già configurato con il tuo codice e gli strumenti necessari, accessibile dal browser o da VS Code, senza installare nulla in locale.

domanda 2) A cosa serve `.venv`?

.venv è la cartella di un ambiente virtuale Python: contiene una copia isolata dell'interprete Python e le librerie installate (con pip) solo per quel progetto, così non entrano in conflitto con altri progetti o con il sistema.
Si crea con python -m venv .venv e si attiva con source .venv/bin/activate (Linux/macOS/codespace).
Non va committata su Git: di solito si aggiunge a .gitignore e si condivide l'elenco delle dipendenze in requirements.txt.

domanda 3) Che differenza c'è tra Commit e Sync Changes?

Commit salva le modifiche nella cronologia Git locale (nel codespace): crea uno "snapshot" con un messaggio, ma resta solo lì.
Sync Changes invia i tuoi commit a GitHub (push) e scarica quelli nuovi presenti online (pull), così locale e remoto restano allineati.
In breve: prima fai commit, poi sync per pubblicare il lavoro su GitHub.



## Il primo server: ping-pong

domanda 4) Nel Passo 2 l'indirizzo principale risponde {"detail":"Not Found"}, con il codice 404. Dopo il Passo 7 mostra la pagina. Cosa è cambiato in main.py?

Sono state aggiunte tre cose in main.py:
Rotta /: @app.get("/") con la funzione home(), che restituisce FileResponse("static/index.html"). Prima nel server esisteva solo /ping, quindi per / non c'era nessuna rotta e FastAPI rispondeva 404.
Importazioni: FileResponse (da fastapi.responses) e StaticFiles (da fastapi.staticfiles).
app.mount("/static", StaticFiles(directory="static"), name="static"): rende raggiungibili i file della cartella static, come /static/style.css e /static/script.js, che la pagina usa per aspetto e comportamento.

domanda 5) Che differenza c'è tra GET /gioca?parola=ping e POST /gioca? Dove viaggia la parola nei due casi?

Sono due rotte diverse con lo stesso indirizzo /gioca, distinte dal metodo HTTP.
GET /gioca?parola=ping
La parola viaggia nell'indirizzo (URL), dopo il ?, come parametro parola=ping.
Si può provare direttamente dalla barra degli indirizzi del browser.
In main.py la funzione è gioca(parola: str): FastAPI legge il parametro dall'URL.
Va bene per pochi dati semplici.
POST /gioca
La parola viaggia nel corpo della richiesta, scritta in JSON: {"parola": "ping"}.
Non si può fare dalla barra degli indirizzi: si prova da /docs o da una pagina web con fetch.
In main.py la funzione è gioca_post(colpo: Colpo): la classe Pydantic Colpo descrive il JSON atteso e la parola si legge con colpo.parola.
Adatta a molti dati, come quelli di un modulo.

domanda 6) A cosa serve la classe Colpo? Cosa risponde il server se nel JSON manca il campo parola?

La classe Colpo (che estende BaseModel di Pydantic) descrive la forma del JSON che la rotta POST /gioca si aspetta: un solo campo, parola, di tipo testo (str). FastAPI la usa per controllare automaticamente ogni richiesta, convertire il JSON in un oggetto (nella funzione la parola è colpo.parola) e documentare la rotta in /docs.
Se nel JSON manca il campo parola (per esempio mandi solo {}), il server risponde con codice 422 (Unprocessable Entity) e un messaggio con "msg": "Field required". La funzione gioca_post non viene nemmeno eseguita. Lo stesso 422 arriva se parola non è un testo, per esempio "parola": 5.

domanda 7) A cosa serve una rotta come /ping, che risponde sempre la stessa cosa?

Serve a controllare che il server sia acceso e risponda. Non elabora dati: se arriva «pong», vuol dire che il server è raggiungibile e funziona.
Nei servizi veri viene usata per i controlli automatici di salute (health check): strumenti di monitoraggio o sistemi di deploy chiamano /ping a intervalli regolari e, se non ricevono risposta, segnalano un problema o riavviano il servizio.
Nel tuo caso, se /ping risponde, sai che codespace, ambiente virtuale e server funzionano, e puoi costruire il resto con più sicurezza.



## Il modello sul server

domanda 8) Cosa contiene modello_appartamenti.joblib, e perché nel server non si chiama mai fit?

Il file modello_appartamenti.joblib contiene il modello di regressione lineare già addestrato: un oggetto LinearRegression di scikit-learn salvato con joblib, con i coefficienti e l'intercetta che ha imparato (circa canone ≈ 16,83 × superficie − 45,38 × distanza + 13,11 × piano + 259,3) e i nomi delle tre colonne che si aspetta: superficie_mq, distanza_centro_km, piano. È la versione riaddestrata su tutti i 200 appartamenti.
Nel server non si chiama mai fit perché l'addestramento è già stato fatto: joblib.load(...) ricrea il modello pronto all'uso. Il server deve solo usarlo con predict. Riaddestrarlo a ogni avvio o a ogni richiesta sarebbe inutile e lento, e rischierebbe di cambiare i risultati.

domanda 9) Perché il modello si carica fuori dalla funzione previsione?

Perché il modello si carica fuori dalla funzione previsione?
Perché il caricamento va fatto una sola volta, all'avvio del server, e non a ogni richiesta.
joblib.load(...) legge il file dal disco e ricrea il modello: è un'operazione relativamente lenta. Se fosse dentro previsione, il server rifarebbe questo lavoro per ogni richiesta, rallentando le risposte e sprecando risorse.
Scritto fuori dalla funzione, il modello resta in memoria e tutte le richieste lo riutilizzano: ogni chiamata esegue solo predict, che è veloce.

domanda 10) Perché i campi di Appartamento devono avere gli stessi nomi e lo stesso ordine delle colonne usate per addestrare il modello?

Perché il modello non "capisce" cosa rappresentano i dati: conosce solo i nomi e le posizioni delle colonne con cui è stato addestrato (superficie_mq, distanza_centro_km, piano).
Nomi: la tabella che passi a predict viene confrontata con feature_names_in_. Se un nome è diverso (per esempio superficie invece di superficie_mq), scikit-learn lancia ValueError: The feature names should match those that were passed during fit.
Ordine: i coefficienti sono legati alla posizione delle colonne. Se l'ordine cambia, il modello moltiplica ogni valore per il coefficiente sbagliato (per esempio i km per quello dei metri quadri) e dà una stima errata, oppure va in errore.
La classe Appartamento genera con model_dump() il dizionario da cui nasce la tabella di una riga: se nomi e ordine coincidono con quelli del modello, la tabella è già nel formato giusto.

domanda 11) Per 400 metri quadri il modello risponde 6986 € al mese. Perché non è affidabile?

Perché 400 m² è fuori dall'intervallo dei dati di addestramento: l'appartamento più grande aveva 152 m². Questo si chiama estrapolazione.
Una regressione lineare è solo una formula: calcola un numero per qualsiasi input, anche per valori che non ha mai visto, senza segnalare nulla. Ma la relazione imparata (circa 16,83 € in più per ogni m²) è stata verificata solo tra 25 e 152 m². Fuori da quell'intervallo non c'è nessuna garanzia che l'andamento resti lineare: i prezzi di appartamenti così grandi potrebbero crescere in modo diverso, e li influenzerebbero altri fattori (lusso, zona) che il modello non conosce.
Per questo la pagina canone.html ha limiti min e max sui campi, e nell'esercizio 3 si possono aggiungere gli stessi limiti nel server con Field(ge=..., le=...).

domanda 12) Cosa cambierebbe nella risposta di /previsione con un modello di classificazione?

Cambierebbe il tipo di valore restituito: invece di un numero, il server risponderebbe con una categoria (una classe).
Con la regressione: predict dà un numero, quindi si scrive round(float(canone)) e si restituisce {"canone_mensile": 1522}.
Con la classificazione (per esempio un k-NN): predict dà un'etichetta, per esempio "economico" o "costoso". Non serve round né float: si restituisce qualcosa come {"categoria": "economico"}. Se l'etichetta è un tipo numpy (per esempio np.str_ o np.int64), conviene convertirla in un tipo Python normale (str(...) o int(...)) per poterla scrivere in JSON.
Il resto resta uguale: classe Pydantic per i dati in ingresso, tabella di una riga, predict(dati)[0]. Cambierebbe anche la pagina, che leggerebbe dati.categoria invece di dati.canone_mensile.
