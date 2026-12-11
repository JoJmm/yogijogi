"""보안 테스트 : CSP 위반 없음, XSS 페이로드가 실행되지 않음, 공유 링크·저장소 검증"""
import asyncio, json, urllib.parse
from playwright.async_api import async_playwright
import sys
# 사용법 : 사이트 폴더에서 python3 -m http.server 8765, 다른 터미널에서 python3 -m http.server 8767 (tests/framer 폴더, iframe 공격 흉내)
BASE=sys.argv[1] if len(sys.argv)>1 else "http://127.0.0.1:8765"
P='<img src=x onerror="window.__pwn=(window.__pwn||0)+1">'
res=[]
def check(name, ok, extra=""): res.append((ok,name,extra)); print(("PASS " if ok else "FAIL ")+name, extra)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        ctx=await b.new_context(viewport={"width":1280,"height":860})
        await ctx.route("**/api.open-meteo.com/**", lambda r: r.abort())
        pg=await ctx.new_page(); errs=[]
        pg.on("console",lambda m: errs.append(m.text) if m.type=="error" else None)
        pg.on("pageerror",lambda e: errs.append(str(e)))
        # 1) 악성 공유 링크
        evil={"title":P*3,"days":[{"items":["place:gyeongbokgung","place:<script>","__proto__","place:gyeongbokgung",{"x":1},"food:busan-dwaeji-gukbap"],"memo":P+"x"*1000}]+[{"items":["place:haeundae"],"memo":""}]*30,"__proto__":{"admin":True},"extra":"junk"}
        await pg.goto(BASE+"/planner.html#plan="+urllib.parse.quote(json.dumps(evil)))
        await pg.wait_for_timeout(900)
        st=await pg.evaluate("""()=>({days:document.querySelectorAll('.days .day').length,
            items:document.querySelectorAll('.days .pi').length, imgx:document.querySelectorAll('img[src="x"]').length,
            title:(document.querySelector('#plan-title')||{}).value||'', pwn:window.__pwn||0, admin:({}).admin})""")
        check("공유 링크 : Day 10개로 제한", st["days"]==10, str(st["days"]))
        check("공유 링크 : 없는 장소·중복·이상한 값 제거", st["items"]==2+1, str(st["items"]))  # 경복궁, 돼지국밥, Day2 해운대(이후 중복 제거)
        check("공유 링크 : 제목 40자 제한·스크립트 미실행", len(st["title"])<=40 and st["pwn"]==0 and st["imgx"]==0, repr(st["title"][:20]))
        check("프로토타입 오염 없음", st["admin"] is None)
        # 너무 긴 링크는 무시
        await pg.goto("about:blank"); await pg.goto(BASE+"/planner.html#plan="+"a"*9000); await pg.wait_for_timeout(500)
        check("너무 긴 공유 링크는 무시", await pg.evaluate("document.querySelector('.shared-banner').hidden"))
        # 2) 저장소 변조
        await pg.goto(BASE+"/index.html"); await pg.wait_for_timeout(300)
        await pg.evaluate("""(P)=>{localStorage.setItem('ktg-fav', JSON.stringify(['place:gyeongbokgung','place:"><img src=x onerror=1>', 5, 'place:gyeongbokgung']));
          localStorage.setItem('ktg-checklist', JSON.stringify({checked:['c1','x" onfocus="alert(1)'],custom:[{id:'cu123456789',text:P},{id:'cu1" autofocus onfocus="window.__pwn=9',text:'hi'}]}));
          localStorage.setItem('ktg-plan', JSON.stringify({title:P,days:[{items:['place:<x>','place:haeundae'],memo:P}]}));}""", P)
        await pg.goto(BASE+"/tips.html"); await pg.wait_for_timeout(800)
        t=await pg.evaluate("""()=>({cu:document.querySelectorAll('#checklist li').length, bad:[...document.querySelectorAll('input[id]')].filter(i=>/["<>\\s]/.test(i.id)).length,
             txt:[...document.querySelectorAll('#checklist label')].some(l=>l.textContent.includes('<img')), pwn:window.__pwn||0, imgx:document.querySelectorAll('img[src="x"]').length})""")
        check("체크리스트 : 변조된 ID 거부, 글자는 글자로만", t["bad"]==0 and t["pwn"]==0 and t["imgx"]==0 and t["txt"], str(t))
        await pg.goto(BASE+"/planner.html"); await pg.wait_for_timeout(700)
        f=await pg.evaluate("()=>({fav:document.querySelector('#fav-count')?document.querySelector('#fav-count').textContent:'', items:document.querySelectorAll('.days .pi').length, pwn:window.__pwn||0, imgx:document.querySelectorAll('img[src=\"x\"]').length})")
        check("즐겨찾기·일정 저장소 변조 걸러냄", f["fav"] in ("1",) and f["items"]==1 and f["pwn"]==0 and f["imgx"]==0, str(f))
        # 3) 검색창
        await pg.goto(BASE+"/index.html"); await pg.wait_for_timeout(400)
        await pg.keyboard.press("Control+k"); await pg.fill("#search-input", P); await pg.wait_for_timeout(300)
        v=await pg.evaluate("()=>({len:document.querySelector('#search-input').value.length, pwn:window.__pwn||0, imgx:document.querySelectorAll('img[src=\"x\"]').length})")
        check("검색창 : 40자 제한·스크립트 미실행", v["len"]<=40 and v["pwn"]==0 and v["imgx"]==0, str(v))
        await pg.keyboard.press("Escape")
        # 4) Trusted Types : 개발자가 실수로 위험한 HTML을 넣어도 걸러짐
        r=await pg.evaluate("""()=>{const d=document.createElement('div'); document.body.appendChild(d);
            d.innerHTML='<b>ok</b><img src=x onerror="window.__pwn=7"><script>window.__pwn=8<\\/script><a href="javascript:alert(1)">a</a>';
            return {html:d.innerHTML, ev:(()=>{try{eval('1+1');return 'eval 허용'}catch(e){return 'eval 차단'}})(),
                    sw:(()=>{try{trustedTypes.defaultPolicy.createScriptURL('https://evil.example/x.js');return '허용'}catch(e){return '차단'}})()}}""")
        await pg.wait_for_timeout(300)
        pwn=await pg.evaluate("window.__pwn||0")
        check("Trusted Types : onerror·script·javascript: 제거", "onerror" not in r["html"] and "<script" not in r["html"] and "javascript:" not in r["html"] and pwn==0, r["html"])
        check("외부 스크립트 주소 차단", r["sw"]=="차단")
        await pg.goto(BASE+"/tests/evaltest.html"); await pg.wait_for_timeout(500)
        ev=await pg.evaluate("document.title")
        check("eval·new Function·문자열 setTimeout 차단", ev=="blocked:3", ev)
        # 5) 외부 스크립트 주입 시도 (CSP)
        blocked=await pg.evaluate("""()=>new Promise(res=>{document.addEventListener('securitypolicyviolation',e=>res(e.violatedDirective),{once:true});
            const s=document.createElement('img'); s.src='https://evil.example/track.gif'; document.body.appendChild(s); setTimeout(()=>res('none'),1500)})""")
        check("CSP : 외부 서버로 이미지 전송 차단", blocked.startswith("img-src"), blocked)
        # 6) 다른 사이트가 iframe으로 감싸기
        await pg.goto("http://localhost:8767/"); await pg.wait_for_timeout(1500)  # 다른 출처(공격자 사이트 역할)
        if "8765" in pg.url: framed="바깥 페이지를 요기조기로 바꿈"
        else:
            fr=[f for f in pg.frames if "index.html" in f.url]
            framed=await fr[0].evaluate("document.documentElement.classList.contains('framed') && getComputedStyle(document.body).display==='none'") if fr else False
            framed="iframe 안 화면 숨김" if framed else ""
        check("iframe 감싸기 방어 (클릭재킹)", bool(framed), framed)
        # 7) 지도 페이지 주소(#)에 이상한 값
        bad=0
        for h in ["#<img src=x onerror=window.__pwn=1>", "#gangwon/<svg onload=window.__pwn=1>", "#__proto__", "#constructor/x", "#" + "a"*5000]:
            perr=[]; pg.on("pageerror", lambda e: perr.append(str(e)))
            await pg.goto(BASE+"/map.html"+h); await pg.wait_for_timeout(700)
            v=await pg.evaluate("[window.__pwn||0, document.querySelectorAll('img[src=\"x\"]').length]")
            if v[0] or v[1] or perr: bad+=1
        check("지도 주소(#)에 스크립트·__proto__를 넣어도 안전", bad==0, str(bad))
        # 8) 외부 링크 noreferrer
        await pg.goto(BASE+"/festival.html"); await pg.wait_for_timeout(500)
        nr=await pg.evaluate("[...document.querySelectorAll('a[target=_blank]')].every(a=>/noreferrer/.test(a.rel))")
        check("새 창 링크 noopener noreferrer", nr)
        bad=[e for e in errs if "Refused" in e or "Content Security" in e or "TrustedHTML" in e]
        # 우리가 일부러 일으킨 외부 이미지 차단 로그는 제외
        bad=[e for e in bad if "evil.example" not in e]
        check("정상 사용 중 CSP·TT 위반 로그 없음", not bad, " | ".join(bad[:3]))
        await b.close()
    print(f"\n{sum(1 for r in res if r[0])}/{len(res)} PASS")
asyncio.run(main())
