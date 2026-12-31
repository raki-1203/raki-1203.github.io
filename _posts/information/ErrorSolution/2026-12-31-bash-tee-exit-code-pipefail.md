---
title: "tee를 붙이면 스크립트가 실패해도 성공(0)으로 나올 때 — pipefail과 Illegal option 해결"
excerpt: "명령 뒤에 | tee 를 붙이면 앞 명령이 실패해도 종료 코드가 0으로 나올 수 있다. set -o pipefail로 고치는 법, zsh와 bash의 차이, 우분투에서 Illegal option -o pipefail이 나오는 이유를 직접 돌려 정리했다."

categories:
  - ErrorSolution
tags:
  - bash
  - zsh
  - tee
  - pipefail
  - PIPESTATUS
  - 종료 코드
  - Illegal option
  - 셸 스크립트
  - 해결방법
---

# tee를 붙이면 실패한 스크립트가 성공으로 보일 때

`bash deploy.sh | tee deploy.log`처럼 로그를 남기며 실행하면, 스크립트가 실패해도 종료 코드(명령이 성공했는지 알려 주는 숫자)가 `0`, 곧 성공으로 나올 수 있다. 셸이 기본으로 **맨 끝 명령인 `tee`의 결과**만 알려 주기 때문이다.

bash나 zsh라면 실행하기 전에 한 줄을 넣는다.

```bash
set -o pipefail
bash deploy.sh 2>&1 | tee deploy.log
```

이제 `deploy.sh`가 0이 아닌 코드로 끝나면 전체도 실패로 나온다. `2>&1`은 오류 메시지도 로그에 함께 남기라는 뜻이다. `tee`는 같은 이름의 로그가 이미 있으면 덮어쓴다.

