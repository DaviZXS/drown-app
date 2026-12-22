// Avisa a página que ela está rodando no app de computador (window.drownDesktop).
const { contextBridge } = require("electron");

contextBridge.exposeInMainWorld("drownDesktop", {
  plataforma: process.platform,
});
