/* 보안 테스트용 : eval, new Function, 문자열 setTimeout이 모두 막히는지 확인 (sec_test.py가 사용) */
var n=0;
try{eval("window.__pwn=1")}catch(e){n++}
try{new Function("window.__pwn=2")()}catch(e){n++}
try{setTimeout("window.__pwn=3",0); if(!window.__pwn) n++}catch(e){n++}
setTimeout(function(){document.title=(window.__pwn?"pwned":"blocked:"+n)},100);