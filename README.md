# 🦅 LE CORBEAU ÉCARLATE - LAUNCHER MINECRAFT

Launcher Electron personnalisé avec **mises à jour automatiques** pour le serveur Minecraft "Le Corbeau Écarlate".

---

## 📋 PRÉREQUIS

- ✅ **Node.js** (version 18+) - [Télécharger](https://nodejs.org/)
- ✅ **Java** (version 17+) - [Télécharger](https://adoptium.net/)
- ✅ **Minecraft** (compte officiel)
- ✅ **Compte GitHub** (pour héberger les mises à jour)

---

## 🚀 INSTALLATION & DÉVELOPPEMENT

### 1️⃣ Installer les dépendances

```bash
npm install
```

### 2️⃣ Tester le launcher

```bash
npm start
```

---

## ⚙️ CONFIGURATION

### 📝 Dans `main.js` (lignes 11-18)

```javascript
const CONFIG = {
    serverName: "Le Corbeau Écarlate",
    serverIP: "ton-serveur.com",           // ← CHANGE ICI
    serverPort: "25565",                    // ← CHANGE ICI
    modpackVersion: "1.21.1",
    fabricVersion: "0.17.2",
    modsJsonURL: "https://ton-url.com/mods.json",  // ← CHANGE ICI
};
```

### 📝 Dans `package.json` (section "publish")

```json
"publish": {
  "provider": "github",
  "owner": "TON_USERNAME_GITHUB",    // ← TON USERNAME GITHUB
  "repo": "corbeau-launcher"          // ← TON NOM DE REPO
}
```

### 📦 Créer `mods.json` sur un serveur web

```json
{
  "mods": [
    {
      "filename": "fabric-api-0.92.0.jar",
      "url": "https://ton-serveur.com/mods/fabric-api-0.92.0.jar"
    },
    {
      "filename": "sodium-fabric-0.5.8.jar",
      "url": "https://ton-serveur.com/mods/sodium-fabric-0.5.8.jar"
    }
  ]
}
```

Héberge ce fichier sur :
- ✅ GitHub (raw.githubusercontent.com)
- ✅ Ton site web
- ✅ Un serveur de fichiers

---

## 🏗️ COMPILATION (VERSION FINALE)

### 1️⃣ Vérifie `package.json`

```json
{
  "version": "1.0.0",  // ← Version actuelle
  "build": {
    "publish": {
      "provider": "github",
      "owner": "TON_USERNAME",  // ← TON USERNAME
      "repo": "corbeau-launcher"  // ← TON REPO
    }
  }
}
```

### 2️⃣ Crée un repo GitHub

```bash
# Sur GitHub.com :
# 1. Créer un nouveau repo "corbeau-launcher" (PUBLIC)
# 2. Ne PAS initialiser avec README
# 3. Copier l'URL du repo
```

### 3️⃣ Configure Git localement

```bash
git init
git add .
git commit -m "Version 1.0.0"
git branch -M main
git remote add origin https://github.com/TON_USERNAME/corbeau-launcher.git
git push -u origin main
```

### 4️⃣ Compile et publie

```bash
npm run build
```

Cela va :
- ✅ Créer l'exe dans `/dist`
- ✅ Créer une GitHub Release automatiquement
- ✅ Uploader les fichiers de mise à jour

---

## 🔄 MISES À JOUR (après la v1.0.0)

### Quand tu veux changer le style, corriger un bug, etc.

### 1️⃣ Modifie les fichiers (CSS, HTML, JS)

```bash
# Par exemple, change une couleur dans renderer.html
```

### 2️⃣ Incrémente la version dans `package.json`

```json
{
  "version": "1.0.1"  // ← De 1.0.0 à 1.0.1
}
```

### 3️⃣ Commit et push

```bash
git add .
git commit -m "v1.0.1 - Nouveau style"
git push
```

### 4️⃣ Publie la nouvelle version

```bash
npm run publish
```

### 5️⃣ Les launchers se mettent à jour automatiquement ! ✨

```
🖥️ PC de ton ami :
1. Lance le launcher
2. "Mise à jour disponible !"
3. Téléchargement automatique
4. Installation dans 5 secondes
5. ✅ Nouveau launcher !
```

---

## 📦 STRUCTURE DES FICHIERS

```
corbeau-launcher/
├── main.js              ← Backend (Electron + electron-updater)
├── renderer.html        ← Interface (style COMIC)
├── renderer.js          ← Logique frontend
├── preload.js           ← Bridge sécurisé
├── package.json         ← Config + dépendances
├── README.md            ← Ce fichier
├── icon-*.png           ← Icônes sidebar
├── bulbizarre.png       ← Pokémon
├── carapuce.png         ← Pokémon
├── salameche.png        ← Pokémon
├── corbeau.png          ← Logo principal
└── discord.png          ← Logo Discord
```

---

## 🎯 FONCTIONNALITÉS

✅ Téléchargement auto des mods  
✅ Lancement direct sur serveur  
✅ Gestion RAM (2-16 Go)  
✅ Sauvegarde pseudo + historique  
✅ Vérifications système (Java, Minecraft, Mods)  
✅ **Mises à jour automatiques** via GitHub  
✅ Interface avec style COMIC  
✅ Barre de progression détaillée  
✅ Console de logs  

---

## 🔧 COMMANDES UTILES

```bash
# Développement
npm start                 # Lance le launcher

# Compilation
npm run build            # Compile l'exe (sans publier)
npm run publish          # Compile + publie sur GitHub

# Git
git add .
git commit -m "message"
git push
```

---

## 🐛 DÉPANNAGE

### ❌ "electron-updater not found"
```bash
npm install electron-updater
```

### ❌ "GitHub token required"
Crée un token GitHub :
1. GitHub.com → Settings → Developer settings → Personal access tokens → Tokens (classic)
2. Generate new token
3. Scope : `repo` (full control)
4. Copie le token
5. Export : `export GH_TOKEN=ton_token` (Linux/Mac) ou `set GH_TOKEN=ton_token` (Windows)

### ❌ Les mises à jour ne fonctionnent pas
- ✅ Vérifie que le repo est PUBLIC
- ✅ Vérifie que `package.json` a le bon owner/repo
- ✅ Vérifie que la version a été incrémentée
- ✅ Regarde la console : F12 dans le launcher

### ❌ Minecraft ne démarre pas
- ✅ Vérifie : `java -version` (doit être 17+)
- ✅ Vérifie l'IP dans `main.js`
- ✅ Regarde les logs dans la console

---

## 📊 WORKFLOW COMPLET

```
┌─────────────────────────────────────┐
│  1. DÉVELOPPEMENT                   │
│     - npm start                     │
│     - Modifie le code               │
│     - Teste                         │
└─────────────────────────────────────┘
            │
            ▼
┌─────────────────────────────────────┐
│  2. VERSION 1.0.0 (PREMIÈRE FOIS)  │
│     - Configure package.json        │
│     - git init + commit + push      │
│     - npm run publish               │
└─────────────────────────────────────┘
            │
            ▼
┌─────────────────────────────────────┐
│  3. TES AMIS INSTALLENT             │
│     - Téléchargent l'exe            │
│     - Lancent le launcher           │
└─────────────────────────────────────┘
            │
            ▼
┌─────────────────────────────────────┐
│  4. TU VEUX CHANGER LE STYLE        │
│     - Modifie renderer.html         │
│     - Version 1.0.0 → 1.0.1         │
│     - git commit + push             │
│     - npm run publish               │
└─────────────────────────────────────┘
            │
            ▼
┌─────────────────────────────────────┐
│  5. MISE À JOUR AUTO                │
│     - Tes amis lancent le launcher  │
│     - "Mise à jour disponible!"     │
│     - Téléchargement automatique    │
│     - ✅ Nouveau style appliqué !   │
└─────────────────────────────────────┘
```

---

## 🎨 PERSONNALISATION

### Changer les couleurs

Dans `renderer.html`, cherche :
```css
#DC143C  /* Rouge principal */
```

### Changer les images

Remplace les fichiers .png (garde les mêmes noms)

### Ajouter une section

1. Ajoute un bouton dans la sidebar
2. Ajoute une page dans `.content-wrapper`
3. Ajoute la navigation dans `renderer.js`

---

## 📞 SUPPORT

**Problème avec le launcher ?**
- ✅ Ouvre un issue sur GitHub
- ✅ Check la console (F12)
- ✅ Vérifie les logs

---

**Bon développement ! 🦅🎮**
