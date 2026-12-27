---
title: "맥 프로세스 강제 종료해도 다시 살아날 때 — launchctl bootout으로 끄는 법"
excerpt: "kill로 종료해도, plist 파일을 지워도 맥에서 프로세스가 계속 다시 켜질 때 해결법. 시험용 LaunchAgent를 만들어 무엇이 통하고 무엇이 안 통하는지 직접 확인했다."

categories:
  - ErrorSolution
tags:
  - macOS
  - 맥
  - LaunchAgent
  - launchctl
  - bootout
  - plist
  - 프로세스 종료
  - 백그라운드
  - 해결방법
---

# 맥에서 프로세스를 종료해도 다시 살아날 때

활성 상태 보기에서 강제 종료하거나 `kill`을 해도 몇 초 뒤 같은 프로그램이 다시 떠 있다면, macOS의 `launchd`가 다시 켜고 있는지 확인해 본다. `launchd`는 백그라운드 프로그램을 켜고 관리하는 시스템 프로그램이다.

이 경우에는 **프로세스가 아니라 `launchd`에 등록된 작업을 꺼야 한다.** 내 계정에 등록된 작업이라면 이렇게 한다. `com.example.myapp`은 자기 작업 이름(라벨)으로 바꾼다.

```bash
launchctl bootout gui/$(id -u)/com.example.myapp &&
  mv -i ~/Library/LaunchAgents/com.example.myapp.plist ~/Desktop/
```

앞부분은 지금 실행 중인 작업을 끄고, 뒷부분은 다음 로그인 때 다시 등록되지 않게 설정 파일을 바탕화면으로 치운다. `&&`로 이어서 끄기에 실패하면 파일도 옮기지 않는다.

실행하기 전에 세 가지만 확인한다.

- **앱 설정에 끄는 기능이 있으면 그걸 먼저 쓴다.** 회사에서 관리하는 맥이라면 보안 프로그램일 수 있으니 관리자에게 먼저 묻는다.
- **라벨과 파일 위치를 정확히 안다.** 모르면 바로 아래에서 찾는다. 라벨을 빼고 `gui/$(id -u)`까지만 쓰면 작업 하나가 아니라 내 로그인 환경 전체가 대상이 될 수 있다.
- **지금 그 프로그램을 거쳐 일하고 있지 않은지 본다.** 인터넷 연결을 중계하는 프록시 같은 프로그램이면 끄는 순간 연결이 끊긴다.

## 라벨 찾기

먼저 프로세스 번호(PID)를 찾는다. 활성 상태 보기의 PID 열에서 봐도 된다.

```bash
pgrep -fl "프로그램 이름"
```

실행할 때 붙은 옵션까지 검색하므로 여러 줄이 나올 수 있다. 내가 찾는 프로그램이 맞는지 보고 고른다.

그 번호로 `launchd`가 관리하는 작업인지 확인한다. `3422`는 예시이니 찾은 PID로 바꾼다. 맨 앞의 `$`는 입력하지 않는다.

```
$ launchctl list | awk '$1==3422'
3422	0	com.example.blogtest
```

마지막 칸이 라벨이다. 설정 파일이 어디 있는지도 물어볼 수 있다.

```
$ launchctl print gui/$(id -u)/com.example.blogtest | grep -E 'path =|state =|pid ='
	path = (내 홈 폴더)/Library/LaunchAgents/com.example.blogtest.plist
	state = running
	pid = 3422
```

파일 이름과 라벨이 다를 수도 있으니, 치울 파일은 이 `path`에 나온 것으로 고른다. 경로에 빈칸이 있으면 따옴표로 감싼다.

`launchctl list`에서 아무것도 안 나온다면 두 가지를 더 본다.

- **다른 프로세스가 켠 것일 수 있다.** `ps -o pid,ppid,command -p 3422`에서 PPID는 이 프로세스를 켠 부모의 번호다. 1이 아니면 그 번호로 `launchctl list`를 다시 해 본다.
- **시스템 전체용 작업일 수 있다.** `sudo launchctl list | awk '$1==3422'`로 찾는다.

## 왜 kill도, 파일 삭제도 안 통할까

아무 일도 하지 않고 기다리기만 하는 시험용 작업을 하나 만들어 확인했다. 설정에는 "꺼지면 다시 켜라"는 `KeepAlive`를 넣었다. macOS 26.5.2에서 나온 결과다.

| 한 일 | 결과 |
|---|---|
| `kill` | 0.5초 뒤 새 PID로 다시 실행됨 |
| 다시 켜진 직후 또 `kill` | 1초 뒤에는 꺼져 있었지만, 12초 뒤에는 다시 실행 중 |
| `kill -9` | 마찬가지로 다시 실행됨 |
| 설정 파일(plist) 삭제 | 계속 실행됨 |
| 설정 파일을 지운 상태에서 `kill` | **그래도 다시 실행됨** |
| 라벨로 `launchctl bootout` | 꺼졌고, 15초 뒤에도 다시 켜지지 않음 |

