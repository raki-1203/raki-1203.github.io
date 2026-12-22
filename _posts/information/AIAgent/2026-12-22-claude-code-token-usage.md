---
title: "Claude Code 토큰이 빨리 닳는 이유 — 로그 20만 건을 재 보니 98%가 다시 읽기였다"
excerpt: "토큰 절감 도구부터 찾기 전에 내 로그를 재 봤다. 읽은 양의 98.4%가 이미 읽은 대화였고, 81일 동안 끊지 않은 세션 하나가 범인이었다."

categories:
  - AIAgent
tags:
  - AI Agent
  - Anthropic
  - Claude
  - Claude Code
  - Context Engineering
---

# Claude Code 토큰이 빨리 닳는 이유

> 앤트로픽 엔지니어링 블로그에서 배운 에이전트 원칙을, 내가 직접 돌리는 자동화에 대 보는 시리즈의 두 번째 글이다. 첫 글은 [AI가 "성공했습니다"라고 해도 믿으면 안 되는 이유](/aiagent/verification-is-the-bottleneck/)였다.

**먼저 결론.** Claude Code가 읽는 토큰의 98%는 새 코드가 아니라 **이미 나눈 대화를 다시 읽는 것**이었다. 오래 끌던 세션을 새 세션으로 바꾸자 대답 하나당 읽는 양이 약 45% 줄었다. 측정에 쓴 스크립트는 글 끝에 있다.

## 앤트로픽이 한 문장

> "Context, therefore, must be treated as a finite resource with diminishing marginal returns."
> — *Effective context engineering for AI agents*, Anthropic

컨텍스트는 넣을수록 효용이 줄어드는 **유한한 자원**이라는 말이다. 같은 글은 토큰이 늘수록 모델이 그 안의 정보를 정확히 떠올리는 능력이 떨어진다고 설명하고, 이를 context rot이라고 부른다. 그래서 길게 쓰는 것은 사용량만의 문제가 아니라 품질 문제이기도 하다.

나는 이 말을 "파일을 덜 읽히고 프롬프트를 짧게 쓰자"로 받아들였다. 그래서 토큰 절감 도구를 6종이나 비교했고, 그중 실제로 도입한 것은 하나뿐이었다. 정작 **내 토큰이 어디로 가는지는 재 보지 않았다.**

## 재 보니 98.4%가 다시 읽기였다

