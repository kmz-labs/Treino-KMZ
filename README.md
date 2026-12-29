# Treino KMZ

App Android de treino da KMZ (pacote `com.kmz.treino`), em preparação para
testes. Lançamento alvo: Android 10/01/2027.

- Perfil com altura, peso e idade
- Treinos sugeridos editáveis A, B, C e D por objetivo: emagrecer, massa
  muscular, condicionamento físico e hipertrofia
- Opção de criar o próprio treino
- Registro rápido durante o treino: séries, repetições, carga, descanso real
  (timer), problema/incômodo e observação por exercício
- Histórico de sessões (com observação e descanso real), água do dia e peso
- Treino em andamento sobrevive a fechar o app e é restaurado ao reabrir
- Aparência do usuário: modo claro, escuro ou sistema, cores prontas e cor
  livre aplicada em toda a interface (topo, fundos, botões, menu e barra de
  status), com contraste legível garantido nos dois modos
- Diálogos próprios do app em pt-BR (sem confirm/alert nativos) e aba
  Créditos com criador, versão e copyright
- Offline, sem conta: dados ficam só no aparelho

Treino sugerido não substitui acompanhamento de profissional de educação
física. Dor ou limitação: adapte, reduza a carga ou pare o exercício.

## Desenvolvimento

Stack leve Cordova (mesma base do KMZ Secure/EletroNIC), sem plugins e sem
splash do Cordova. Ícone próprio em `res/android/icon.svg`; os PNGs por
densidade são gerados no build.

```bash
npm test
npm run check
```

Build Android assinado de teste: workflow preparado fora de
`.github/workflows/` (entrega pelo navegador), hospedado em repositório KMZ
que já guarda os secrets de assinatura; gera só artifact, sem release pública
nesta etapa. Detalhes em `docs/build.md`.

Suporte: kmzsuportt1@gmail.com · Licença proprietária KMZ (ver `LICENSE`).
