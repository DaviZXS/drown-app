// Drown para computador (Electron).
// Abre o Drown publicado: merge + Publicar no Lovable atualiza o app também, sem reinstalar.
// Diferente do navegador: as saídas Público e Retorno abrem já em tela cheia no monitor escolhido.
const { app, BrowserWindow, Menu, screen, session, shell } = require("electron");
const { autoUpdater } = require("electron-updater");
const path = require("path");

const SITE = process.env.DROWN_URL || "https://drown.lovable.app";
const ORIGEM = new URL(SITE).origin;
const ICONE = path.join(__dirname, "build", "icon.png");

// Uma janela só: abrir o atalho de novo traz a que já está aberta.
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", () => {
    const w = BrowserWindow.getAllWindows().find((x) => !x.isDestroyed() && !ehSaida(x.webContents.getURL()));
    if (w) {
      if (w.isMinimized()) w.restore();
      w.focus();
    }
  });
}

const doSite = (url) => {
  try {
    return new URL(url).origin === ORIGEM;
  } catch {
    return false;
  }
};
const ehSaida = (url) => doSite(url) && /\/saida\//.test(new URL(url).pathname);

/** Monitor que contém o ponto (left, top) pedido pela página; sem isso, o primeiro que não é o principal. */
function monitorPara(left, top) {
  const telas = screen.getAllDisplays();
  if (Number.isFinite(left) && Number.isFinite(top)) {
    const t = telas.find((d) => left >= d.bounds.x && left < d.bounds.x + d.bounds.width && top >= d.bounds.y && top < d.bounds.y + d.bounds.height);
    if (t) return t;
  }
  const principal = screen.getPrimaryDisplay();
  return telas.find((d) => d.id !== principal.id) || principal;
}

function lerPosicao(features) {
  const pega = (k) => {
    const m = new RegExp(`(?:^|,)\\s*${k}\\s*=\\s*(-?\\d+)`).exec(features || "");
    return m ? Number(m[1]) : NaN;
  };
  return { left: pega("left"), top: pega("top") };
}

function criarJanela() {
  const win = new BrowserWindow({
    width: 1366,
    height: 860,
    minWidth: 900,
    minHeight: 600,
    title: "Drown",
    icon: ICONE,
    backgroundColor: "#0f0f0f",
    autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true, sandbox: true },
  });
  win.maximize();
  configurarJanela(win);
  win.loadURL(SITE);
  return win;
}

function configurarJanela(win) {
  const wc = win.webContents;

  // Janelas novas: saídas do telão abrem dentro do app; links de fora (Spotify, YouTube…) no navegador.
  wc.setWindowOpenHandler(({ url, features }) => {
    if (ehSaida(url)) {
      const { left, top } = lerPosicao(features);
      const tela = monitorPara(left, top);
      const naPrincipal = tela.id === screen.getPrimaryDisplay().id && screen.getAllDisplays().length > 1;
      return {
        action: "allow",
        overrideBrowserWindowOptions: {
          x: tela.bounds.x,
          y: tela.bounds.y,
          width: naPrincipal ? 1280 : tela.bounds.width,
          height: naPrincipal ? 720 : tela.bounds.height,
          // Num monitor só para o telão, já entra em tela cheia (sem precisar de F11).
          fullscreen: !naPrincipal && screen.getAllDisplays().length > 1,
          autoHideMenuBar: true,
          backgroundColor: "#000000",
          icon: ICONE,
          title: /retorno/.test(url) ? "Drown · Retorno" : "Drown · Público",
          webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true, sandbox: true },
        },
      };
    }
    if (doSite(url)) return { action: "allow", overrideBrowserWindowOptions: { autoHideMenuBar: true, icon: ICONE, backgroundColor: "#0f0f0f" } };
    if (/^https?:|^mailto:|^tel:/.test(url)) shell.openExternal(url);
    return { action: "deny" };
  });

  wc.on("did-create-window", (filha) => configurarJanela(filha));

  // Navegar para fora do Drown na mesma janela: abre no navegador.
  wc.on("will-navigate", (e, url) => {
    if (!doSite(url) && !/^https:\/\/[^/]*supabase\.co\//.test(url)) {
      e.preventDefault();
      shell.openExternal(url);
    }
  });

  // F11 alterna tela cheia; Ctrl+R recarrega; Ctrl+Shift+R recarrega ignorando a cópia guardada.
  wc.on("before-input-event", (e, input) => {
    if (input.type !== "keyDown") return;
    if (input.key === "F11") {
      win.setFullScreen(!win.isFullScreen());
      e.preventDefault();
    } else if (input.control && input.key.toLowerCase() === "r") {
      input.shift ? wc.reloadIgnoringCache() : wc.reload();
      e.preventDefault();
    } else if (input.key === "F12" && !app.isPackaged) {
      wc.toggleDevTools();
    }
  });

  // Sem internet ao abrir: página simples com "tentar de novo" (a cópia offline do site entra quando houver).
  wc.on("did-fail-load", (_e, codigo, _desc, url, principal) => {
    if (!principal || codigo === -3) return; // -3 = navegação cancelada
    const html = `<!doctype html><meta charset="utf-8"><body style="margin:0;height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;background:#0f0f0f;color:#eee;font-family:system-ui,sans-serif">
      <h1 style="margin:0;font-size:22px">Não foi possível abrir o Drown</h1>
      <p style="margin:0;color:#aaa">Confira a internet e tente de novo.</p>
      <button onclick="location.href='${url || SITE}'" style="padding:10px 22px;border:0;border-radius:999px;background:#ee9f1a;color:#111;font-weight:600;font-size:15px;cursor:pointer">Tentar de novo</button></body>`;
    wc.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
  });
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);

  // Só o próprio Drown recebe permissões: monitores (escolher onde abre o telão), tela cheia,
  // notificações e área de transferência. Câmera e microfone não.
  const permitidas = new Set(["window-management", "fullscreen", "notifications", "clipboard-read", "clipboard-sanitized-write"]);
  session.defaultSession.setPermissionRequestHandler((wc, permissao, responder) => {
    responder(doSite(wc.getURL()) && permitidas.has(permissao));
  });
  session.defaultSession.setPermissionCheckHandler((wc, permissao) => !!wc && doSite(wc.getURL()) && permitidas.has(permissao));

  criarJanela();

  // Programa novo (ícone, janela do telão…): baixa sozinho em segundo plano e instala ao fechar o app.
  // As telas do Drown não dependem disso: elas vêm sempre do site publicado.
  if (app.isPackaged) {
    autoUpdater.autoInstallOnAppQuit = true;
    const verificar = () => autoUpdater.checkForUpdatesAndNotify().catch(() => undefined);
    verificar();
    setInterval(verificar, 6 * 60 * 60 * 1000);
  }

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) criarJanela();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
