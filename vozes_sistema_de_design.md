---
name: "Vozes — Sistema de Design"
description: "Identidade visual acolhedora, contemporânea e acessível para a plataforma de apoio vocal Vozes, voltada a equipes de louvor."
---

## Overview

O sistema de design **Vozes** foi criado para apoiar cantores e ministros de louvor de 20 a 60 anos, unindo a estética envolvente de plataformas musicais modernas à clareza necessária para quem tem pouca familiaridade com tecnologia.

A interface adota um tema escuro elegante em tons profundos de grafite e violeta-noite, com superfícies em camadas suaves e um violeta luminoso para ações principais e estados ativos. Todo controle combina ícones simples com rótulos claros em português do Brasil, áreas de toque generosas e hierarquia tipográfica direta.

## Colors

A paleta parte de uma base grafite-violeta (`#15121B`) que reduz o cansaço visual durante ensaios e evita o contraste agressivo do preto puro. O destaque principal usa tons luminosos de violeta (`#D0BCFF` e `#A078FF`) inspirados em interfaces musicais contemporâneas, enquanto o âmbar quente (`#FFB869`) sinaliza compromissos próximos, como a próxima escala.

- **Primary & Primary Container:** Ações principais ("Entrar", "Praticar", "Play"), item ativo na navegação e controles selecionados de guia vocal.
- **Surfaces:** Camadas tonais progressivas (`surface-container-lowest` a `surface-container-highest`) separam cartões, barras de busca e o player sem depender de bordas pesadas.
- **Tertiary:** Destaques pontuais para a próxima escala e indicações de atenção gentil.
- **Status (`success`, `warning`, `error`):** Exclusivos para estados de carregamento concluído, indisponibilidade de guia ou alertas de erro.

```yaml
colors:
  primary: "#D0BCFF"
  on-primary: "#3C0091"
  primary-container: "#A078FF"
  on-primary-container: "#14003B"
  secondary: "#D0BCFF"
  on-secondary: "#372464"
  secondary-container: "#513E7F"
  on-secondary-container: "#C3ADF7"
  tertiary: "#FFB869"
  on-tertiary: "#482900"
  tertiary-container: "#CA801E"
  on-tertiary-container: "#190B00"
  success: "#6EE7B7"
  on-success: "#022C22"
  warning: "#FCD34D"
  on-warning: "#422006"
  error: "#FFB4AB"
  on-error: "#690005"
  error-container: "#93000A"
  on-error-container: "#FFDAD6"
  background: "#15121B"
  on-background: "#E7E0ED"
  surface: "#15121B"
  surface-dim: "#15121B"
  surface-bright: "#3B3742"
  surface-container-lowest: "#0F0D15"
  surface-container-low: "#1D1A23"
  surface-container: "#211E27"
  surface-container-high: "#2C2832"
  surface-container-highest: "#37333D"
  on-surface: "#E7E0ED"
  surface-variant: "#494454"
  on-surface-variant: "#CBC3D7"
  outline: "#958EA0"
  outline-variant: "#494454"
  inverse-surface: "#E7E0ED"
  inverse-on-surface: "#322F39"
  inverse-primary: "#6D3BD7"
  shadow: "#000000"
  scrim: "#000000"
```

## Typography

A tipografia sem serifa prioriza legibilidade imediata em celulares e computadores, inclusive para leitura de letras musicais à distância. **Alata** traz personalidade geométrica e acolhedora para títulos, enquanto **Instrument Sans** garante leitura confortável em parágrafos, botões e versos. **Source Code Pro** padroniza valores numéricos de tempo, BPM e semitons.

```yaml
typography:
  display-lg:
    fontFamily: "Alata"
    fontSize: 40px
    fontWeight: 400
    lineHeight: 48px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Alata"
    fontSize: 28px
    fontWeight: 400
    lineHeight: 36px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Alata"
    fontSize: 32px
    fontWeight: 400
    lineHeight: 40px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Alata"
    fontSize: 24px
    fontWeight: 400
    lineHeight: 32px
    letterSpacing: 0px
  headline-sm:
    fontFamily: "Alata"
    fontSize: 20px
    fontWeight: 400
    lineHeight: 28px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Instrument Sans"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: 0px
  title-md:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 26px
    letterSpacing: 0px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Instrument Sans"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
  mono-md:
    fontFamily: "Source Code Pro"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
```

## Layout & Spacing

No celular, o layout usa coluna única fluida com margens laterais confortáveis (`16px` a `20px`) e barra de navegação inferior fixa com 4 destinos (`Início`, `Escalas`, `Músicas`, `Treinos`). No desktop (`1280px+`), a navegação passa para uma barra lateral esquerda fixa (`240px`) acompanhada de área principal centrada até `1120px`, mantendo o player acessível sem cobrir controles ou letras.

A escala de espaçamento segue múltiplos de `4px` e `8px`, com áreas de toque mínimas de `48px` de altura em botões e itens clicáveis.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 40px
  page-margin: 20px
```

## Elevation & Depth

A hierarquia visual usa **camadas tonais** em vez de sombras pesadas: o fundo da página (`surface`) recebe cartões em `surface-container-low` e `surface-container`, enquanto controles interativos elevados (como o player de áudio ou barra inferior) usam `surface-container-high` com contorno sutil em `outline-variant`.

## Shapes

Cantos suavemente arredondados transmitem acolhimento e modernidade musical. Cartões principais usam `rounded-lg` (`16px`), botões e campos de entrada usam `rounded-md` (`12px`), e pílulas de filtro ou seletores usam `rounded-full`.

```yaml
rounded:
  sm: 6px
  DEFAULT: 10px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

As transições são suaves, discretas e nunca atrasam tarefas importantes. Aberturas de cartão e trocas de estado usam curvas desaceleradas (`ease-out`) em `150ms` a `220ms`, animando apenas `transform`, `opacity` e cores. Todas as animações respeitam `prefers-reduced-motion: reduce`.

```yaml
motion:
  state-change:
    duration: 140ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tom de voz:** Acolhedor, claro e direto, como um líder de louvor experiente orientando a equipe ("Olá, Mariana! Tudo pronto para o ensaio de domingo."). Evite jargões técnicos ou termos em inglês sem necessidade.
- **Capitalização:** Frases em *sentence case* em títulos, botões e rótulos ("Minha escala", "Voltar ao tom original").
- **Rótulos de ação:** Sempre combinar ícone e texto legível em português ("Ouvir guia", "Praticar música", "Buscar música").
- **Estados vazios e erros:** Explicar o que aconteceu em linguagem simples e oferecer o próximo passo imediato ("Nenhuma música encontrada com esse nome. Tente outro termo ou limpe a busca.").
- **Formatação:** Datas por extenso ou curtas em português ("Domingo, 12 de abril"), tempos em `mm:ss` (`04:18`) e andamento em `BPM` (`72 BPM`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
