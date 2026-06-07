# Tradutor Realtime

Aplicação Electron que atua como **middleware entre seu headset e apps de chamada** (Teams, Zoom, Discord, Meet), traduzindo simultaneamente sua voz para o idioma do outro lado e a voz do outro lado para o seu idioma — em tempo real, usando a API da OpenAI.

> Você fala em português, o outro lado ouve em inglês. O outro lado fala em inglês, você ouve em português. Tudo ao vivo, com a voz preservando tom e cadência do falante.

## Como funciona (visão geral)

A versão atual usa **apenas 1 cabo de áudio virtual** (VB-CABLE simples) + **captura de janela via getDisplayMedia** (Windows process loopback). Zero drivers extras.

```
DIREÇÃO A (eu falo → outro ouve)
+-------------------+        +----------------+        +------------------+
| Headset (mic)     | -----> | Sessão A->B    | -----> | CABLE Input      |
+-------------------+        | (PT -> EN)     |        +--------+---------+
                             +----------------+                 |
                                                                v
                                                      [App de chamada usa
                                                       CABLE Output como MIC]

DIREÇÃO B (outro fala → eu ouço)
[App de chamada toca o áudio nos seus fones normalmente]
                                |
                                | + Tradutor captura via "Selecionar janela"
                                v
+------------------------+        +----------------+        +------------------+
| Áudio da janela do app | -----> | Sessão B->A    | -----> | Fones físicos    |
| (getDisplayMedia)      |        | (EN -> PT)     |        +------------------+
+------------------------+        +----------------+
```

## Requisitos

- **Windows 10/11** (a aplicação compila para `.exe`).
- **Node.js 20+** para desenvolvimento.
- **Chave de API da OpenAI** com acesso à API de tradução em tempo real. Crie em <https://platform.openai.com/api-keys>.
- **VB-CABLE** instalado (donationware da VB-Audio Software, ~1MB). Apenas 1 cabo é necessário.

## Instalação do VB-CABLE (passo a passo)

1. Acesse <https://vb-audio.com/Cable/> e baixe o pacote **VBCABLE_Driver_Pack**.
2. Extraia o ZIP em uma pasta local (ex.: `C:\VBCABLE`).
3. Clique com o botão direito em `VBCABLE_Setup_x64.exe` (ou `VBCABLE_Setup.exe` em 32-bit) e escolha **Executar como administrador**.
4. Clique em **Install Driver**.
5. **Reinicie o Windows** após a instalação.
6. Após reiniciar, abra Painel de Controle → Som e verifique a presença de **CABLE Input** (Reprodução) e **CABLE Output** (Gravação).

## Configurando a chave da OpenAI

Há duas formas equivalentes:

- **Pela aplicação**: abra o Tradutor → Configurações ou pelo assistente de primeira execução. A chave é armazenada criptografada via Electron `safeStorage` no seu perfil de usuário.
- **Via `.env`** (apenas em desenvolvimento): copie `.env.example` para `.env` e preencha:
  ```env
  OPENAI_API_KEY=sk-...
  ```

## Como rodar em desenvolvimento

```bash
npm install
npm run dev
```

Isso abre a janela do Electron com hot reload do renderer.

## Como gerar o instalador (.exe)

```bash
npm run package
```

O instalador NSIS será gerado em `release/Tradutor Realtime-Setup-<versão>.exe`.

## Uso passo a passo

1. **Abra o Tradutor Realtime.** Na primeira execução, um assistente vai te guiar pelos 4 passos.
2. **Configure sua chave da OpenAI** (assistente passo 1 ou Configurações).
3. **Confirme que VB-CABLE está instalado** (assistente passo 2).
4. **Configure o app de chamada** (assistente passo 3):
   - **Microfone do app de chamada** → `CABLE Output (VB-Audio Virtual Cable)`.
   - **Alto-falante do app de chamada** → mantenha seus fones físicos normalmente.
5. **No Tradutor, na Direção A** ("Eu falo → o outro ouve"):
   - Captura: seu microfone físico (ex.: "Microfone (Headset USB)").
   - Saída: `CABLE Input` (já vem sugerido com ⭐).
   - De: Auto-detectar ou seu idioma.
   - Para: idioma do outro lado.
   - Clique em **Iniciar tradução**.
6. **Na Direção B** ("Outro fala → eu ouço"):
   - Inicie a chamada primeiro.
   - Clique em **"Selecionar janela / aba do app de chamada"**.
   - Escolha a janela (Teams/Zoom/Discord) ou aba do navegador (Meet) no picker do Windows.
   - **Marque a opção "Compartilhar áudio"** no picker.
   - Saída: seus fones físicos (sugerido por padrão).
   - De: Auto-detectar.
   - Para: seu idioma.
   - Clique em **Iniciar tradução**.

### Modos

- **Contínuo (padrão)**: o modelo detecta automaticamente quando alguém está falando.
- **Push-to-talk**: segure as teclas configuradas (padrão F1 para sua fala, F2 para escutar). As hotkeys são globais — funcionam mesmo quando o Tradutor está minimizado.

## Configurações por aplicativo

