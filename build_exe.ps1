# Builds dist\NavigationSuite.exe (one file, no console window).
# Run from the project folder:  powershell -File build_exe.ps1
python -m PyInstaller --noconfirm --clean --onefile --windowed `
  --name NavigationSuite `
  --icon assets\compass256.ico `
  --add-data "navsuite\web;navsuite\web" `
  run_app.py
