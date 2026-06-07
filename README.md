# 🎙️ Tradutor Realtime

> Tradução de voz **bidirecional e simultânea** para chamadas (Teams, Zoom, Discord, Meet) — você fala em português, o outro lado ouve em inglês ao vivo, e vice-versa.

![Electron](https://img.shields.io/badge/Electron-2C2E3B?logo=electron&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![OpenAI](https://img.shields.io/badge/OpenAI_Realtime_API-412991?logo=openai&logoColor=white)
![Zustand](https://img.shields.io/badge/Zustand-000000?logo=react&logoColor=white)

**[Português](#-português) · [English](#-english)**

---

## 🇧🇷 Português

### O problema

Reuniões internacionais travam na barreira do idioma. Soluções de legenda existem, mas
quebram o fluxo da conversa. A proposta aqui é diferente: um **middleware de áudio** que se
coloca entre o seu headset e o app de chamada e traduz **a voz** nas duas direções, em tempo
real, preservando tom e cadência do falante.

> Você fala em português → o outro lado ouve em inglês. O outro fala em inglês → você ouve em
> português. Tudo ao vivo, com latência de ~500 ms.

### Destaques técnicos

- **Pipeline de áudio em tempo real bidirecional** com duas sessões WebRTC independentes
  (uma por direção), conectadas à **OpenAI Realtime API**.
- **Captura sem drivers extras**: usa apenas **1 cabo virtual** (VB-CABLE) + **captura de janela
  via `getDisplayMedia`** (Windows process loopback) para o áudio do outro lado — zero segundo cabo, zero reboot adicional.
- **Echo gate** próprio: evita que a tradução que toca nos fones seja recapturada e re-traduzida
  (loop de eco), e o modelo evita re-traduzir fala já no idioma alvo.
- **Push-to-talk com hotkeys globais** (funciona com o app minimizado) além do modo contínuo com VAD.
- **Segurança da chave**: a `OPENAI_API_KEY` nunca sai do *main process* do Electron e é
  armazenada criptografada via `safeStorage`.
- **Painel de custo** em tempo real (tempo decorrido + estimativa em US$).
- **70+ idiomas** de entrada (auto-detectados) e **13** de saída.

### Arquitetura

```
DIREÇÃO A (eu falo → outro ouve)
┌───────────────┐     ┌──────────────┐     ┌──────────────┐
│ Headset (mic) │ ──> │ Sessão A→B   │ ──> │ CABLE Input  │ ─> [app usa CABLE Output como MIC]
└───────────────┘     │ (PT → EN)    │     └──────────────┘
                      └──────────────┘

DIREÇÃO B (outro fala → eu ouço)
┌────────────────────────┐     ┌──────────────┐     ┌──────────────┐
│ Áudio da janela do app │ ──> │ Sessão B→A   │ ──> │ Fones físicos│
│ (getDisplayMedia)      │     │ (EN → PT)    │     └──────────────┘
└────────────────────────┘     └──────────────┘
```

### Stack

| Camada | Tecnologia |
| --- | --- |
| App desktop | Electron 33 |
| UI | React 18 + TypeScript |
| Estado | Zustand |
| Build | electron-vite + electron-builder (instalador NSIS) |
| Testes | Vitest |
| IA / voz | OpenAI Realtime API (WebRTC) |
| Áudio | VB-CABLE + `getDisplayMedia` (process loopback) |

### Como rodar

```bash
npm install
npm run dev            # janela Electron com hot reload
npm run package        # gera o instalador .exe (NSIS)
```

Requer **Windows 10/11**, **Node 20+**, uma **chave da OpenAI** e o **VB-CABLE** instalado.
A chave pode ser configurada pela própria UI (assistente de primeira execução) ou via `.env`.

### Roadmap

Clonagem de voz (saída com a voz real do falante) via pipeline STT → tradução → TTS clonado.
Atualmente a tradução usa as vozes sintéticas da OpenAI, priorizando latência baixa.

---

## 🇺🇸 English

### The problem

International meetings stall on the language barrier. Caption tools exist but break the flow of
conversation. This takes a different route: an **audio middleware** that sits between your headset
and the call app and translates **the actual voice** in both directions, in real time, preserving
the speaker's tone and cadence.

> You speak Portuguese → the other side hears English. They speak English → you hear Portuguese.
> All live, with ~500 ms latency.

### Technical highlights

- **Real-time bidirectional audio pipeline** with two independent WebRTC sessions (one per
  direction) wired to the **OpenAI Realtime API**.
- **No extra drivers**: a single virtual cable (VB-CABLE) plus **window audio capture via
  `getDisplayMedia`** (Windows process loopback) — no second cable, no extra reboot.
- **Custom echo gate** that prevents the translated audio playing in your headphones from being
  recaptured and re-translated; the model also skips re-translating speech already in the target language.
- **Global push-to-talk hotkeys** (work while minimized) plus a continuous VAD mode.
- **Key safety**: the `OPENAI_API_KEY` never leaves Electron's main process and is stored
  encrypted via `safeStorage`.
- **Live cost panel** (elapsed time + USD estimate).
- **70+ input languages** (auto-detected), **13 output languages**.

### Stack

Electron 33 · React 18 · TypeScript · Zustand · electron-vite/electron-builder · Vitest ·
OpenAI Realtime API (WebRTC) · VB-CABLE + `getDisplayMedia`.

### Getting started

```bash
npm install
npm run dev            # Electron window with hot reload
npm run package        # build the .exe installer (NSIS)
```

Requires **Windows 10/11**, **Node 20+**, an **OpenAI API key**, and **VB-CABLE** installed.
The key can be set from the in-app first-run wizard or via `.env`.

---

<sub>Autor / Author: **Paulo Bueno** · [github.com/paulobueno164](https://github.com/paulobueno164)</sub>