| App      | Microfone (capturar saída do Tradutor) | Alto-falante                | Direção B (captura)         |
| -------- | --------------------------------------- | --------------------------- | --------------------------- |
| Teams    | CABLE Output                            | Fones físicos               | Selecione "Microsoft Teams" |
| Zoom     | CABLE Output                            | Fones físicos               | Selecione "Zoom Meeting"    |
| Discord  | CABLE Output                            | Fones físicos               | Selecione "Discord"         |
| Meet (Chrome) | CABLE Output                       | Fones físicos               | Selecione a aba do Meet     |

## Por que ouço o áudio original junto da tradução?

Sim, isso é esperado. Como a versão atual usa **getDisplayMedia para capturar o áudio do app de chamada** (em vez de um segundo cabo virtual), o áudio original continua tocando normalmente nos seus fones. A tradução toca em paralelo.

**Como reduzir a sobreposição:**

- Abaixe o volume do app de chamada para ~30-50% (não mute, ou o Tradutor não captura nada).
- Ou roteie o áudio do app para um dispositivo que você não esteja usando (ex.: speakers internos mudos), mantendo apenas a tradução nos fones.

Essa abordagem foi escolhida por dispensar a instalação de um segundo cabo virtual (VB-CABLE A+B) ou reboot adicional.

## Custos estimados

A API cobra **US$ 0,034 por minuto** de áudio processado. Como o Tradutor mantém duas sessões (uma por direção), o custo total de uma chamada bidirecional fica em torno de **US$ 4,08/hora por direção**, totalizando **~US$ 8/hora**. O painel mostra o tempo decorrido e o custo estimado.

## Idiomas suportados

- **Entrada (auto-detectada)**: 70+ idiomas. Veja a lista completa na UI.
- **Saída**: 13 idiomas — Português, Inglês, Espanhol, Francês, Alemão, Italiano, Japonês, Chinês, Russo, Coreano, Híndi, Indonésio, Vietnamita.

## Troubleshooting

### "Nenhum dispositivo encontrado" ou nomes em branco

Permissão de microfone não foi concedida. Reinicie o Tradutor e permita acesso quando solicitado.

### VB-CABLE não detectado mesmo após instalar

- Confirme que reiniciou o Windows após a instalação.
- Em **Painel de Controle → Som**, certifique-se de que `CABLE Input` e `CABLE Output` aparecem.
- Clique em **Verificar novamente** no assistente.

### O outro lado escuta minha voz original junto com a tradução

Você configurou o microfone do app de chamada incorretamente. Ele deve ser `CABLE Output`, **não** o seu mic físico.

### O picker não mostra áudio na janela selecionada

- Algumas aplicações com DRM (raro em apps de chamada) bloqueiam captura de áudio. Tente capturar a tela inteira como alternativa.
- No picker, **certifique-se de marcar a caixa "Compartilhar áudio"** antes de confirmar.
- No Teams desktop, se mesmo assim não capturar, fechar e abrir o Teams costuma resolver.

### Eco / loop de tradução

Se o áudio traduzido (que toca nos seus fones) for capturado de volta pelo `getDisplayMedia`, pode ocorrer eco. Mitigação:
- Use fones com boa vedação (não speakers abertos).
- O modelo de tradução evita re-traduzir fala já no idioma alvo, então loops curtos tendem a se autocorrigir.

### O modelo fica em silêncio quando o outro lado fala no idioma alvo

Comportamento esperado. O modelo evita re-traduzir fala que já está no idioma alvo.

### "OPENAI_API_KEY ausente"

Abra **Configurações** e salve sua chave. Em desenvolvimento você também pode usar um arquivo `.env`.

### Hotkey de push-to-talk não funciona

Alguma outra aplicação pode estar registrando o mesmo atalho globalmente. Mude para outra tecla em Configurações.

## Roadmap: clonagem de voz (não implementado)

Hoje a tradução usa as vozes sintéticas pré-definidas da API da OpenAI. Para que a tradução
saia com a **sua voz real** (Direção A) e a **voz real da outra pessoa** (Direção B), seria
necessário usar o programa Custom Voices da OpenAI (acesso limitado, contato via sales) ou
montar um pipeline alternativo com STT + tradução + TTS clonado externo.

Arquitetura alvo (estimada, ainda não implementada):

1. **STT** em tempo real — modelo de transcrição em streaming.
2. **Tradução** — LLM chamado por frase/segmento curto.
3. **TTS clonado** — ex.: ElevenLabs Voice Cloning, com voz amostrada da pessoa durante os primeiros
   ~30 segundos da chamada.

Custos e contrapartidas:

- Latência sobe de ~500 ms (atual) para ~1,5–3 s por frase (STT + LLM + TTS encadeados).
- Custo total ~2–4× maior (cada provedor cobra à parte).
- O motor `TranslationSession` precisaria ser refeito para o pipeline encadeado (sem WebRTC direto
  com a OpenAI). Os componentes de UI/configuração continuam reutilizáveis.

Por enquanto a feature fica adiada; a versão atual prioriza latência baixa com voz sintética.

## Estrutura do projeto

```
src/
├── main/         # Processo principal do Electron (Node.js)
├── preload/      # Bridge segura main↔renderer
├── shared/       # Tipos e listas de idiomas
└── renderer/     # UI React + WebRTC
    ├── translation/  # TranslationSession, PttController, DeviceManager
    ├── components/   # DirectionPanel, LoopbackPicker, LanguageSelector, etc
    ├── hooks/        # useDevices, useTranslationSession
    └── store/        # Zustand sincronizado com electron-store
```

## Licença

MIT.
