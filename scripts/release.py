"""새 버전 올리기 전에 실행 : python3 scripts/release.py 2.1.4

바꾸는 곳 (세 군데를 손으로 맞추다 빠뜨리지 않게)
- js/app.js       : VERSION (푸터·보기 설정에 보이는 버전)
- sw.js           : CACHE 이름 (방문자 브라우저의 예전 저장본을 지우고 새로 받게)
- *.html          : css·js 주소 뒤 ?v=버전 (브라우저가 예전 파일을 쓰지 않게)
패치노트(patch-notes/v버전.md)는 따로 씁니다.
"""
import glob, os, re, sys

if len(sys.argv) != 2 or not re.fullmatch(r"\d+\.\d+\.\d+", sys.argv[1]):
    sys.exit("사용법 : python3 scripts/release.py 2.1.4")
ver = sys.argv[1]
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def edit(path, pattern, repl, count_min=1):
    p = os.path.join(root, path)
    s = open(p, encoding="utf-8").read()
    s2, n = re.subn(pattern, repl, s)
    if n < count_min:
        sys.exit(f"{path} 에서 바꿀 곳을 못 찾았어요")
    open(p, "w", encoding="utf-8").write(s2)
    return n

edit("js/app.js", r'var VERSION = "[0-9.]+";', f'var VERSION = "{ver}";')
edit("sw.js", r'var CACHE = "ktg-[^"]+";', f'var CACHE = "ktg-{ver}";')
total = 0
for f in sorted(glob.glob(os.path.join(root, "*.html"))):
    total += edit(os.path.relpath(f, root), r'((?:href|src)="(?:css|js)/[a-z0-9-]+\.(?:css|js))(?:\?v=[0-9.]+)?"', rf'\g<1>?v={ver}"')
print(f"v{ver} : app.js VERSION, sw.js CACHE, HTML {total}곳 주소를 바꿨어요.")
print(f"patch-notes/v{ver}.md 를 쓰고 patch-notes/README.md 표에 한 줄 추가하세요.")