Claude Code는 대답마다 토큰 사용량을 `~/.claude/projects` 아래 로그에 남긴다. [같은 방식으로 자기 로그를 잰 글](https://cc-token-check.musunsai.workers.dev/ko)을 보고, 프로젝트 두 개의 대답 19만 9,482개를 더해 봤다.

여기서 프로젝트는 Claude Code를 실행한 저장소 단위다. 가장 많이 쓰는 저장소 두 개를 골랐고, 이슈마다 따로 만든 작업 폴더와 서브에이전트의 기록도 합쳤다. 모든 프로젝트로 넓혀 재도 비율은 98.7%로 비슷했다(서브에이전트 제외).

| 항목 | 값 |
|------|------|
| 읽은 토큰 합계 | 약 706억 |
| 그중 캐시 읽기(이미 읽은 내용을 다시 읽기) | **98.4%** |
| 전체 토큰 중 모델이 써낸 답변 | 0.24% |
| 세션의 400번째 이후 대답이 읽은 몫 | 68.3% |

구조를 알면 당연한 결과다. 모델은 이전 대화를 기억하고 있는 게 아니라, **대답할 때마다 앞의 대화 전체를 다시 받는다.** 500번째 대답은 1번부터 499번까지를 전부 들고 간다. 도구를 한 번 쓸 때마다 대답이 하나씩 늘어나니 쌓이는 속도도 빠르다.

> **주의: 이건 "양"이지 "돈"이 아니다.** 캐시 읽기는 새 입력보다 단가가 훨씬 싸다. 구독 요금제 한도에서 캐시 읽기를 어떻게 세는지는 확인하지 못했다. 98%를 줄이면 요금도 98% 준다는 뜻이 아니다.

## 범인은 81일짜리 세션이었다

나는 프로젝트마다 "main 세션"을 하나 띄워 두고, 여기서 여러 작업 세션에 일을 나눠 준다. 맥락이 이어지니 편해서 끊지 않았다. 그 결과가 이렇다.

| | 프로젝트 A의 main | 프로젝트 B의 main |
|---|---|---|
| 이어진 기간 | **81일** | 36일 |
| 대답 수 | 42,809개 | 26,406개 |
| 자동 압축(compact) 횟수 | 112회 | 73회 |
| 대답 하나가 읽은 양(중앙값) | 54.9만 토큰 | 49.5만 토큰 |
| 프로젝트 전체 읽은 양에서 차지한 몫 | **84.7%** | 32.1% |

"고마워" 한마디에 답할 때도 50만 토큰 안팎을 다시 읽는 셈이다.

### 자동 압축은 해결책이 아니었다

압축이 112번이나 됐는데 왜 그대로일까. 압축 직후 첫 대답은 약 16만 토큰(B는 18만)으로 내려간다. 하지만 세션을 계속 쓰면 다시 차오른다. 자동 압축은 **넘치는 것을 막아 줄 뿐, 작게 유지해 주지는 않는다.** 컨텍스트 창이 100만 토큰으로 커진 것도 도움이 되지 않았다. 천장이 높아진 만큼 더 높은 곳에서 머물렀다.

### main 세션을 깨운 건 내가 아니었다

프로젝트 B의 main 세션이 읽은 양을, 무엇 때문에 대답하게 됐는지로 나눠 봤다(직전 메시지 기준 근사치).

| 깨운 것 | 읽은 양의 비중 |
|------|------|
| 작업 세션이 보낸 보고 메시지 | **68.2%** |
| 백그라운드 작업 완료 알림 | 27.8% |
| 사람이 직접 입력한 것 | 3.3% |

**96%를 다른 에이전트와 알림이 일으켰다.** "진행 중입니다" 같은 보고 하나가 도착할 때마다 main은 평균 169만 토큰을 읽었다. 한 번 깨면 여러 번 대답하고, 그때마다 대화 전체를 다시 읽기 때문이다. 보고를 받는 쪽이 가장 비싼 세션이었다.

## 그래서 세션을 바꿨다

12월 9일에 두 main 세션을 새 세션으로 교체했다. 컨텍스트가 50%쯤 차면 할 일과 상태를 바깥에 저장하고 `/clear`한 뒤 이어 가는 자동화도 켰다. 나는 claude-mem 플러그인의 auto-clear 기능을 썼지만, 원리는 앤트로픽이 말한 structured note-taking과 같다. **기억은 대화창이 아니라 파일에 둔다.**

main 세션을 교체 전 14일과 교체 후 12일로 나눠 비교했다.

| | A 전 | A 후 | B 전 | B 후 |
|---|---|---|---|---|
| 하루 대답 수 | 744 | 676 | 778 | 672 |
| 대답당 읽은 양(평균) | 46.9만 | **25.6만** | 46.3만 | **26.1만** |
| 하루 읽은 양 | 3.49억 | **1.73억** | 3.60억 | **1.75억** |

대답 수는 10% 안팎 줄었는데 읽은 양은 **절반**이 됐다. 대답당으로는 약 45% 줄었다.

엄밀한 실험은 아니다. 두 기간의 일감이 같지 않고, 세션 교체와 auto-clear를 같은 날 적용해 각각의 효과를 나눌 수 없다. 새 세션이 앞의 맥락을 놓쳐 생긴 손해도 따로 재지 못했다.

## 무엇부터 줄일까

재 보고 나서 정한 순서다.

1. **세션을 끊는다.** 작업이 끝나면 새 세션으로 간다. 오래 이어야 한다면 목표, 결정한 것, 다음 할 일, 관련 파일을 문서 하나에 적고 새 세션이 그것만 읽게 한다
2. **긴 세션을 덜 깨운다.** 진행 상황은 파일에 쓰게 하고, 메시지는 **완료했거나 막혔을 때만** 보내게 한다. 정기 점검도 바뀐 게 있을 때만 알린다
3. **많이 읽는 일은 서브에이전트에 맡긴다.** 앤트로픽 글에 따르면 서브에이전트는 수만 토큰을 써서 탐색해도 보통 1,000~2,000토큰의 요약만 돌려준다. 탐색 과정이 본 대화에 쌓이지 않는다
4. **그다음이 도구와 설정이다.** 앤트로픽의 예시에서는 MCP 도구 50여 개의 정의만 약 7만 2천 토큰이었고, 필요할 때 찾아 쓰게 하자 토큰 사용량이 85% 줄었다. MCP를 많이 붙였다면 순서를 앞으로 당길 만하다

나는 4번부터 붙잡고 있었다. 내 경우에는 1번이 훨씬 컸다.

## 직접 재 보기

아래 코드를 `check_context.py`로 저장하고 `python3 check_context.py`로 실행하면 된다. 로그를 읽기만 하고 어디로도 보내지 않는다. 내 맥에서는 1분쯤 걸렸다. 서브에이전트 로그는 빼고 세므로 위 표와 숫자가 조금 다를 수 있다.

```python
import json, pathlib, statistics

seen, sessions = set(), {}
for path in pathlib.Path.home().glob(".claude/projects/*/*.jsonl"):
    for line in path.open(encoding="utf-8", errors="ignore"):
        if '"usage"' not in line:
            continue
        try:
            msg = json.loads(line).get("message") or {}
        except (ValueError, AttributeError):
            continue
        if not isinstance(msg, dict) or not msg.get("usage") or msg.get("id") in seen:
            continue
        seen.add(msg.get("id"))
        u = msg["usage"]
        cached = u.get("cache_read_input_tokens") or 0
        total = cached + (u.get("input_tokens") or 0) + (u.get("cache_creation_input_tokens") or 0)
        if total:
            sessions.setdefault(path, []).append((total, cached))

everything = sum(t for s in sessions.values() for t, _ in s)
if not everything:
    raise SystemExit("기록이 없습니다")
print(f"다시 읽은 비율: {sum(c for s in sessions.values() for _, c in s) / everything:.1%}")
for path, s in sorted(sessions.items(), key=lambda kv: -sum(t for t, _ in kv[1]))[:5]:
    size = sum(t for t, _ in s)
    print(f"{size / everything:6.1%}  대답 {len(s):>6,}개  대답당 {statistics.median(t for t, _ in s):>9,.0f}토큰  {path.stem[:8]}")
```

많이 읽은 세션 5개가 비중 순으로 나온다. **한두 개가 유난히 크고 대답당 토큰이 수십만**이라면, 도구를 찾기 전에 그 세션부터 끊는 게 먼저다.

## 체크리스트

- [ ] **가장 큰 세션이 전체의 몇 %인지 아는가?**
- [ ] **며칠째 이어 쓰는 세션이 있나?** 끊지 못하는 이유가 대화창에만 있는 정보 때문은 아닌가
- [ ] **세션을 지금 지워도 이어서 일할 수 있나?** 할 일과 결정이 파일에 있나
- [ ] **내가 아니라 알림이 세션을 깨우고 있지 않나?**
- [ ] **절감 도구의 "90% 절감"은 무엇의 90%인가?** 내 토큰이 거기서 나가는지부터 본다

## 참고한 글

- [Effective context engineering for AI agents](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents) — Anthropic
- [Introducing advanced tool use](https://www.anthropic.com/research/advanced-tool-use) — Anthropic (도구 정의 토큰과 Tool Search)
- [클로드 코드 한도가 빨리 닳는 이유](https://cc-token-check.musunsai.workers.dev/ko) — 측정 방법을 참고한 글. 유료 도구 판매 페이지를 겸한다
