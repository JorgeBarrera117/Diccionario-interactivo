# Guía de Releases, Instalación y Firma Digital

Esta guía explica cómo instalar las versiones oficiales firmadas de **SolverX**, cómo verificar su integridad mediante `SHA256SUMS.txt` y cómo compilar nuevas releases de forma segura.

---

## 1. Instalación para usuarios

### Android (`.apk`)
1. Descarga `SolverX-<version>-android-signed.apk` desde [GitHub Releases](https://github.com/JorgeBarrera117/Diccionario-interactivo/releases/latest).
2. Abre el archivo en tu dispositivo Android y permite la instalación desde el navegador o gestor de archivos si el sistema lo solicita.
3. El APK está firmado con esquemas **v1, v2 y v3**, por lo que las futuras actualizaciones firmadas con la misma llave se instalan directamente conservando tus datos locales.

### Windows (`Setup.exe` o `Portable.exe`)
1. Descarga `SolverX-Setup-<version>-win-x64.exe` (instalador clásico con accesos directos) o `SolverX-Portable-<version>-win-x64.exe` (ejecutable sin instalación).
2. Ambos ejecutables están firmados con **Authenticode (SHA-256)**.
3. Si Windows SmartScreen muestra un aviso porque se usa un certificado autofirmado de desarrollador:
   - Haz clic en **Más información → Ejecutar de todas formas**, o
   - *(Opcional)* Importa `SolverX-Windows-Cert.cer` (incluido en la release) en el almacén **Entidades de certificación raíz de confianza** de Windows para que el sistema reconozca la firma automáticamente.

---

## 2. Verificación de integridad (SHA-256)

Descarga `SHA256SUMS.txt` junto con tu instalador y compara el hash:

### Windows (PowerShell)
```powershell
Get-FileHash .\SolverX-Setup-2.1.0-win-x64.exe -Algorithm SHA256
Get-Content .\SHA256SUMS.txt
```

### Linux / macOS
```bash
sha256sum -c SHA256SUMS.txt
```

---

## 3. Compilación y publicación (Mantenedores)

> **Seguridad:** La carpeta `signing/` y cualquier archivo `.jks`, `.keystore`, `.pfx`, `.p12` o `.cer` están excluidos en `.gitignore`. **Nunca** subas llaves privadas ni contraseñas al repositorio.

### Estructura local requerida en `signing/`
- `signing/solverx-android.jks` + `signing/android-signing.properties` (`storeFile`, `storePassword`, `keyAlias`, `keyPassword`)
- `signing/solverx-windows.pfx` + `signing/windows-signing.json` + `signing/SolverX-Windows-Cert.cer`

### Flujo de release
1. Actualiza la versión en:
   - `package.json` (`version`)
   - `android/app/build.gradle` (`versionCode` y `versionName`)
   - `src/features/settings/SettingsView.tsx`
   - `README.md` y `CHANGELOG.md`
2. Compila los binarios firmados:
   ```bash
   npm run build:android
   npm run build:win
   ```
3. Copia los artefactos a `release/v<version>/`, genera `SHA256SUMS.txt` y publica con GitHub CLI:
   ```bash
   gh release create v<version> release/v<version>/* --title "SolverX v<version> — Android & Windows" --notes-file release/v<version>/RELEASE_NOTES.md
   ```
