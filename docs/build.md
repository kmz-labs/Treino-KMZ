# Build de teste — Treino KMZ

- Pacote: `com.kmz.treino` · versão base 0.1.0 · versionCode `10000 + run_number`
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
