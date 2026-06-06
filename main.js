const { Client, Authenticator } = require('minecraft-launcher-core');
const launcher = new Client();
const { app, BrowserWindow, ipcMain, shell, screen } = require('electron');
const { autoUpdater } = require('electron-updater');
const { status } = require('minecraft-server-util');
const path = require('path');
const os = require('os');
const fs = require('fs');
const { exec } = require('child_process');
const axios = require('axios');
const fsExtra = require('fs-extra');

// --- CONFIGURATION LE CORBEAU ÉCARLATE ---
const CONFIG = {
    serverName: "Le Corbeau Écarlate",
    serverIP: "83.143.117.27",
    serverPort: "20508",
    modpackVersion: "1.21.1",
    fabricVersion: "0.17.2",
    modsJsonURL: "https://raw.githubusercontent.com/TheGrimLaw/GRIM/refs/heads/main/mods.json",
};

let mainWindow;

// --- SAUVEGARDE PROFIL ---
function getProfilePath() {
    const h = os.homedir();
    const dir = process.platform === 'win32'
        ? path.join(h, 'AppData', 'Roaming', 'CorbeauEcarlate')
        : path.join(h, '.corbeauecarlate');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    return path.join(dir, 'profile.json');
}

function loadProfile() {
    try {
        const p = getProfilePath();
        if (fs.existsSync(p)) return JSON.parse(fs.readFileSync(p, 'utf-8'));
    } catch {}
    return { username: '', ram: '4', history: [] };
}

function saveProfile(data) {
    fs.writeFileSync(getProfilePath(), JSON.stringify(data, null, 2));
}

// --- UTILITAIRES MINECRAFT ---
function getMinecraftDir() {
    const h = os.homedir();
    return process.platform === 'win32' 
        ? path.join(h, 'AppData', 'Roaming', '.minecraft') 
        : path.join(h, '.minecraft');
}

function getModsDir() { 
    return path.join(getMinecraftDir(), 'mods'); 
}

// --- SYNCHRONISATION MODS ---
async function syncMods(sendProgress) {
    try {
        const modsDir = getModsDir();
        await fsExtra.ensureDir(modsDir);

        sendProgress({ type: 'status', message: 'Récupération de la liste des mods...', pct: 3 });

        const response = await axios.get(CONFIG.modsJsonURL);
        const remoteMods = response.data.mods;
        
        if (!remoteMods || !Array.isArray(remoteMods)) {
            throw new Error("mods.json mal formé.");
        }

        const localFiles = fs.readdirSync(modsDir).filter(f => f.endsWith('.jar'));
        const remoteFilenames = remoteMods.map(m => m.filename);

        for (const file of localFiles) {
            if (!remoteFilenames.includes(file)) {
                fs.unlinkSync(path.join(modsDir, file));
                sendProgress({ type: 'deleted', message: `Supprimé : ${file}`, pct: 5 });
            }
        }

        const toDownload = remoteMods.filter(m => {
            const p = path.join(modsDir, m.filename);
            return !fs.existsSync(p) || fs.statSync(p).size < 1000;
        });

        if (toDownload.length === 0) {
            sendProgress({ type: 'done', message: 'Tous les mods sont à jour !', pct: 100 });
            return { success: true, downloaded: 0 };
        }

        for (let i = 0; i < toDownload.length; i++) {
            const mod = toDownload[i];
            const modPath = path.join(modsDir, mod.filename);
            const basePct = 10 + Math.round((i / toDownload.length) * 85);

            sendProgress({
                type: 'downloading',
                message: `(${i + 1}/${toDownload.length}) ${mod.filename}`,
                filename: mod.filename,
                pct: basePct
            });

            const writer = fs.createWriteStream(modPath);
            const download = await axios({ 
                url: mod.url, 
                method: 'GET', 
                responseType: 'stream' 
            });

            const total = parseInt(download.headers['content-length'] || '0', 10);
            let downloaded = 0;

            download.data.on('data', chunk => {
                downloaded += chunk.length;
                if (total > 0) {
                    const filePct = Math.round(downloaded / total * 100);
                    const globalPct = basePct + Math.round((1 / toDownload.length) * 85 * (filePct / 100));
                    sendProgress({
                        type: 'file-progress',
                        message: `(${i + 1}/${toDownload.length}) ${mod.filename} — ${filePct}%`,
                        filename: mod.filename,
                        filePct,
                        pct: globalPct
                    });
                }
            });

            download.data.pipe(writer);
            await new Promise((resolve, reject) => {
                writer.on('finish', resolve);
                writer.on('error', err => { 
                    fs.unlink(modPath, () => reject(err)); 
                });
            });

            sendProgress({ 
                type: 'downloaded', 
                message: `✓ ${mod.filename}`, 
                pct: basePct + Math.round((1 / toDownload.length) * 85) 
            });
        }

        sendProgress({ 
            type: 'done', 
            message: `${toDownload.length} mod(s) téléchargé(s) !`, 
            pct: 100 
        });
        
        return { success: true, downloaded: toDownload.length };

    } catch (error) {
        sendProgress({ 
            type: 'error', 
            message: `Erreur : ${error.message}`, 
            pct: 0 
        });
        throw error;
    }
}

