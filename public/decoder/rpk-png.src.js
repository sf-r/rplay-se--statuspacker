/* RPLAY 상태창 디코더 — PNG 링크 방식 (rpk v1)
 * 사용: <div id="rpk-root" style="display:contents"></div><script>이 코드</script>
 * PNG 픽셀의 R,G,B 바이트를 차례로 이어 읽는다. 바이트 형식:
 *   "R" "P" "K" 1 | 길이(4바이트, 빅엔디언) | FNV-1a 32비트 해시(4바이트) | 본문(UTF-8)
 *   본문 = 마크업 + "\u0000" + 스크립트1 + "\u0000" + 스크립트2 ...
 * 이미지 서버가 Access-Control-Allow-Origin 헤더를 보내야 픽셀을 읽을 수 있다. */
(function () {
  var URL = "@URL@";
  var W = window, doc = document, root = doc.getElementById("rpk-root"), pending = null;

  // 이미지가 오기 전에 들어온 변수 데이터는 잠시 맡아 두었다가 나중에 넘긴다
  var stub = W.onUpdateData = function (d) { pending = d; };

  function fail(msg) { root.textContent = "상태창을 불러오지 못했어요: " + msg; }

  function mount(text) {
    var parts = text.split("\u0000"), later = [], k,
      dAdd = doc.addEventListener, wAdd = W.addEventListener, oldOnload = W.onload;
    // 문서가 이미 다 로드된 뒤라 DOMContentLoaded / load 는 다시 오지 않는다 → 모아 두었다가 직접 호출
    function hook(orig) {
      return function (type, fn, opt) {
        if (type == "DOMContentLoaded" || type == "load") later.push(fn);
        else orig.call(this, type, fn, opt);
      };
    }
    doc.addEventListener = hook(dAdd); W.addEventListener = hook(wAdd);
    try {
      root.innerHTML = parts[0];
      for (k = 1; k < parts.length; k++) {
        var sc = doc.createElement("script");
        sc.text = parts[k];
        root.appendChild(sc);
      }
    } finally {
      doc.addEventListener = dAdd; W.addEventListener = wAdd;
    }
    if (W.onload && W.onload !== oldOnload) later.push(W.onload);
    for (k = 0; k < later.length; k++) {
      try { var f = later[k]; typeof f == "function" ? f.call(W, new Event("load")) : f.handleEvent(new Event("load")); }
      catch (e) { setTimeout(function () { throw e; }); }
    }
    var real = W.onUpdateData;
    if (pending && real !== stub && typeof real == "function") real(pending);
  }

  var img = new Image();
  img.crossOrigin = "anonymous";
  img.onerror = function () { fail("이미지 주소 또는 CORS 설정 확인"); };
  img.onload = function () {
    try {
      var cv = doc.createElement("canvas");
      cv.width = img.naturalWidth; cv.height = img.naturalHeight;
      var cx = cv.getContext("2d");
      cx.drawImage(img, 0, 0);
      var px = cx.getImageData(0, 0, cv.width, cv.height).data,
        b = new Uint8Array(px.length / 4 * 3), i, j = 0;
      for (i = 0; i < px.length; i += 4) { b[j++] = px[i]; b[j++] = px[i + 1]; b[j++] = px[i + 2]; }
      if (b[0] != 82 || b[1] != 80 || b[2] != 75) throw "rpk 형식이 아님";
      var len = (b[4] << 24 | b[5] << 16 | b[6] << 8 | b[7]) >>> 0,
        sum = (b[8] << 24 | b[9] << 16 | b[10] << 8 | b[11]) >>> 0,
        body = b.subarray(12, 12 + len), h = 2166136261;
      if (body.length != len) throw "데이터가 잘림";
      for (i = 0; i < len; i++) { h ^= body[i]; h = Math.imul(h, 16777619); }
      if ((h >>> 0) != sum) throw "이미지가 변형됨(재압축 등)";
      mount(new TextDecoder().decode(body));
    } catch (e) { fail(e && e.message || e); }
  };
  img.src = URL;
})();
