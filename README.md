# 음악사 탐험대 — 서양 음악사 퀴즈 웹앱

**바로 접속: https://dresdenkim71-gif.github.io/music-history-quiz/**

초5 한국사 퀴즈 사이트(`https://banhada-history.surge.sh/`)의 구조를 분석해, 같은 방식으로 서양 음악사를 공부하는 웹앱으로 만들었습니다.
여덟 시대를 지도에서 따라가며 **이야기 → 퀴즈 → 도감**을 채우고, 미니게임으로 작곡가 카드를 더 모으는 구성입니다.

## 바로 열기

| 방법 | 파일 |
| --- | --- |
| 인터넷에서 바로 | https://dresdenkim71-gif.github.io/music-history-quiz/ |
| 정적 폴더로 열기 (로컬) | `index.html` (같은 폴더의 `css/ js/ img/ fonts/` 필요) |

로컬에서 폴더 버전을 열려면:

```bash
cd work/music-history-quiz
python3 -m http.server 8000
# 브라우저에서 http://localhost:8000
```

`index.html`을 파일 탐색기에서 더블클릭해도 대부분 동작하지만, 브라우저에 따라 폰트·이미지 로딩이 제한될 수 있습니다. 인터넷·서버 없이 한 파일로 열려면 작업 폴더(`work/music-history-quiz`)의 `music-history-quiz-standalone.html`을 쓰세요. 이 저장소는 GitHub Pages 배포용이라 `index.html`과 `css/ js/ img/ fonts/`만 들어 있습니다.

## 구성

- **8개 시대** — 고대와 중세 / 르네상스 / 바로크 / 고전주의 / 초기 낭만 / 후기 낭만과 국민악파 / 인상주의와 근대 / 현대와 오늘
- **시대별 이야기 3장면** + **퀴즈 5문항** (총 40문항)
  - 선택형·OX·순서 맞추기·짝짓기 4가지 유형, 즉시 정답 피드백과 해설
  - 시대마다 별 0~3개(틀린 문제 수로 결정), 앞 시대를 통과하면 다음 시대가 열림
- **도감 2종**
  - 명곡·악기 도감 8종 (시대 통과 시 해금)
  - 작곡가 도감 24인 (시대 통과 8인 + 미니게임 보상 16인)
- **미니게임 3종**
  - 작곡가–시대 짝맞추기 (2시대 통과 후 열림)
  - 선율 듣고 맞히기 (4시대 통과 후 열림)
  - 연대기 줄 세우기 (6시대 통과 후 열림)
- **소리** — Web Audio API로 직접 합성한 효과음과 대표 선율(모티프). 음원 파일이 없어 오프라인에서도 나며, 작곡가 카드와 미니게임에서 들을 수 있습니다. 설정에서 끌 수 있습니다.
- **학습 기록** — `localStorage`의 `music-history-quiz-v1` 키에 별·해금·게임 기록 저장. 설정 → "학습 기록 처음부터"로 초기화.

## 파일 구조

```
music-history-quiz/
├── index.html                      화면 뼈대(홈·지도·이야기·퀴즈·결과·도감·미니게임)
├── css/app.css                     디자인 시스템(색·타이포·레이아웃)
├── fonts/serif-400.woff2, serif-700.woff2  제목용 한글 명조(쓰인 글자만 남긴 서브셋)
├── img/                            히어로·양피지 지도·시대별 그림 8장 (webp), 공유 미리보기 og-cover.jpg
├── js/data.js                      시대 8개: 이야기·퀴즈 40문항·소장품
├── js/people.js                    작곡가 24인·미니게임 정의·선율 모티프·연대기 세트
├── js/audio.js                     Web Audio 합성(효과음·선율)
├── js/games.js                     미니게임 3종
├── js/app.js                       화면 전환·진행도·퀴즈 엔진·도감
├── js/pwa.js                       서비스 워커 등록·홈 화면 설치 안내
├── manifest.webmanifest            앱 이름·아이콘·standalone 설정
├── sw.js                           서비스 워커(오프라인 캐시)
└── icons/                          홈 화면 아이콘(192/512·maskable·apple-touch)
```

작업 폴더(`work/music-history-quiz`)에는 `tools/build_standalone.py`와 위 파일들을 모두 인라인한 단일 HTML(`music-history-quiz-standalone.html`, 약 3MB)이 따로 있습니다. 내용을 고친 뒤 단일 HTML이 필요하면 `python3 tools/build_standalone.py`로 다시 만드세요.

## 스마트폰 홈 화면에 앱으로 설치(PWA)

안드로이드 크롬(또는 삼성 인터넷)에서 주소를 연 뒤 **메뉴 ⋮ → 앱 설치(또는 '홈 화면에 추가')** 를 누르면 주소창 없이 앱처럼 열립니다. 홈 화면 맨 아래에 뜨는 설치 안내 막대의 **설치** 버튼을 눌러도 됩니다. 카카오톡으로 받은 링크는 인앱 브라우저라 설치가 안 되므로, 오른쪽 위 ⋮ → '다른 브라우저로 열기'로 크롬에서 열어 주세요.

- 설치 조건: `manifest.webmanifest`(이름·192/512 아이콘·standalone) + `sw.js`(fetch 핸들러) + HTTPS. GitHub Pages가 HTTPS를 제공합니다.
- 오프라인에서도 열립니다. 첫 방문 때 화면·글꼴·그림·아이콘을 캐시에 담아 둡니다.
- **새로 배포할 때**: `sw.js`의 `VERSION` 값을 올리세요(`mhq-날짜-번호`). 예전 캐시는 자동으로 지워집니다. 화면(HTML)은 네트워크 우선이라 새 배포가 바로 반영됩니다.
- 아이콘을 다시 만들려면 `work/pwa-tools/make_icons.py`를 실행하세요(금빛 樂 인장, og-cover의 인장과 같은 표식).

## 배포하기

정적 파일만으로 동작하므로 아무 정적 호스팅에나 올릴 수 있습니다.

```bash
# surge (계정 로그인 필요)
cd work/music-history-quiz
surge . 음악사-탐험대.surge.sh

# GitHub Pages — 이 저장소는 main 브랜치 루트에서 배포 중
git push origin main
```

GitHub Pages 설정: Settings → Pages → Source: Deploy from a branch / Branch: `main` / Folder: `/ (root)`.
(저장소 이름이 `music-history-quiz`라 사이트 주소는 `https://dresdenkim71-gif.github.io/music-history-quiz/`입니다.)

## 참고

- 그림은 이미지 생성 도구로 만든 일러스트이고, 선율은 저작권이 만료된 작품의 앞부분을 단순화해 Web Audio로 합성했습니다. 실제 음반 음원은 포함하지 않습니다.
- 퀴즈·해설은 서양 음악사 통설을 바탕으로 작성했습니다. 연도·작품명은 초연 또는 출판 기준이며, 설명이 필요한 부분은 해설에 덧붙였습니다.

---

명재의 개인 저장소
