# Recursos (ícones e assets)

Esta pasta contém recursos estáticos empacotados com o instalador.

## Ícone do aplicativo

Para personalizar o ícone do `.exe` e dos atalhos:

1. Coloque um arquivo `icon.ico` de 256×256 (recomendado: contém múltiplos tamanhos 16/24/32/48/64/128/256) nesta pasta.
2. Descomente a linha `icon: resources/icon.ico` em `electron-builder.yml`.
3. Rebuild com `npm run package`.

Sem `icon.ico`, o electron-builder usa o ícone padrão do Electron.

## Geração rápida de um .ico a partir de PNG

Use ferramentas como:
- [https://convertico.com](https://convertico.com) (online)
- ImageMagick: `magick convert icon-256.png -define icon:auto-resize=256,128,64,48,32,24,16 icon.ico`
