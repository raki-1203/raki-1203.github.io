---
title: "맥 timeout: command not found 해결 — brew 설치와 gtimeout, 결과가 0으로 나오는 함정"
excerpt: "맥에서 timeout 명령이 없다고 나올 때 brew install coreutils 한 줄로 해결하는 법. 설치했는데도 못 찾는 이유와, 오류가 숨어 '결과 없음'으로 보이는 경우까지 직접 돌려 확인했다."

categories:
  - ErrorSolution
tags:
  - macOS
  - 맥
  - timeout
  - gtimeout
  - coreutils
  - Homebrew
  - command not found
  - 오류
  - 해결방법
---

# 맥 timeout: command not found 해결

```
zsh: command not found: timeout
bash: timeout: command not found
```

**해결은 한 줄이다.** macOS에는 `timeout`이 기본으로 들어 있지 않으니 [Homebrew](https://brew.sh)로 설치한다. `brew`도 없다고 나오면 Homebrew부터 설치해야 한다.

```bash
brew install coreutils
timeout 2 sleep 10; echo $?
```

2초 뒤 `124`가 나오면 끝이다. `124`는 "시간이 다 돼서 멈췄다"는 뜻의 종료 코드다.

아래는 macOS 26.5.2(애플 실리콘)와 coreutils 9.12에서 직접 실행한 결과다. 다른 버전의 맥이라면 `type -a timeout`으로 이미 있는지부터 확인하면 된다.

## gtimeout으로 써야 하나? 링크를 만들어야 하나?

둘 다 안 해도 된다. "맥에서는 이름이 `gtimeout`이니 별칭이나 심볼릭 링크를 만들라"는 안내가 많은데, 지금은 설치만 하면 두 이름이 모두 생긴다.

```
$ ls /opt/homebrew/bin/*timeout
/opt/homebrew/bin/gtimeout
/opt/homebrew/bin/timeout
```

Homebrew는 보통 `ls`처럼 맥에 이미 있는 명령과 겹치면 `g`를 붙인 이름만 남겨 둔다. `timeout`은 겹치지 않아서 원래 이름으로도 연결된다. [2019년 1월 변경](https://github.com/Homebrew/homebrew-core/commit/3ae3966d96eddf899904aa75f0f9353041972ce8)부터 그랬다.

인터넷에서 자주 보이는 `gnubin` 폴더를 PATH에 넣는 방법도 `timeout` 때문이라면 필요 없다. PATH 맨 앞에 넣으면 `ls`, `cat` 같은 다른 명령까지 GNU 버전으로 바뀐다.

## 설치했는데도 command not found가 나온다면

터미널에서는 되는데 cron, launchd, 자동화 도구에서만 안 된다면 PATH를 의심한다. PATH는 셸이 명령을 찾아보는 폴더 목록이다. 애플 실리콘 맥의 Homebrew는 `/opt/homebrew/bin`에 설치하는데, 이런 환경의 PATH에는 이 폴더가 빠져 있을 때가 많다.

cron에 직접 등록해 본 것은 아니고, coreutils가 설치된 맥에서 환경 변수를 비우고 짧은 PATH만 줘서 흉내 냈다. 같은 오류가 났다.

```
$ env -i PATH=/usr/bin:/bin:/usr/sbin:/sbin /bin/bash -c 'timeout 5 echo hi'
/bin/bash: timeout: command not found
```

스크립트 맨 위에 한 줄을 넣거나, 전체 경로로 부르면 된다.

```bash
export PATH="/opt/homebrew/bin:$PATH"
# 또는
/opt/homebrew/bin/timeout 2 sleep 10
```

인텔 맥이라면 경로가 보통 `/usr/local/bin`이다. 명령이 잘 되는 터미널에서 `brew --prefix`를 실행하고, 나온 경로 뒤에 `/bin`을 붙이면 된다.

## 더 위험한 경우: 오류가 안 보이고 결과가 0으로 나온다

오류가 보이면 다행이다. `timeout`이 없는 환경에서 아래처럼 실행하면 오류 문구가 **아예 나오지 않는다.**

```
$ timeout 5 cat /etc/hosts 2>/dev/null | wc -l
       0
$ echo $?
0
```

파일이 빈 게 아니다. `cat`은 실행된 적이 없다. 두 가지가 겹쳐서 생기는 일이다.

- `2>/dev/null`이 `cat`의 오류뿐 아니라 "timeout이 없다"는 셸의 오류까지 버렸다.
- 파이프(`|`)로 이으면 셸은 기본으로 **마지막 명령**의 종료 코드만 알려 준다. `wc`는 빈 입력을 세는 데 성공했으니 `0`이다.

검색 명령이면 더 헷갈린다.

```
$ timeout 5 find /etc/ -name hosts 2>/dev/null | xargs grep -l localhost
$                      ← 아무것도 안 나옴
$ find /etc/ -name hosts 2>/dev/null | xargs grep -l localhost
/etc/hosts             ← timeout을 빼니 나옴
```

지난 8월에 이걸로 결론을 틀린 적이 있다. 당시 메모를 보면 홈 폴더에서 API 키가 들어 있는 파일을 찾는 검색 세 건이 모두 `timeout`이 없어 실행되지 않았는데, 빈 출력을 보고 "이 컴퓨터에는 키가 없다"고 판단했다. 다시 돌려 보고서야 알았다.

먼저 `set -o pipefail`을 켜면 실패가 종료 코드에 드러난다. 같은 명령이 `0`에서 `127`로 바뀐다.

```
$ set -o pipefail
$ timeout 5 cat /etc/hosts 2>/dev/null | wc -l
       0
$ echo $?
127
```

`127`은 명령을 찾지 못했다는 뜻이다. 하지만 화면에는 여전히 `0`이 나오고, 스크립트라면 다음 줄로 그냥 넘어간다. 멈추게 하려면 뒤에 처리를 붙인다.

```bash
set -o pipefail
timeout 5 cat /etc/hosts 2>/dev/null | wc -l || { echo "검색 실패" >&2; exit 1; }
```

이 코드는 스크립트 파일에 넣어서 쓴다. 터미널에 바로 붙여 넣으면 `exit` 때문에 창이 닫힐 수 있다. `grep`은 찾은 것이 없을 때도 `1`을 돌려주므로, `grep`으로 끝나는 검색이라면 "없음"과 "실패"를 따로 구분해야 한다.

그리고 **검색 결과가 비어 있으면 `2>/dev/null`을 빼고 한 번 더 돌려 본다.**

## 맥과 리눅스에서 함께 쓸 스크립트

없으면 조용히 넘어가지 말고 멈추게 한다.

```bash
#!/bin/bash
TIMEOUT=$(command -v timeout || command -v gtimeout || true)
if [ -z "$TIMEOUT" ]; then
  echo "timeout을 찾지 못했습니다. coreutils 설치와 PATH를 확인하세요." >&2
  exit 1
fi

"$TIMEOUT" 2 sleep 10
code=$?
if [ "$code" -eq 124 ]; then
  echo "시간 초과" >&2
fi
exit "$code"
```

`timeout`이 보이지 않는 PATH에서는 안내문을 내고 `1`로 끝났고, 보이는 PATH에서는 "시간 초과"를 내고 `124`로 끝났다.

`alias timeout=gtimeout`은 스크립트에서 쓰지 않는 게 좋다. bash는 스크립트를 실행할 때 기본으로 별칭을 적용하지 않는다.

## 설치할 수 없다면

먼저 쓰려는 명령에 시간 제한 옵션이 있는지 본다. `curl`은 있다.

```bash
curl --max-time 30 https://example.com
```

`ssh -o ConnectTimeout=8`도 있지만, 이건 **접속**할 때까지만 제한한다. 접속한 뒤 오래 걸리는 작업은 멈추지 않는다.

옵션이 없는 명령에는 맥에 들어 있는 `perl`을 쓸 수 있다.

```bash
perl -e 'alarm shift; exec @ARGV or die' 2 sleep 10
```

2초 뒤에 멈추지만 `timeout`과 똑같지는 않다.

| | `timeout` | `perl` 방법 |
|---|---|---|
| 시간이 다 됐을 때 종료 코드 | 124 | 142 |
| `sh -c "sleep 7; echo done"`처럼 안에서 또 실행한 명령 | 함께 멈춤 | **계속 돌았음** |

안쪽 명령이 남을 수 있으니, 간단한 명령 하나에만 쓰는 편이 안전하다.

## 종료 코드 정리

| 코드 | 뜻 |
|---|---|
| 124 | 시간이 다 돼서 멈춤 |
| 125 | `timeout` 자체가 실패함(예: 명령을 빼고 `timeout 1`만 실행) |
| 126 | 명령을 찾았지만 실행할 수 없음 |
| 127 | `timeout`이 없음. 또는 `timeout` 뒤에 적은 명령이 없음 |
| 137 | 강제 종료 신호(KILL)를 받음. `-k` 옵션을 썼을 때 자주 본다 |
| 그 밖 | 시간 안에 끝난 명령의 종료 코드 |

안에서 실행한 명령이 스스로 같은 숫자를 돌려줄 수도 있으니, 숫자만으로 원인을 단정하지는 않는다.

## 참고한 자료

- [timeout 설명서 (GNU coreutils)](https://man7.org/linux/man-pages/man1/timeout.1.html)
- [Homebrew의 coreutils 설치 파일](https://github.com/Homebrew/homebrew-core/blob/HEAD/Formula/c/coreutils.rb)
