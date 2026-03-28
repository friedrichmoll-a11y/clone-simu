# Push nach GitHub

## Neues Remote anlegen

1. Neues leeres Repository auf GitHub erzeugen.
2. Dann lokal im Exportordner:

```powershell
.\publish_to_github.cmd https://github.com/USERNAME/REPO.git
```

Wichtig:

- Den Ordnerpfad immer in Anfuehrungszeichen setzen, wenn Leerzeichen enthalten sind.
- Die Remote-URL ohne `<` und `>` eingeben.
- Wenn das Repository privat ist, kann Git nach Benutzername/Token fragen.

## Optional

- Vor dem Push den Startpfad lokal pruefen:

```powershell
powershell -ExecutionPolicy Bypass -File .\tools\start-local-sim.ps1
```