`launchd`는 설정 파일을 읽어 작업을 등록해 두고, 그 뒤로는 등록된 내용으로 움직인다. 그래서 파일을 지워도 이미 등록된 작업은 남는다.

두 번째 줄도 헷갈리기 쉽다. `launchd`는 기본으로 같은 작업을 10초에 한 번보다 자주 켜지 않는다. **종료하고 바로 확인했을 때 없다고 꺼진 게 아니다.** 이때 `launchctl print`로 보면 `state = spawn scheduled`, 곧 다시 켤 예정이라고 나온다.

나도 여기서 한 번 헤맸다. 8월에 쓰던 프로그램의 설정 파일만 다른 폴더로 옮겨 놓고 껐다고 믿었는데, 서버는 계속 돌고 있었다. 당시 메모에는 그 뒤에 생긴 문제의 원인이 이 서버였다는 걸 한참 뒤에 알았다고 적혀 있다.

## Boot-out failed: 5: Input/output error가 나온다면

설정 파일을 먼저 지웠다면 이 오류를 만날 수 있다. 인터넷에는 `bootout` 뒤에 파일 경로를 적는 예시도 많은데, 파일이 없으니 실패한다.

```
$ launchctl bootout gui/$(id -u) ~/Library/LaunchAgents/com.example.blogtest.plist
Boot-out failed: 5: Input/output error
```

**파일 경로 대신 라벨로 끄면 된다.** 파일이 없는 같은 상태에서 이 명령은 성공했다.

```bash
launchctl bootout gui/$(id -u)/com.example.blogtest
```

예전 명령인 `launchctl unload 파일경로`는 더 조심해야 한다. 파일이 없을 때 `Unload failed` 문구를 내면서도 종료 코드는 성공을 뜻하는 `0`이었고, 프로그램은 계속 돌고 있었다. 스크립트에서 종료 코드만 보면 성공으로 착각한다.

`Boot-out failed: 3: No such process`는 **내가 지정한 곳에** 그 라벨의 작업이 없다는 뜻이다. 이미 껐거나, 라벨에 오타가 있거나, 시스템 전체용 작업일 수 있다.

## 정말 꺼졌는지 확인하기

```
$ launchctl print gui/$(id -u)/com.example.blogtest
Bad request.
Could not find service "com.example.blogtest" in domain for user gui: 501
```

끄기 전에는 작업 정보가 나오던 **같은 명령**에서 `Could not find service`가 나오면 등록이 풀린 것이다. 라벨을 잘못 적었거나 시스템 전체용 작업일 때도 같은 문구가 나오니, 끄기 전과 후를 비교해야 한다. `501`은 사용자 번호라 다를 수 있다.

10초 이상 기다렸다가 `pgrep -fl "프로그램 이름"`으로 프로세스도 없는지 함께 본다.

설정 파일을 남겨 두면 다음에 로그인할 때 다시 등록될 수 있다. 이 글에서는 다시 로그인하는 것까지 시험하지는 않았으니, 다음 로그인 뒤에 한 번 더 확인한다.

## 설정 파일 위치에 따라 명령이 다르다

| `path`에 나온 위치 | 무엇인가 | 끄는 명령 |
|---|---|---|
| `~/Library/LaunchAgents` | 내 계정용 | `launchctl bootout gui/$(id -u)/라벨` |
| `/Library/LaunchAgents` | 이 맥의 모든 사용자용 | 위와 같음. 단, 지금 내 계정에서만 꺼진다. 파일을 치우면 다른 사용자에게도 영향이 간다 |
| `/Library/LaunchDaemons` | 시스템 전체용 | `sudo launchctl bootout system/라벨`. 확인은 `sudo launchctl print system/라벨` |
| `/System/Library/` 아래 | macOS 자체 | **건드리지 않는다** |

직접 시험한 것은 첫 줄이다. 나머지는 macOS에 들어 있는 `launchctl`과 `launchd` 설명서를 기준으로 적었다.

## 파일이 없거나 자꾸 되살아난다면

- **시스템 설정을 본다.** 일반 > 로그인 항목 및 확장 프로그램의 목록에 그 앱이 있으면 백그라운드 활동을 끈다. 위 폴더에 설정 파일이 없는 앱이라면 여기부터 본다.
- **Homebrew로 내 계정에서 켠 서비스라면** `brew services stop 이름`을 쓴다.
- **앱이 설정 파일을 다시 만드는 경우도 있다.** 껐는데 며칠 뒤 또 나타나면 앱 설정을 바꾸거나 앱을 지워야 한다.

## 참고한 자료

- 맥 터미널의 `man launchctl`, `man launchd`, `man launchd.plist`
- [Mac에서 로그인 항목 및 확장 프로그램 설정 변경하기 (Apple)](https://support.apple.com/ko-kr/guide/mac-help/mtusr003/mac)
- [brew services 설명 (Homebrew)](https://docs.brew.sh/Manpage)
- 함께 볼 글: [맥 timeout: command not found 해결](/errorsolution/macos-timeout-command-not-found/)
