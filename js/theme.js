/* 가장 먼저 실행되는 스크립트
   1. 보안 : Trusted Types 기본 정책 (HTML을 넣는 모든 곳을 한 번 더 검사)
   2. 다크 모드·보기 설정을 화면이 그려지기 전에 적용 (깜빡임 방지)
   인라인 스크립트를 쓰지 않기 위해 별도 파일로 분리했습니다. */
(function () {
  /* ---------- 1. Trusted Types 기본 정책 ----------
     CSP의 require-trusted-types-for 'script' 때문에 innerHTML 같은 위험한 곳에 문자열을 넣으면
     반드시 이 정책을 거칩니다. 사이트 코드는 이미 글자를 이스케이프하지만,
     만약을 대비해 스크립트 태그, on으로 시작하는 이벤트 속성, javascript: 주소를 한 번 더 걸러 냅니다. */
  if (window.trustedTypes && trustedTypes.createPolicy && !trustedTypes.defaultPolicy) {
    /* 글자를 정규식으로 지우면 정상 글자까지 망가질 수 있어서, 화면에 붙지 않는 빈 문서에 먼저 넣어 보고
       위험한 태그나 속성이 실제로 있을 때만 그 부분을 지웁니다. 문제가 없으면 원래 문자열을 그대로 씁니다.
       빈 문서(createHTMLDocument)에서는 그림을 불러오지 않으므로 onerror 같은 코드도 실행되지 않습니다. */
    var inert = trustedTypes.createPolicy("yogi-inert", { createHTML: function (s) { return s; } });
    var sandbox = document.implementation.createHTMLDocument("");
    var BAD_TAG = /^(script|iframe|object|embed|base|meta|link|frame|frameset|template|portal|applet)$/;
    var URL_ATTR = /^(href|src|xlink:href|action|formaction|poster|background|data|codebase|ping)$/;
    var BAD_URL = /^(javascript|vbscript|livescript):|^data:(?!image\/(png|jpe?g|gif|webp);)/i;
    var blocked = 0;
    function sanitize(html) {
      html = String(html);
      if (html.indexOf("<") < 0) return html;
      var box = sandbox.createElement("div");
      box.innerHTML = inert.createHTML(html);
      var bad = false, all = box.querySelectorAll("*");
      for (var i = 0; i < all.length; i++) {
        var node = all[i];
        if (BAD_TAG.test(node.localName)) { node.remove(); bad = true; continue; }
        for (var j = node.attributes.length - 1; j >= 0; j--) {
          var at = node.attributes[j], name = at.name.toLowerCase();
          if (/^on/.test(name) || name === "srcdoc" ||
              (URL_ATTR.test(name) && BAD_URL.test(at.value.replace(/[\s\u0000-\u001F]+/g, "")))) {
            node.removeAttribute(at.name); bad = true;
          }
        }
      }
      if (!bad) return html;
      blocked++;
      if (window.console) console.warn("[요기조기 보안] 위험한 HTML을 걸러 냈어요 (" + blocked + ")");
      return box.innerHTML;
    }
    trustedTypes.createPolicy("default", {
      createHTML: sanitize,
      /* 스크립트 파일은 우리 사이트의 서비스 워커만 허용 */
      createScriptURL: function (u) {
        var url = new URL(u, location.href);
        if (url.origin === location.origin && /\/sw\.js$/.test(url.pathname)) return url.href;
        throw new TypeError("허용되지 않은 스크립트 주소");
      },
      /* 문자열을 코드로 실행하는 것(eval 등)은 전부 거부 */
      createScript: function () { throw new TypeError("문자열 코드 실행은 허용되지 않아요"); }
    });
  }

  /* ---------- 2. 테마 · 보기 설정 ---------- */
  var d = document.documentElement;
  function get(k) { try { var v = localStorage.getItem(k); return v === null ? null : JSON.parse(v); } catch (e) { return null; } }
  var t = get("ktg-theme");
  if (t !== "dark" && t !== "light") t = window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  d.setAttribute("data-theme", t);
  var a = get("ktg-a11y") || {};
  if (a.font === "lg" || a.font === "xl") d.setAttribute("data-font", a.font);
  if (a.contrast === true) d.setAttribute("data-contrast", "high");
  if (a.motion === true) d.setAttribute("data-motion", "reduce");
})();
