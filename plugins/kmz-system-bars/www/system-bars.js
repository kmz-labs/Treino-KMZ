var exec = require('cordova/exec');

// statusHex: cor atrás da barra superior (topo do app).
// navigationHex: cor atrás da barra inferior (menu do app).
// O lado nativo também ajusta o contraste dos ícones de cada barra.
exports.setColors = function (statusHex, navigationHex) {
  exec(null, null, 'KMZSystemBars', 'setColors', [statusHex, navigationHex]);
};
