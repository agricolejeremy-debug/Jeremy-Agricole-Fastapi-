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