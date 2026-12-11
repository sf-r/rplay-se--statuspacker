# RPLAY 상태창 압축기 — Cloudflare 배포 폴더

RPLAY 고급 상태창 HTML을 15만 자 안에 넣는 공용 도구와 공용 디코더 코드를 한 페이지로 제공한다.
사용법·문제 해결은 페이지(`public/index.html`) 안에 정리되어 있다.

## 폴더 구성

```
rplay-status-packer/
├─ wrangler.jsonc          Workers 배포 설정 (정적 에셋 전용)
├─ README.md               이 파일
└─ public/                 실제로 올라가는 파일
   ├─ index.html           도구 + 사용법 + 디코더 코드 + 문제 해결
   ├─ 404.html
   ├─ _headers             캐시·보안 헤더, 디코더 파일 CORS 허용
   ├─ lib/                 pako(압축), terser(스크립트 축소) + 라이선스
   └─ decoder/             공용 디코더 파일 (축소본 / 주석 원본)
```

## 배포 방법 (셋 중 하나)

**A. Workers — 명령어** (Node.js 필요)
```
cd rplay-status-packer
npx wrangler login
npx wrangler deploy
```
끝나면 `https://rplay-status-packer.<계정>.workers.dev` 주소가 나온다. 이름을 바꾸려면 `wrangler.jsonc`의 `name`을 고친다.

**B. Pages — 명령어**
```
npx wrangler pages deploy public --project-name rplay-status-packer
```

**C. Pages — 대시보드 업로드** (명령어 없이)
Cloudflare 대시보드 → Workers & Pages → 만들기 → Pages → 에셋 업로드 → `public` 폴더를 끌어다 놓기.

내 도메인을 붙이려면 대시보드의 해당 프로젝트 → 사용자 지정 도메인에서 추가한다.

## 비용

- 압축·PNG 생성·검사·미리보기는 전부 **방문자 브라우저 안에서** 돈다. 서버로 코드를 보내지 않는다.
- 이 폴더는 정적 파일뿐이라(Worker 스크립트 없음) Cloudflare 문서 기준 정적 에셋 요청은 무료·무제한이다.
- `wrangler.jsonc`에 `main`(Worker 스크립트)을 추가하거나 `run_worker_first`를 켜면 그때부터 요청이 Workers 사용량으로 잡힌다.
- 사람들이 만든 PNG는 각자 자기 호스팅에 올리는 구조라 내 저장 공간을 쓰지 않는다.

## 고칠 때

- 페이지 문구·디자인: `public/index.html`을 직접 고친다.
- 디코더를 고치면 `public/decoder/`의 파일과 `index.html` 안의 `LOADER_INLINE` / `LOADER_PNG` 문자열을 같이 바꿔야 한다.
- 데이터 형식(rpk v1)을 바꾸면 이미 배포된 상태창들과 호환이 깨진다. 바꿀 땐 버전 바이트를 올리고 새 디코더로 배포한다.

## 라이선스

- 디코더 코드와 페이지: 자유롭게 사용·수정·재배포 가능.
- pako: MIT + Zlib, terser: BSD-2-Clause (`public/lib/LICENSE-*.txt`).
