/* Sample D: a pint with some roundness to it. Navy, blue and white only. */
function pint3d(n) {
  var b = ""; for (var i = 0; i < 7; i++) b += '<circle class="bub" style="--i:' + i + '" cx="' + (40 + i * 10) + '" cy="' + (166 - (i % 3) * 8) + '" r="2" fill="#fff"/>';
  var glass = "M22 22Q70 36 118 22L108 170Q70 184 32 170Z";
  return '<svg class="pint" viewBox="0 0 140 196" role="img" aria-label="' + n + ' on"><defs>' +
    '<clipPath id="gl"><path d="' + glass + '"/></clipPath>' +
    '<linearGradient id="gs" x1="0" x2="1"><stop offset="0" stop-color="#050e22"/><stop offset=".3" stop-color="#14356f"/><stop offset=".55" stop-color="#0b2147"/><stop offset="1" stop-color="#030916"/></linearGradient>' +
    '<linearGradient id="gh" x1="0" x2="1"><stop offset="0" stop-color="#cfdcf5"/><stop offset=".35" stop-color="#ffffff"/><stop offset="1" stop-color="#bfd0ee"/></linearGradient></defs>' +
    '<ellipse cx="70" cy="186" rx="44" ry="6" fill="#0b2147" opacity=".35"/>' +
    '<g clip-path="url(#gl)"><rect x="0" y="0" width="140" height="196" fill="#ffffff" opacity=".12"/><rect class="stout" x="0" y="52" width="140" height="140" fill="url(#gs)"/><rect class="head" x="0" y="14" width="140" height="42" fill="url(#gh)"/>' + b + "</g>" +
    '<ellipse class="head" cx="70" cy="24" rx="46" ry="8" fill="#ffffff"/>' +
    '<path d="' + glass + '" fill="none" stroke="#fff" stroke-width="4" stroke-linejoin="round"/><ellipse cx="70" cy="23" rx="48" ry="9" fill="none" stroke="#fff" stroke-width="4"/>' +
    '<path d="M36 46L42 158" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".3"/>' +
    '<text x="72" y="126" text-anchor="middle" font-size="52">' + n + '</text><text x="72" y="148" text-anchor="middle" font-size="13" letter-spacing="1">ON</text></svg>';
}