// --- FENÊTRE PRINCIPALE ---
function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1280,      
        height: 720,
        frame: false,     
        backgroundColor: '#0a0a0a',
        icon: path.join(__dirname, 'corbeau.png'),
        resizable: true,  
        webPreferences: { 
            nodeIntegration: true,
            contextIsolation: false
        },
    });
    
    // On charge le fichier (sans maximiser de force pour la rapidité)
    mainWindow.loadFile(path.join(__dirname, 'renderer.html'));
    
    mainWindow.webContents.on('did-finish-load', () => {
        mainWindow.webContents.executeJavaScript(`
            window.launcher = {
                minimize: () => { require('electron').ipcRenderer.send('window-minimize'); },
                maximize: () => { require('electron').ipcRenderer.send('window-maximize'); },
                close: () => { require('electron').ipcRenderer.send('window-close'); }
            };
        `);
    });
}

app.whenReady().then(() => {
    createWindow();
    autoUpdater.checkForUpdatesAndNotify();
    
    autoUpdater.on('update-available', () => {
        console.log('✨ Mise à jour disponible !');
    });
    
    autoUpdater.on('update-downloaded', () => {
        console.log('✅ Mise à jour téléchargée ! Installation dans 5 secondes...');
        setTimeout(() => {
            autoUpdater.quitAndInstall();
        }, 5000);
    });
});

app.on('window-all-closed', () => { 
    if (process.platform !== 'darwin') app.quit(); 
});

app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

// --- IPC HANDLERS ---
ipcMain.on('window-minimize', () => {
    if (mainWindow) mainWindow.minimize();
});

ipcMain.on('window-maximize', () => {
    if (mainWindow) {
        if (mainWindow.isMaximized()) {
            mainWindow.unmaximize();
        } else {
            mainWindow.maximize();
        }
    }
});

ipcMain.on('window-close', () => {
    if (mainWindow) mainWindow.close();
});

ipcMain.handle('get-config', () => CONFIG);

ipcMain.handle('get-server-status', async () => {
    try {
        const response = await status(CONFIG.serverIP, parseInt(CONFIG.serverPort), {
            timeout: 5000,
            enableSRV: true
        });
        
        return {
            online: true,
            players: response.players.online,
            maxPlayers: response.players.max,
            version: response.version.name,
            motd: response.motd.clean
        };
    } catch (error) {
        console.error('[SERVER STATUS]', error.message);
        return { 
            online: false, 
            players: 0, 
            maxPlayers: 50,
            error: error.message
        };
    }
});

ipcMain.handle('load-profile', () => loadProfile());

ipcMain.handle('save-profile', (e, data) => {
    const profile = loadProfile();
    const updated = { ...profile, ...data };
    
    if (data.username && data.username.trim()) {
        const hist = profile.history || [];
        const filtered = hist.filter(u => u !== data.username);
        updated.history = [data.username, ...filtered].slice(0, 5);
    }
    
    saveProfile(updated);
    return updated;
});

ipcMain.handle('check-minecraft', () => {
    const d = getMinecraftDir();
    return fs.existsSync(d) 
        ? { installed: true, path: d } 
        : { installed: false, error: "Dossier .minecraft absent." };
});

ipcMain.handle('check-mods', () => {
    const modsDir = getModsDir();
    if (!fs.existsSync(modsDir)) return { mods: [] };
    
    const files = fs.readdirSync(modsDir).filter(f => f.endsWith('.jar'));
    return { 
        mods: files.map(f => ({ 
            name: f, 
            size: fs.statSync(path.join(modsDir, f)).size 
        })) 
    };
});

