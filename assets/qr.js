/* ==========================================================================
   조조 컨텐츠 공장 — 오프라인 QR 코드 생성기 (외부 API·라이브러리 0)
   - Byte 모드 · ECC 레벨 M(기본) · 버전 1~10 자동 선택 (최대 213바이트)
   - 브라우저에서 SVG 문자열을 즉시 생성: JOJO_QR.svg(text, opts)
   - 참조: ISO/IEC 18004 QR Code 표준 (Reed-Solomon GF(256), 마스크 8종)
   ========================================================================== */
(function (root) {
  "use strict";

  // 버전 1~10: 블록당 ECC 코드워드 수 / 블록 수
  var ECC_PER_BLOCK = {
    L: [7, 10, 15, 20, 26, 18, 20, 24, 30, 18],
    M: [10, 16, 26, 18, 24, 16, 18, 22, 22, 26],
    Q: [13, 22, 18, 26, 18, 24, 18, 22, 20, 24],
    H: [17, 28, 22, 16, 22, 28, 26, 26, 24, 28]
  };
  var NUM_BLOCKS = {
    L: [1, 1, 1, 1, 1, 2, 2, 2, 2, 4],
    M: [1, 1, 1, 2, 2, 4, 4, 4, 5, 5],
    Q: [1, 1, 2, 2, 4, 4, 6, 6, 8, 8],
    H: [1, 1, 2, 4, 4, 4, 5, 6, 6, 8]
  };
  var FORMAT_BITS = { L: 1, M: 0, Q: 3, H: 2 }; // error correction level indicator

  function getBit(x, i) { return ((x >>> i) & 1) !== 0; }

  function utf8Bytes(str) {
    if (typeof TextEncoder !== "undefined") return Array.prototype.slice.call(new TextEncoder().encode(str));
    var out = [], s = unescape(encodeURIComponent(str));
    for (var i = 0; i < s.length; i++) out.push(s.charCodeAt(i));
    return out;
  }

  function numRawDataModules(ver) {
    var result = (16 * ver + 128) * ver + 64;
    if (ver >= 2) {
      var numAlign = Math.floor(ver / 7) + 2;
      result -= (25 * numAlign - 10) * numAlign - 55;
      if (ver >= 7) result -= 36;
    }
    return result;
  }
  function numDataCodewords(ver, ecl) {
    return (numRawDataModules(ver) >> 3) - ECC_PER_BLOCK[ecl][ver - 1] * NUM_BLOCKS[ecl][ver - 1];
  }
  function alignPositions(ver) {
    if (ver === 1) return [];
    var numAlign = Math.floor(ver / 7) + 2;
    var step = (ver === 32) ? 26 : Math.ceil((ver * 4 + 4) / (numAlign * 2 - 2)) * 2;
    var result = [6];
    for (var pos = ver * 4 + 10; result.length < numAlign; pos -= step) result.splice(1, 0, pos);
    return result;
  }

  /* ------------------------- GF(256) Reed-Solomon ------------------------- */
  function rsMultiply(x, y) {
    var z = 0;
    for (var i = 7; i >= 0; i--) {
      z = (z << 1) ^ ((z >>> 7) * 0x11D);
      z ^= ((y >>> i) & 1) * x;
    }
    return z;
  }
  function rsDivisor(degree) {
    var result = [];
    for (var i = 0; i < degree - 1; i++) result.push(0);
    result.push(1);
    var root = 1;
    for (var k = 0; k < degree; k++) {
      for (var j = 0; j < result.length; j++) {
        result[j] = rsMultiply(result[j], root);
        if (j + 1 < result.length) result[j] ^= result[j + 1];
      }
      root = rsMultiply(root, 0x02);
    }
    return result;
  }
  function rsRemainder(data, divisor) {
    var result = [];
    for (var i = 0; i < divisor.length; i++) result.push(0);
    for (var k = 0; k < data.length; k++) {
      var factor = data[k] ^ result.shift();
      result.push(0);
      for (var j = 0; j < divisor.length; j++) result[j] ^= rsMultiply(divisor[j], factor);
    }
    return result;
  }

  /* ------------------------- 데이터 코드워드 ------------------------- */
  function buildCodewords(bytes, ecl) {
    var ver = 0;
    for (var v = 1; v <= 10; v++) {
      var capacityBits = numDataCodewords(v, ecl) * 8;
      var countBits = v <= 9 ? 8 : 16;
      if (4 + countBits + bytes.length * 8 <= capacityBits) { ver = v; break; }
    }
    if (!ver) throw new Error("QR: 데이터가 너무 깁니다 (버전 10 초과)");

    var dataCapacity = numDataCodewords(ver, ecl);
    var bits = [];
    function appendBits(val, len) { for (var i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1); }
    appendBits(0x4, 4); // byte mode
    appendBits(bytes.length, ver <= 9 ? 8 : 16);
    for (var i = 0; i < bytes.length; i++) appendBits(bytes[i], 8);

    var totalBits = dataCapacity * 8;
    for (var t = 0; t < 4 && bits.length < totalBits; t++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);
    var padBytes = [0xEC, 0x11], pi = 0;
    while (bits.length < totalBits) { appendBits(padBytes[pi], 8); pi ^= 1; }

    var data = [];
    for (var b = 0; b < bits.length; b += 8) {
      var val = 0;
      for (var k = 0; k < 8; k++) val = (val << 1) | bits[b + k];
      data.push(val);
    }

    // 블록 분할 + ECC 계산 + 인터리브
    var numBlocks = NUM_BLOCKS[ecl][ver - 1];
    var blockEccLen = ECC_PER_BLOCK[ecl][ver - 1];
    var rawCodewords = numRawDataModules(ver) >> 3;
    var numShortBlocks = numBlocks - (rawCodewords % numBlocks);
    var shortBlockLen = Math.floor(rawCodewords / numBlocks);
    var div = rsDivisor(blockEccLen);
    var blocks = [];
    var idx = 0;
    for (var bi = 0; bi < numBlocks; bi++) {
      var datLen = shortBlockLen - blockEccLen + (bi < numShortBlocks ? 0 : 1);
      var dat = data.slice(idx, idx + datLen);
      idx += datLen;
      var ecc = rsRemainder(dat, div);
      if (bi < numShortBlocks) dat.push(0); // 인터리브 건너뛰기용 자리
      blocks.push(dat.concat(ecc));
    }
    var result = [];
    var maxLen = blocks[0].length;
    for (var col = 0; col < maxLen; col++) {
      for (var r = 0; r < numBlocks; r++) {
        if (col !== shortBlockLen - blockEccLen || r >= numShortBlocks) result.push(blocks[r][col]);
      }
    }
    return { version: ver, codewords: result };
  }

  /* ------------------------- 매트릭스 배치 ------------------------- */
  function encode(text, ecl) {
    ecl = ECC_PER_BLOCK[ecl] ? ecl : "M";
    var bytes = utf8Bytes(String(text));
    var built = buildCodewords(bytes, ecl);
    var ver = built.version;
    var size = ver * 4 + 17;
    var modules = [], isFunction = [];
    for (var y = 0; y < size; y++) {
      modules.push(new Array(size).fill(false));
      isFunction.push(new Array(size).fill(false));
    }
    function setFn(x, y, dark) {
      if (x < 0 || x >= size || y < 0 || y >= size) return;
      modules[y][x] = dark; isFunction[y][x] = true;
    }
    // 타이밍 패턴
    for (var i = 0; i < size; i++) { setFn(6, i, i % 2 === 0); setFn(i, 6, i % 2 === 0); }
    // 파인더 패턴 3개
    function finder(cx, cy) {
      for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
        var dist = Math.max(Math.abs(dx), Math.abs(dy));
        setFn(cx + dx, cy + dy, dist !== 2 && dist !== 4);
      }
    }
    finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
    // 정렬 패턴
    var apos = alignPositions(ver);
    for (var ai = 0; ai < apos.length; ai++) for (var aj = 0; aj < apos.length; aj++) {
      if ((ai === 0 && aj === 0) || (ai === 0 && aj === apos.length - 1) || (ai === apos.length - 1 && aj === 0)) continue;
      var ax = apos[ai], ay = apos[aj];
      for (var dy2 = -2; dy2 <= 2; dy2++) for (var dx2 = -2; dx2 <= 2; dx2++) setFn(ax + dx2, ay + dy2, Math.max(Math.abs(dx2), Math.abs(dy2)) !== 1);
    }
    // 포맷 비트 자리 (임시로 마스크 0)
    drawFormatBits(0);
    // 버전 정보 (v7+)
    if (ver >= 7) {
      var rem = ver;
      for (var r = 0; r < 12; r++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1F25);
      var vbits = (ver << 12) | rem;
      for (var vi = 0; vi < 18; vi++) {
        var bit = getBit(vbits, vi);
        var a = size - 11 + (vi % 3), b = Math.floor(vi / 3);
        setFn(a, b, bit); setFn(b, a, bit);
      }
    }
    function drawFormatBits(mask) {
      var data = (FORMAT_BITS[ecl] << 3) | mask;
      var rem2 = data;
      for (var k = 0; k < 10; k++) rem2 = (rem2 << 1) ^ ((rem2 >>> 9) * 0x537);
      var bits = ((data << 10) | rem2) ^ 0x5412;
      for (var i2 = 0; i2 <= 5; i2++) setFn(8, i2, getBit(bits, i2));
      setFn(8, 7, getBit(bits, 6));
      setFn(8, 8, getBit(bits, 7));
      setFn(7, 8, getBit(bits, 8));
      for (var i3 = 9; i3 < 15; i3++) setFn(14 - i3, 8, getBit(bits, i3));
      for (var i4 = 0; i4 < 8; i4++) setFn(size - 1 - i4, 8, getBit(bits, i4));
      for (var i5 = 8; i5 < 15; i5++) setFn(8, size - 15 + i5, getBit(bits, i5));
      setFn(8, size - 8, true); // 다크 모듈
    }
    // 데이터 코드워드 배치 (지그재그)
    var cw = built.codewords;
    var bitIdx = 0;
    for (var right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (var vert = 0; vert < size; vert++) {
        for (var j = 0; j < 2; j++) {
          var x = right - j;
          var upward = ((right + 1) & 2) === 0;
          var yy = upward ? size - 1 - vert : vert;
          if (!isFunction[yy][x] && bitIdx < cw.length * 8) {
            modules[yy][x] = getBit(cw[bitIdx >>> 3], 7 - (bitIdx & 7));
            bitIdx++;
          }
        }
      }
    }
    // 마스크 8종 평가
    function maskAt(m, x, y) {
      switch (m) {
        case 0: return (x + y) % 2 === 0;
        case 1: return y % 2 === 0;
        case 2: return x % 3 === 0;
        case 3: return (x + y) % 3 === 0;
        case 4: return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0;
        case 5: return (x * y) % 2 + (x * y) % 3 === 0;
        case 6: return ((x * y) % 2 + (x * y) % 3) % 2 === 0;
        default: return ((x + y) % 2 + (x * y) % 3) % 2 === 0;
      }
    }
    function applyMask(m) {
      for (var yy2 = 0; yy2 < size; yy2++) for (var xx2 = 0; xx2 < size; xx2++) {
        if (!isFunction[yy2][xx2] && maskAt(m, xx2, yy2)) modules[yy2][xx2] = !modules[yy2][xx2];
      }
    }
    function penalty() {
      var score = 0, x, y2, run, c;
      // 규칙1: 가로·세로 5개 이상 같은 색
      for (y2 = 0; y2 < size; y2++) {
        run = 1;
        for (x = 1; x < size; x++) {
          if (modules[y2][x] === modules[y2][x - 1]) { run++; if (run === 5) score += 3; else if (run > 5) score += 1; }
          else run = 1;
        }
      }
      for (x = 0; x < size; x++) {
        run = 1;
        for (y2 = 1; y2 < size; y2++) {
          if (modules[y2][x] === modules[y2 - 1][x]) { run++; if (run === 5) score += 3; else if (run > 5) score += 1; }
          else run = 1;
        }
      }
      // 규칙2: 2x2 같은 색 블록
      for (y2 = 0; y2 < size - 1; y2++) for (x = 0; x < size - 1; x++) {
        c = modules[y2][x];
        if (c === modules[y2][x + 1] && c === modules[y2 + 1][x] && c === modules[y2 + 1][x + 1]) score += 3;
      }
      // 규칙3: 파인더 유사 패턴 1:1:3:1:1 (+ 여백 4개)
      function hasFinder(arr) {
        var n = 0, s = "";
        for (var i = 0; i < arr.length; i++) s += arr[i] ? "1" : "0";
        var p1 = "10111010000", p2 = "00001011101", pos = -1;
        while ((pos = s.indexOf(p1, pos + 1)) !== -1) n++;
        pos = -1;
        while ((pos = s.indexOf(p2, pos + 1)) !== -1) n++;
        return n;
      }
      for (y2 = 0; y2 < size; y2++) score += 40 * hasFinder(modules[y2]);
      for (x = 0; x < size; x++) {
        var col = [];
        for (y2 = 0; y2 < size; y2++) col.push(modules[y2][x]);
        score += 40 * hasFinder(col);
      }
      // 규칙4: 검은 비율
      var dark = 0;
      for (y2 = 0; y2 < size; y2++) for (x = 0; x < size; x++) if (modules[y2][x]) dark++;
      var pct = dark * 100 / (size * size);
      score += Math.floor(Math.abs(pct - 50) / 5) * 10;
      return score;
    }
    var bestMask = 0, bestScore = Infinity, snapshot = null;
    for (var m = 0; m < 8; m++) {
      applyMask(m);
      drawFormatBits(m);
      var sc = penalty();
      if (sc < bestScore) {
        bestScore = sc; bestMask = m;
        snapshot = modules.map(function (row) { return row.slice(); });
      }
      applyMask(m); // 되돌리기 (XOR)
    }
    drawFormatBits(bestMask);
    // 최종 스냅샷 사용 (마지막 drawFormatBits 는 함수 모듈이라 데이터와 무관)
    modules = snapshot;
    drawFormatBits(bestMask);

    return { version: ver, size: size, mask: bestMask, modules: modules };
  }

  /* ------------------------- SVG 렌더 ------------------------- */
  function svg(text, opts) {
    opts = opts || {};
    var border = opts.border == null ? 4 : opts.border; // 조용 영역(모듈)
    var qr = encode(text, opts.ecl || "M");
    var n = qr.size, t = n + border * 2;
    var path = "";
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
      if (qr.modules[y][x]) path += "M" + (x + border) + "," + (y + border) + "h1v1h-1z";
    }
    var dark = opts.dark || "#050812";
    var light = opts.light || "#ffffff";
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + t + " " + t + '" width="' + (opts.px || 260) + '" height="' + (opts.px || 260) + '" shape-rendering="crispEdges" role="img" aria-label="' +
      ("QR 코드: " + String(text).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;")) + '">' +
      '<rect width="' + t + '" height="' + t + '" fill="' + light + '"/>' +
      '<path d="' + path + '" fill="' + dark + '"/>' +
      "</svg>";
  }

  root.JOJO_QR = { encode: encode, svg: svg, _ecc: ECC_PER_BLOCK, _blocks: NUM_BLOCKS };
})(typeof window !== "undefined" ? window : globalThis);
