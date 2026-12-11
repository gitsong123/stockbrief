# 이식 방법

## 1. 정적 배포 (가장 빠름)
- GitHub Pages: 이 폴더를 저장소에 올리고 Settings > Pages에서 main 브랜치 선택
- Netlify: 이 폴더를 드래그해서 배포
- Vercel: `vercel deploy` 또는 폴더 import, Framework Preset은 Other/Static
- 어느 경우든 `index.html`이 진입점입니다.

## 2. 데이터 갱신
- `data.json`을 새 날짜 데이터로 교체하면 화면이 갱신됩니다.
- 형식: channels[], briefings[], synthesis{}, videos[]
- Muse 대시보드에서 `getdashboard`로 받은 JSON을 그대로 `data.json`으로 저장하면 됩니다.

## 3. 자동 분석을 살리려면 (백엔드 필요)
정적 호스팅만으로는 아래를 할 수 없습니다.
- YouTube RSS/채널 최신 영상 자동 수집
- yt-dlp 음원 추출 + Whisper 전사
- LLM 기사화·데일리 브리핑·종합 생성
- 서버 저장소 공유

권장 구성:
- 프론트: 이 폴더 (정적)
- 백엔드: Node/Python 서버 또는 서버리스 함수 1개
  - `GET /api/dashboard` → data.json 생성·반환
  - `POST /api/channels` → 채널 추가 후 수집 예약
  - `POST /api/videos/:id/transcribe` → 음원 추출·전사 후 브리핑 생성
- 저장소: Supabase / Firebase / SQLite 중 택1
- `app.js`의 `loadData()`가 `data.json` 대신 `/api/dashboard`를 부르게 바꾸면 됩니다.

## 4. 채널 추가 동작
- 이식용 버전: 채널 ID·이름·핸들을 입력하면 localStorage에 저장되고, 영상은 수동으로 추가합니다.
- 백엔드 연결 후: 채널 추가 시 서버가 RSS 수집 → 전사 → 브리핑 → 종합 재생성을 수행하게 연결하세요.
