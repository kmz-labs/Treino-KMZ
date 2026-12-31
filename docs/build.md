# Build de teste — Treino KMZ

- Pacote: `com.kmz.treino` · versão base 0.4.4 · versionCode `10000 + run_number` (trava: > 10009,
  conferido no APK final; run_number <= 9 aborta)
- Workflow: `.github/workflows/build-treino-kmz.yml` no hospedeiro abaixo
  (entregue pelo navegador; o conector não escreve em workflows)
- Hospedeiro: `kmz-labs/AudioMIX` (já guarda os secrets KMZ de assinatura;
  valores nunca são expostos). Checkout de `kmz-labs/Treino-KMZ@main`.
- O workflow roda os testes, gera os ícones PNG do SVG, compila APK release
  assinado com a chave fixa KMZ, remove o splash do Cordova
  (prepare + patch + compile) e falha se o APK contiver `ic_cdv_splashscreen`
  ou `Theme.App.SplashScreen`. Ícone do launcher é `ic_launcher_kmz`
  (+ `_round`/`_foreground`/`_background`, manifesto via edit-config no
  config.xml); o patch apaga os `ic_launcher*` que o Cordova gera e o
  build falha se sobrar recurso com o nome antigo ou se o versionCode
  do APK final for <= 10009.
- Saída: artifact `Treino-KMZ-android-assinado` (APK + SHA256SUMS), 30 dias.
  Sem release pública e sem download no site nesta etapa.
- Atualização por cima: mesmo pacote + mesma chave + versionCode crescente.

- Barras do sistema (0.4.1): `AndroidEdgeToEdge=true`, sem `BackgroundColor`
  fixo (era o verde das barras superior/inferior). Topo e menu desenham atrás
  das barras transparentes com safe-area no CSS, seguindo cor e modo
  claro/escuro; plugin local `plugins/kmz-system-bars` ajusta contraste dos
  ícones e reaplica ao retomar. O patch anti-splash NÃO força mais
  `cdv_background_color` para verde: ficam as cores dia/noite do Cordova.
