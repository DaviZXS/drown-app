# Drown para computador

O app do **Drown** (cifras, escala e projeção do culto) para Windows e Linux.

## ⬇️ Baixar

- **Windows:** [Drown-Setup.exe](https://github.com/DaviZXS/drown-app/releases/latest/download/Drown-Setup.exe)
- **Linux:** [Drown.AppImage](https://github.com/DaviZXS/drown-app/releases/latest/download/Drown.AppImage)

Também dá para baixar pelo próprio Drown: botão **"Baixe o app para computador"** na tela inicial ou em Configurações.

> No Windows pode aparecer "O Windows protegeu o computador" (o instalador não tem assinatura paga).
> Clique em **Mais informações → Executar assim mesmo**.

## Atualizações
- As telas do Drown vêm sempre do site publicado: toda melhoria no Drown chega no app na hora.
- O próprio programa se atualiza sozinho: baixa a versão nova em segundo plano e instala ao fechar. Não precisa desinstalar.

## O que muda em relação ao navegador
- Abre como programa, com ícone próprio e sem barra de endereço.
- No Modo Culto, o Público e o Retorno abrem já em tela cheia no monitor escolhido.
- Links de fora (Spotify, YouTube…) abrem no navegador.
- Atalhos: F11 (tela cheia), Ctrl+R (recarregar), Ctrl+Shift+R (recarregar sem a cópia guardada).

## Para quem mexe no código
```
npm install
npm start          # abre o app apontando para o site publicado
npm run dist       # monta o instalador na pasta release/
```
Para lançar uma versão nova do programa, aumente `version` em `package.json` e envie para a `main`:
o GitHub monta e publica em Releases, e os apps instalados se atualizam sozinhos.
