# 수호 AI 오피스 — SUHO HQ

실리콘밸리 테크 캠퍼스 컨셉의 개인 AI 커맨드 센터. 단일 페이지 웹앱(HTML/CSS/JS)이며 서버 없이 동작합니다.

- 앱: https://jungbrn.github.io/suho-ai-office/
- 컨셉: Obsidian Dark(기본) / Light 테마, 좌측 레일 + ⌘K 커맨드 팔레트 + 벤토 레이아웃

## 화면

| 화면 | 내용 |
| --- | --- |
| Command Center | 오늘의 미션·토큰·집중·팀 상태를 한 화면에 |
| Live Campus | Canvas 2.5D 오피스(미션 컨트롤·에이전틱 랩·워룸·에스프레소 바·서버 코어), 에이전트 동선·상태 말풍선·인스펙터 |
| AI Mission Runner | 미션 시뮬레이션 실행, 단계별 로그·절약 시간·토큰 효율 |
| Token Telemetry | 구독별 사용률·14일 스파크라인·월말 번레이트 예측·리셋 카운트다운 |
| Executive War Room | @멘션 에이전트 응답, 30초 스탠드업 요약 |
| Focus & Flow | 25/50분 딥워크 타이머, 오늘의 할 일, 세션 로그 |

## 데이터

- 모든 입력(구독 정보, 할 일, 채팅, 타이머 설정)은 방문자 브라우저의 `localStorage`(`suho-hq.v3`)에만 저장됩니다.
- 서버·계정·외부 전송·추적 없음. 샘플 데이터만 포함된 데모용 공개 저장소입니다.
- 검색엔진 노출 차단: `noindex, nofollow, noarchive` 메타태그 + `robots.txt`(`Disallow: /`). URL을 아는 사람만 접속합니다.

## 구조

```
index.html        화면 마크업 + 아이콘 스프라이트
assets/app.css    디자인 시스템(다크/라이트)
assets/app.js     상태·렌더링·Canvas 캠퍼스 엔진
version.json      배포 버전
```