ipcMain.handle('check-java', () => new Promise(res => {
    exec('java -version', (err, out, err2) => {
        const m = (err2 || out).match(/version "([^"]+)"/);
        res(err 
            ? { found: false } 
            : { found: true, version: m ? m[1] : 'Inconnu' }
        );
    });
}));

ipcMain.handle('sync-mods', async () => {
    const sendProgress = (data) => {
        if (mainWindow && !mainWindow.isDestroyed()) {
            mainWindow.webContents.send('sync-progress', data);
        }
    };
    return await syncMods(sendProgress);
});

ipcMain.on('open-mods-folder', () => {
    const d = getModsDir();
    if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true });
    shell.openPath(d);
});

ipcMain.on('open-minecraft-folder', () => {
    const d = getMinecraftDir();
    if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true });
    shell.openPath(d);
});

ipcMain.on('open-shaders-folder', () => {
    const d = path.join(getMinecraftDir(), 'shaderpacks');
    if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true });
    shell.openPath(d);
});

ipcMain.on('open-saves-folder', () => {
    const d = path.join(getMinecraftDir(), 'saves');
    if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true });
    shell.openPath(d);
});

ipcMain.on('open-resourcepacks-folder', () => {
    const d = path.join(getMinecraftDir(), 'resourcepacks');
    if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true });
    shell.openPath(d);
});

ipcMain.on('open-external', (e, url) => {
    shell.openExternal(url);
});

// --- LANCEMENT DU JEU ---
ipcMain.handle('launch-game', async (event, args) => {
    const sendProgress = (data) => {
        if (mainWindow && !mainWindow.isDestroyed()) {
            mainWindow.webContents.send('launch-progress', data);
        }
    };

    try {
        const user = args.username || "Joueur";
        const ram = args.ram || '4';
        const mcDir = getMinecraftDir();

        const primaryDisplay = screen.getPrimaryDisplay();
        const { width, height } = primaryDisplay.workAreaSize;

        if (!fs.existsSync(mcDir)) {
            fs.mkdirSync(mcDir, { recursive: true });
        }

        sendProgress({ type: 'status', message: 'Vérification des mods...', pct: 0 });
        await syncMods(sendProgress);

        sendProgress({ type: 'status', message: 'Vérification de Fabric...', pct: 50 });
        
        const versionName = `fabric-loader-${CONFIG.fabricVersion}-${CONFIG.modpackVersion}`;
        const versionDir = path.join(mcDir, 'versions', versionName);
        const jsonPath = path.join(versionDir, `${versionName}.json`);

        if (!fs.existsSync(jsonPath)) {
            sendProgress({ type: 'status', message: 'Installation de Fabric...', pct: 60 });
            await fsExtra.ensureDir(versionDir);
            const fabricMetaUrl = `https://meta.fabricmc.net/v2/versions/loader/${CONFIG.modpackVersion}/${CONFIG.fabricVersion}/profile/json`;
            const res = await axios.get(fabricMetaUrl);
            fs.writeFileSync(jsonPath, JSON.stringify(res.data, null, 2));
        }

        sendProgress({ type: 'status', message: 'Démarrage de Minecraft...', pct: 90 });

        const opts = {
            authorization: Authenticator.getAuth(user),
            root: mcDir,
            version: { 
                number: CONFIG.modpackVersion, 
                type: "release", 
                custom: versionName 
            },
            window: {
                fullscreen: false,
                width: width,      
                height: height     
            },
            quickPlay: { 
                type: "multiplayer", 
                identifier: `${CONFIG.serverIP}:${CONFIG.serverPort}` 
            },
            memory: { 
                max: `${ram}G`, 
                min: `${Math.max(1, Math.floor(parseInt(ram) / 2))}G` 
            }
        };

        launcher.launch(opts);
        
        launcher.on('debug', e => console.log(`[DEBUG] ${e}`));
        launcher.on('data', e => console.log(`[GAME] ${e}`));
        launcher.on('close', code => {
            console.log(`[GAME] Fermé avec le code ${code}`);
            sendProgress({ type: 'closed', message: 'Jeu fermé', code });
        });

        sendProgress({ type: 'done', message: 'Minecraft lancé ! Bon jeu 🎮', pct: 100 });
        
        return { success: true };

    } catch (error) {
        console.error('[LAUNCH ERROR]', error);
        sendProgress({ type: 'error', message: `Erreur : ${error.message}`, pct: 0 });
        return { success: false, error: error.message };
    }
});

console.log('='.repeat(50));
console.log('🦅 LE CORBEAU ÉCARLATE - LAUNCHER');
console.log('='.repeat(50));