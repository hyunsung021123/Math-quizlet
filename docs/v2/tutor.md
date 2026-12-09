# AI 튜터 — 공급자 조사와 설정 (기획안 §8)

튜터는 공급자에 묶이지 않는다. 뷰어는 **OpenAI 호환 `POST {baseURL}/chat/completions` (stream:true, SSE)** 하나만 말한다
(`app/tutor/providers.js`). Gemini·Groq·OpenRouter·Ollama·로컬 브리지가 모두 이 형식이므로, 공급자를 바꾸는 것은
설정의 주소·모델·키를 바꾸는 일이다. SDK 대신 `fetch`를 직접 쓴다(SDK의 추가 헤더가 Gemini CORS를 깬 적이 있다).

맥락 구성은 `shared/tutor-context.js`: 선택한 문장 > 그 블록 > 현재 페이지 > 관련 정의·정리 > 앞뒤 페이지 > 단원 개요 순서로
예산(기본 약 9000자) 안에서 채운다. 확인 문제의 답은 넣지 않는다. 같은 페이지의 이전 대화 6턴을 함께 보낸다.

## 조사 결과 (2026-12-09 확인)

| 선택지 | 허용 여부 | 무료 한도 | 속도 | 수학 품질 | 브라우저 직접 호출 | 개인정보 |
|---|---|---|---|---|---|---|
| **Groq** `openai/gpt-oss-120b` | 예 | 30 RPM, 1K RPD, 8K TPM (무료 플랜 여부는 문서가 모호) | 첫 토큰 약 4.5초 | AIME25 93.4%, GPQA 78.2%. 한국어는 Gemini보다 약할 수 있음 | 예 (CORS `*`) | 기본 비보존, 남용 로그 최대 30일 |
| **Gemini API 무료** | 예 | 구글이 한도를 공개하지 않음 (3.8 Flash 5 RPM/20 RPD라는 비공식 보고) | 추론 강도에 따라 느림 | 한국어 강함 | 예 (OpenAI 호환 엔드포인트) | **무료 등급 입력은 구글 제품 개선에 쓰이고 사람이 볼 수 있음** |
| **OpenRouter `:free`** | 예 | 20 RPM, 하루 50회(크레딧 $10 구매 시 1000회) | 약 4초 | `nvidia/nemotron-3-ultra-550b-a55b:free` (GPQA 86.7%) | 예 | 무료 공급자 일부는 로깅·학습(계정 설정) |
| **Ollama (내 PC)** | 예 | 무제한 | 모델 적재 뒤 빠름 | 8GB GPU: `qwen3.5:9b` 권장(현재 설치된 것은 `qwen2.5` 7B) | `http://localhost:11434/v1` (`OLLAMA_ORIGINS` 설정) | 완전 로컬 |
| **Claude 구독 (브리지)** | 본인 1인 사용, 수정하지 않은 CLI면 허용. 남에게 열거나 토큰을 빼내는 것은 금지 | 플랜 한도에서 차감. **이 계정은 "individual spend limit" 오류가 난 적이 있다 = 포함 사용량을 넘으면 API 요율의 사용 크레딧으로 과금되는 좌석일 가능성** | CLI 시작 2~8초(브리지가 미리 띄워 둔 프로세스로 숨김). 이 PC 실측: haiku 2.2초 | 최고 | 아니오 → 브리지 필요 | 플랜 약관 |
| Codex CLI | 회색지대(자동화는 API 키 권장, 계정을 남에게 여는 것 금지) | 플랜 메시지 한도 | 토큰 단위 스트리밍 불가(`exec --json`) | — | 아니오 | — |
| 브라우저 내 모델(WebLLM) | — | — | — | 폰에서는 4B 이하만 → 이 수준 수학엔 약함 | — | 로컬 |
| 쓸 수 없음 | GitHub Models(2026-07-30 종료), Mistral 무료(API 402), Cerebras(카드 필요 체험판), NVIDIA·SambaNova·Cloudflare(CORS 없음) | | | | | |

