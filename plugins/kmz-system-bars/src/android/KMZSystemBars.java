package com.kmz.treino;

import android.content.res.Configuration;
import android.graphics.Color;
import android.os.Build;
import android.view.View;
import android.view.Window;

import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import org.apache.cordova.CallbackContext;
import org.apache.cordova.CordovaPlugin;
import org.json.JSONArray;
import org.json.JSONException;

/**
 * Barras do sistema seguindo o tema escolhido no app.
 *
 * Com AndroidEdgeToEdge o conteúdo web desenha atrás das barras
 * transparentes (topo e menu inferior já têm safe-area no CSS).
 * Este plugin cuida do que o CSS não alcança: contraste dos ícones
 * de cada barra conforme a cor/modo do tema e, em Android antigo,
 * a cor nativa das barras e do fundo raiz.
 */
public class KMZSystemBars extends CordovaPlugin {
    private Integer statusColor = null;
    private Integer navigationColor = null;

    @Override
    public boolean execute(String action, JSONArray args, CallbackContext callbackContext)
            throws JSONException {
        if (!"setColors".equals(action)) return false;
        try {
            statusColor = Color.parseColor(args.getString(0));
            navigationColor = Color.parseColor(args.getString(1));
        } catch (IllegalArgumentException | JSONException e) {
            callbackContext.error("cor inválida");
            return true;
        }
        apply(0);
        callbackContext.success();
        return true;
    }

    @Override
    public void onResume(boolean multitasking) {
        super.onResume(multitasking);
        // O SystemBarPlugin do Cordova reaplica as cores dele ao retomar;
        // reaplicar logo depois mantém o tema escolhido pelo usuário.
        apply(80);
    }

    @Override
    public void onConfigurationChanged(Configuration newConfig) {
        super.onConfigurationChanged(newConfig);
        apply(80);
    }

    private void apply(long delayMs) {
        if (statusColor == null || navigationColor == null) return;
        final int status = statusColor;
        final int navigation = navigationColor;
        cordova.getActivity().runOnUiThread(() -> {
            Runnable run = () -> applyNow(status, navigation);
            if (delayMs > 0) {
                cordova.getActivity().getWindow().getDecorView().postDelayed(run, delayMs);
            } else {
                run.run();
            }
        });
    }

    @SuppressWarnings("deprecation")
    private void applyNow(int status, int navigation) {
        Window window = cordova.getActivity().getWindow();
        WindowInsetsControllerCompat controller =
                WindowCompat.getInsetsController(window, window.getDecorView());
        // "Light bars" = fundo claro, ícones escuros.
        controller.setAppearanceLightStatusBars(isLight(status));
        controller.setAppearanceLightNavigationBars(isLight(navigation));
        // Android 15+ ignora as cores nativas (barras transparentes sobre
        // o conteúdo); em versões antigas elas pintam as barras de fato.
        window.setStatusBarColor(status);
        window.setNavigationBarColor(navigation);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            // Sem véu do sistema sobre a barra de gestos transparente.
            window.setNavigationBarContrastEnforced(false);
        }
        // Fundo raiz atrás do WebView (insets/overscroll) na cor do menu,
        // nunca no verde fixo antigo.
        View root = cordova.getActivity().findViewById(android.R.id.content);
        if (root != null) root.setBackgroundColor(navigation);
    }

    private static boolean isLight(int color) {
        double luminance = 0.299 * Color.red(color)
                + 0.587 * Color.green(color)
                + 0.114 * Color.blue(color);
        return luminance > 127.5;
    }
}
