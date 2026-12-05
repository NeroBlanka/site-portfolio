/* A listing URL must not silently show the first project's detail. */
(function () {
  'use strict';
  if (!new URLSearchParams(window.location.search).get('id')) {
    window.location.replace('projets.html');
  }
})();