Codex는 튜터에서 뺐다(스트리밍 불가, 약관 회색지대). 이 PC의 Codex CLI는 현재 ChatGPT 계정에서 모든 모델이 거부된다
(`model_not_in_accessible_catalog`) — 콘텐츠 파이프라인의 독립 검토도 지금은 Claude 별도 세션으로 대신한다.

## 권장 구성

- **기본(데스크톱·폰 공통): Groq `openai/gpt-oss-120b`.** 결제 수단을 연결하지 않은 무료 키. PC가 꺼져 있어도 폰에서 바로 된다.
- **한국어 설명이 더 매끄러워야 할 때: Gemini 무료.** 단, 무료 등급 입력은 구글이 학습·검토에 쓸 수 있다는 점을 감수할 때만.
  결제가 연결되지 않은 별도 프로젝트의 키를 쓴다.
- **무제한·완전 로컬: Ollama.** `ollama pull qwen3.5:9b`, 환경 변수 `OLLAMA_ORIGINS=https://hyunsung021123.github.io`,
  `OLLAMA_CONTEXT_LENGTH=16384`(기본 4K는 맥락을 자른다). 빠른 답을 원하면 추가 필드 `{"reasoning_effort":"none"}`.
- **깊은 질문: Claude 브리지(선택).** 포함 사용량이 남아 있을 때만. 먼저 `claude` 안에서 `/usage`로 과금 상태를 확인하라.

## 설정 방법

뷰어 상단 **튜터** → 패널의 공급자 이름(또는 "설정 필요") → 공급자 고르기 → 주소·모델·키 → **연결 테스트** → **저장하고 사용**.
키는 이 브라우저의 localStorage에만 저장되고 그 공급자에게만 전송된다(동기화되지 않는다). 페이지에 XSS가 생기면 읽힐 수
있으므로 **결제가 연결되지 않은 키만** 쓴다. index.html의 CSP가 외부 스크립트를 jsDelivr로 제한한다.

### 로컬 브리지 (Claude 구독 / Ollama를 OpenAI 형식으로)

```
node bridge/server.mjs            # http://127.0.0.1:8787/v1, 시작할 때 토큰을 출력(~/.mq-bridge.json에 저장)
```

- 튜터 설정에서 "로컬 브리지" 선택 → 키 칸에 출력된 토큰, 모델 `claude:sonnet` / `claude:haiku` / `claude:opus` / `ollama:<모델>`.
- Claude는 도구·MCP·세션 저장 없이, 빈 임시 폴더에서, 텍스트만 내도록 실행된다. 다음 질문용 프로세스를 미리 띄워 시작 지연을 숨긴다.
- 127.0.0.1에서만 듣고, 토큰이 없거나 다른 출처(origin)면 거부한다(허용: GitHub Pages 주소와 localhost).
- **폰·태블릿**: PC와 기기에 Tailscale을 설치하고 `tailscale serve --bg 8787` → `https://<PC이름>.<tailnet>.ts.net/v1`을 주소로.
  Chrome은 처음 한 번 "로컬 네트워크 접근" 권한을 묻는다.
- **절대 공개하지 말 것**: Tailscale Funnel, Cloudflare 터널 등으로 인터넷에 열면 Anthropic·OpenAI 약관(자격 증명을 남에게
  제공 금지) 위반이고, 누구나 이 PC의 구독을 쓸 수 있게 된다.

### 브라우저 주의

- https 페이지(github.io)에서 `http://localhost`는 Chrome·Firefox가 허용한다(Chrome 142+는 권한 확인). LAN IP
  (`http://192.168…`)는 막히므로 Tailscale의 https 주소를 쓴다.
- 태블릿은 Chrome 권장(삼성 인터넷은 미확인).

## 답변을 자료로 남기기 (§9)

답변 아래 **페이지에 저장** → 그 페이지의 해당 블록 뒤에 "보충 · 튜터 · 미검증"으로 들어간다(기기 간 동기화됨). 원본 정의·정리·증명은
바뀌지 않는다. 검증해 정식 콘텐츠로 올리는 절차는 `docs/v2/DESIGN.md` §7 (patch 도구는 ROADMAP의 다음 단계).