`pipefail`은 실패를 **알려 줄 뿐 멈추지는 않는다.** 스크립트를 거기서 멈추게 하려면 [아래 1번](#1-pipefail-켜기)처럼 `set -e`를 함께 쓴다.

- `set: Illegal option -o pipefail`이 나오면 [아래 sh 항목](#illegal-option--o-pipefail이-나올-때)을 본다.
- `deploy.sh` **안에** 이미 `pipefail`이 있어도 소용없다. `tee`를 붙이는 **바깥쪽**에 있어야 한다.

## 직접 확인해 보기

맥이나 리눅스의 터미널에서 새 폴더를 만들고, 일부러 실패하는 스크립트를 넣는다. `File exists`가 나오면 같은 이름의 폴더가 이미 있는 것이니 다른 이름으로 바꾼다. 3은 실패를 뜻하려고 아무렇게나 고른 숫자다.

```bash
mkdir tee-test && cd tee-test && cat > fail.sh <<'EOF'
#!/bin/bash
set -euo pipefail
echo "빌드 시작"
echo "오류: 파일을 찾을 수 없음" >&2
exit 3
EOF
```

그냥 실행했을 때와 `tee`를 붙였을 때를 비교한다. `$?`는 바로 앞 명령의 종료 코드다. 위에서 `pipefail`을 이미 켰다면 `set +o pipefail`로 끄고 시작한다. 줄 앞의 `$`는 입력하는 줄이라는 표시이니 빼고 친다.

```
$ bash fail.sh
빌드 시작
오류: 파일을 찾을 수 없음
$ echo $?
3

$ bash fail.sh 2>&1 | tee build.log
빌드 시작
오류: 파일을 찾을 수 없음
$ echo $?
0
```

화면에는 오류가 그대로 보이는데 종료 코드만 `0`이다. `fail.sh` 안에 `set -euo pipefail`이 있는데도 그렇다. 그 설정은 `fail.sh`를 실행하는 셸에만 적용되고, 파이프(`|`)를 만든 바깥 셸에는 적용되지 않는다.

그래서 이런 줄이 위험하다.

```bash
bash fail.sh 2>&1 | tee build.log && echo "배포 시작"
```

돌려 보면 "배포 시작"이 나온다. `if`로 검사해도 성공 쪽으로 간다. 스크립트 맨 위에 `set -e`(실패하면 멈추기)만 있을 때도, 파이프 줄이 실패한 것을 모르고 다음 줄로 넘어갔다.

## 해결법 세 가지

### 1. pipefail 켜기

보통은 이것으로 충분하다. 스크립트라면 맨 위에 적는다.

```bash
#!/bin/bash
set -eo pipefail

bash fail.sh 2>&1 | tee build.log
echo "배포 시작"
```

앞 명령이 실패하면 "배포 시작"까지 가지 않는다. `-e`는 실패하면 멈추기, `-o pipefail`은 파이프 안의 실패를 알아채기다. 둘 다 있어야 멈춘다.

다만 파이프 줄 뒤에 `&& 다른명령`을 붙이면 `set -e`가 있어도 멈추지 않는다. `&&` 오른쪽만 건너뛰고 그다음 줄은 실행됐다. 멈춰야 하는 명령은 위처럼 한 줄에 따로 쓴다.

터미널에 직접 `set -o pipefail`을 치면 그 창을 닫을 때까지 켜져 있다. 끄려면 `set +o pipefail`이다. `set -e`는 터미널에 직접 치지 않는다. 명령이 하나만 실패해도 창이 닫힐 수 있다.

### 2. 앞 명령의 종료 코드만 꺼내기

실패한 명령의 숫자를 알아야 할 때 쓴다. **bash와 zsh는 이름도, 시작 번호도 다르다.** bash는 0부터, zsh는 기본 설정에서 1부터 센다.

| 셸 | 첫 번째 명령의 종료 코드 |
|---|---|
| bash | `${PIPESTATUS[0]}` |
| zsh (요즘 맥의 기본 셸) | `${pipestatus[1]}` |

```bash
# bash
bash fail.sh 2>&1 | tee build.log
code=${PIPESTATUS[0]}
echo "$code"
```

zsh라면 셋째 줄을 `code=${pipestatus[1]}`로 바꾼다. 다음 명령을 실행하면 값이 바뀌므로 파이프 바로 다음 줄에서 변수에 담아 둔다.

1번의 `set -eo pipefail`과 함께 쓰면 값을 담기 전에 스크립트가 끝난다. 둘 다 필요하면 `if` 안에서 실행한다.

```bash
#!/bin/bash
set -eo pipefail

if bash fail.sh 2>&1 | tee build.log; then
  echo "성공"
else
  code=${PIPESTATUS[0]}
  echo "실패: $code"
  exit 1
fi
```

bash용 코드를 zsh에 그대로 붙여 넣으면 더 곤란하다. 기본 설정의 zsh에서 `${PIPESTATUS[0]}`는 오류 없이 **빈 값**이 된다(`set -u`를 켰다면 오류가 난다). 내 맥(zsh 5.9)에서 `[ "${PIPESTATUS[0]}" -eq 0 ]`로 검사했더니 빈 값을 0으로 쳐서, 실패한 스크립트를 성공으로 판정했다.

### 3. tee를 쓰지 않기

파이프가 없으면 이 문제도 없다. 로그는 파일로만 보낸다.

```bash
bash fail.sh > build.log 2>&1
```

이것도 `build.log`를 덮어쓴다. 진행 상황은 다른 터미널 창에서 같은 폴더로 이동해 `tail -f build.log`로 보고, `Control + C`로 끝낸다. 이 `>` 표기는 `sh`에서도 된다.

## Illegal option -o pipefail이 나올 때

스크립트를 bash가 아니라 `sh`로 실행했을 가능성이 높다. 아래 세 도커 이미지에서 `sh`는 bash가 아니라 dash라는 작은 셸이었다. 같은 명령을 돌려 봤다.

| 환경 | `sh`에서 `set -o pipefail` | bash에서 |
|---|---|---|
| Ubuntu 22.04 | `Illegal option -o pipefail` | 됨 |
| Ubuntu 24.04 | `Illegal option -o pipefail` | 됨 |
| Debian 13 (slim) | 됨 | 됨 |

`sh deploy.sh`로 실행하고 있었다면 `bash deploy.sh`로 바꾼다. 파일 첫 줄에 `#!/bin/bash`가 있어도 `sh deploy.sh`라고 치면 `sh`로 실행된다.

bash가 없는 환경이라면 스크립트가 `sh`만으로 돌아가게 쓰여 있어야 한다. `pipefail`을 쓴 줄을 빼고 `sh deploy.sh > deploy.log 2>&1`처럼 파이프 없이 실행한다. 스크립트 안에 다른 파이프가 있었다면 그 줄의 실패도 다시 가려지니 함께 살펴본다. bash 전용 문법을 쓴 스크립트라면 bash를 설치해야 한다.

`pipefail`은 2024년판 [POSIX 표준](https://pubs.opengroup.org/onlinepubs/9799919799/utilities/V3_chap02.html)(유닉스 계열의 공통 규격)에 들어갔다. 그래서 `sh`에서 되는 곳도 있지만, 위 표처럼 아직 안 되는 곳이 있다.

## GitHub Actions에서는

[공식 문서](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax)에 따르면 `shell: bash`라고 **직접 적었을 때** `pipefail`이 켜진다. 리눅스와 맥 러너에서 셸을 아무 데도 지정하지 않으면 `bash -e`로 실행되어 `pipefail`은 빠진다. 윈도우 러너나 컨테이너 안에서 돌리는 작업은 기본 셸이 다를 수 있다. `tee`를 쓰는 단계에는 이렇게 적는다.

```yaml
- name: Build
  shell: bash
  run: bash build.sh 2>&1 | tee build.log
```

이 부분은 문서로만 확인했고 직접 돌려 보지는 않았다.

## pipefail을 켰더니 멀쩡한 명령이 실패할 때

`pipefail`은 파이프 안의 모든 명령을 본다. 그래서 문제가 아닌 것도 실패로 나올 수 있다. 내 맥의 bash와 zsh에서는 이렇게 나왔다.

| 명령 | pipefail을 켰을 때 | 이유 |
|---|---|---|
| `yes \| head -1` | 141 | `head`가 한 줄만 받고 끝나서 앞 명령이 중간에 끊겼다 |
| `echo abc \| grep zzz \| cat` | 1 | `grep`은 찾는 글자가 없으면 1을 돌려준다 |

이미 쓰던 긴 스크립트에 넣을 때는 `head`와 `grep`이 들어간 줄을 먼저 살펴본다. 여러 명령이 함께 실패하면 그중 **가장 오른쪽** 명령의 숫자가 나온다는 점도 알아 두자.

## 내가 겪은 일

2026년 5월, 만들던 앱을 심사에 제출하는 스크립트를 `tee`와 함께 돌렸다. 제출은 지정한 번호의 빌드를 찾지 못해 실패했는데, 작업 알림에는 `completed (exit code 0)`로 떴다. 로그 끝을 읽고서야 실패한 것을 알았고, 다시 돌릴 때는 앞에 `set -o pipefail;`을 붙였다. 당시 로그는 남아 있지 않아 그때 적어 둔 메모를 옮겼다.

파이프 끝이 `tee`가 아니어도 같은 일이 생긴다. 맥에 없는 `timeout` 명령의 실패가 `wc`에 가려진 일은 [맥에서 timeout: command not found가 나올 때](/errorsolution/macos-timeout-command-not-found/)에 적어 뒀다.

## 확인한 환경

맥에서는 기본 bash 3.2.57과 Homebrew로 설치한 bash 5.3.9, zsh 5.9로 돌렸다. 우분투와 데비안은 도커 이미지로 확인했다. 결과는 2026년 12월 31일 기준이다.

## 참고한 자료

- [bash 설명서(man page)의 Pipelines](https://man7.org/linux/man-pages/man1/bash.1.html)
- [Zsh 설명서: Options의 PIPE_FAIL](https://zsh.sourceforge.io/Doc/Release/Options.html)
- [GitHub Actions 워크플로 문법](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax)
