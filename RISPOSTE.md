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