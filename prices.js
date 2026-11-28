/* Starting prices, in dollars. This is the ONE place to change them:
   every "from $" on the site (shop cards, home page, order page price list)
   is filled in from this list. The numbers typed in the HTML are only a
   fallback for the rare visitor with JavaScript turned off. */
var PRICES = {
  masks: 40,    // Masks
  figures: 20,  // Figures & statues (bare filament)
  painted: 45,  // Hand-painted figures
  custom: 60,   // Custom pieces: pet statues, gifts, busts
  wall: 25,     // Wall art
  home: 15,     // Home & organization
  decor: 20,    // Decor & seasonal
  props: 150    // Props & big builds
};

(function () {
  var els = document.querySelectorAll('[data-price]');
  for (var i = 0; i < els.length; i++) {
    var p = PRICES[els[i].getAttribute('data-price')];
    if (p != null) els[i].textContent = 'from $' + p;
  }
})();
