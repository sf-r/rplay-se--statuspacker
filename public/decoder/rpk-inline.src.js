/* RPLAY 상태창 디코더 — 인라인 방식 (rpk v1)
 * 사용: <div id="rpk-root" style="display:contents"></div><script>이 코드</script>
 * DATA = (마크업 + "\u0000" + 스크립트1 + "\u0000" + 스크립트2 ...)을 UTF-8 → deflate-raw → base64 한 문자열
 * 동기 실행이라 window.onUpdateData 가 원본과 같은 시점에 준비된다. */
(function () {
  var DATA = "@DATA@";

  // deflate-raw 해제기 (stored / fixed / dynamic 블록 모두 지원)
  function inflate(d) {
    var o = [], p = 0, b = 0, c = 0, i, LB = [], LE = [], DB = [], DE = [], v = 3;
    for (i = 0; i < 28; i++) { LB[i] = v; LE[i] = i < 8 ? 0 : (i - 4) >> 2; v += 1 << LE[i]; }
    LB[28] = 258; LE[28] = 0; v = 1;
    for (i = 0; i < 30; i++) { DB[i] = v; DE[i] = i < 4 ? 0 : (i - 2) >> 1; v += 1 << DE[i]; }
    function bits(n) { var r = 0, k = 0; while (k < n) { if (!c) { b = d[p++]; c = 8; } r |= (b & 1) << k; b >>= 1; c--; k++; } return r; }
    function table(l, n) {
      var t = { c: new Uint16Array(16), s: new Uint16Array(n) }, f = new Uint16Array(16), j;
      for (j = 0; j < n; j++) t.c[l[j]]++;
      t.c[0] = 0;
      for (j = 1; j < 16; j++) f[j] = f[j - 1] + t.c[j - 1];
      for (j = 0; j < n; j++) if (l[j]) t.s[f[l[j]]++] = j;
      return t;
    }
    function sym(t) {
      var a = 0, f = 0, x = 0, l, n;
      for (l = 1; l < 16; l++) { a |= bits(1); n = t.c[l]; if (a - n < f) return t.s[x + a - f]; x += n; f += n; f <<= 1; a <<= 1; }
      return -1;
    }
    var fin, ty, lt, dt, l, n, s, q, g;
    do {
      fin = bits(1); ty = bits(2);
      if (ty == 0) { c = 0; n = d[p] | d[p + 1] << 8; p += 4; while (n--) o.push(d[p++]); continue; }
      if (ty == 1) {
        l = []; for (i = 0; i < 288; i++) l[i] = i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8; lt = table(l, 288);
        l = []; for (i = 0; i < 30; i++) l[i] = 5; dt = table(l, 30);
      } else {
        var hl = bits(5) + 257, hd = bits(5) + 1, hc = bits(4) + 4,
          O = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15], cl = [];
        for (i = 0; i < 19; i++) cl[i] = 0;
        for (i = 0; i < hc; i++) cl[O[i]] = bits(3);
        var ct = table(cl, 19); l = [];
        while (l.length < hl + hd) {
          s = sym(ct);
          if (s < 16) l.push(s);
          else if (s == 16) { q = l[l.length - 1]; g = 3 + bits(2); while (g--) l.push(q); }
          else { g = s == 17 ? 3 + bits(3) : 11 + bits(7); while (g--) l.push(0); }
        }
        lt = table(l.slice(0, hl), hl); dt = table(l.slice(hl), hd);
      }
      for (;;) {
        s = sym(lt);
        if (s < 256) o.push(s);
        else if (s == 256) break;
        else { s -= 257; n = LB[s] + bits(LE[s]); q = sym(dt); g = DB[q] + bits(DE[q]); q = o.length - g; while (n--) o.push(o[q++]); }
      }
    } while (!fin);
    return new Uint8Array(o);
  }

  var root = document.getElementById("rpk-root");
  try {
    var a = atob(DATA), u = new Uint8Array(a.length), k;
    for (k = 0; k < a.length; k++) u[k] = a.charCodeAt(k);
    var parts = new TextDecoder().decode(inflate(u)).split("\u0000");
    root.innerHTML = parts[0];                      // 마크업 + <style>
    for (k = 1; k < parts.length; k++) {            // 스크립트는 순서대로 하나씩 실행
      var sc = document.createElement("script");
      sc.text = parts[k];
      root.appendChild(sc);
    }
  } catch (e) {
    root.textContent = "상태창을 풀지 못했어요: " + e;
  }
})();
