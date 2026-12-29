# Build de teste — Treino KMZ

- Pacote: `com.kmz.treino` · versão base 0.4.1 · versionCode `10000 + run_number`
- Workflow preparado: `~/workspace/kmz-site/docs/treino-kmz-via-tomplay-build.yml`
  (fora de `.github/workflows/`; o pai entrega pelo navegador)
- Hospedeiro: `kmz-labs/AudioMIX` (já guarda os secrets KMZ de assinatura;
  valores nunca são expostos). Checkout de `kmz-labs/Treino-KMZ@main`.
- O workflow roda os testes, gera os ícones PNG do SVG, compila APK release
  assinado com a chave fixa KMZ, remove o splash do Cordova
  (prepare + patch + compile) e falha se o APK contiver `ic_cdv_splashscreen`
  ou `Theme.App.SplashScreen`.
- Saída: artifact `Treino-KMZ-android-assinado` (APK + SHA256SUMS), 30 dias.
  Sem release pública e sem download no site nesta etapa.
- Atualização por cima: mesmo pacote + mesma chave + versionCode crescente.

- Barras do sistema (0.4.1): `AndroidEdgeToEdge=true`, sem `BackgroundColor`
  fixo (era o verde das barras superior/inferior). Topo e menu desenham atrás
  das barras transparentes com safe-area no CSS, seguindo cor e modo
  claro/escuro; plugin local `plugins/kmz-system-bars` ajusta contraste dos
  ícones e reaplica ao retomar. O patch anti-splash NÃO força mais
  `cdv_background_color` para verde: ficam as cores dia/noite do Cordova.
