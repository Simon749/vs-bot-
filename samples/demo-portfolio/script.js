// Sample behaviour used by the verification checks in Phase 5.
(function () {
  'use strict';

  var button = document.getElementById('greet-button');
  var greeting = document.getElementById('greeting');
  var toggle = document.getElementById('menu-toggle');
  var menu = document.getElementById('menu');
  var year = document.getElementById('year');

  if (year) {
    year.textContent = String(new Date().getFullYear());
  }

  if (button && greeting) {
    button.addEventListener('click', function () {
      greeting.textContent = 'Hello, thanks for visiting!';
    });
  }

  if (toggle && menu) {
    toggle.addEventListener('click', function () {
      var open = menu.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }
})();
