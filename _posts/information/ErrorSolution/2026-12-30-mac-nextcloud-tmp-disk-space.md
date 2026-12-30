---
title: "맥 Nextcloud 용량이 수십 GB일 때 — FileProviderExt tmp 폴더 정리하는 법"
excerpt: "맥 저장 공간이 줄어드는데 Nextcloud의 FileProviderExt 폴더가 수십 GB라면 올리다 남은 임시 파일일 수 있다. 버그가 고쳐진 버전, 지우기 전에 확인할 것, 자동 정리가 조용히 실패한 이유를 정리했다."

categories:
  - ErrorSolution
tags:
  - macOS
  - 맥
  - Nextcloud
  - 넥스트클라우드
  - FileProviderExt
  - 저장 공간
  - 시스템 데이터
  - 디스크 정리
  - 해결방법
---

# 맥에서 Nextcloud가 저장 공간을 수십 GB 차지할 때

맥의 저장 공간이 이유 없이 줄고 Nextcloud를 **가상 파일 방식**(Finder 사이드바에 Nextcloud가 보이고, 파일을 열 때 내려받는 방식)으로 쓰고 있거나 쓴 적이 있다면, 이 폴더의 크기부터 본다. `Command + 스페이스`를 누르고 "터미널"을 찾아 연 뒤 아래 줄을 붙여 넣는다.

```bash
du -sh ~/Library/Containers/com.nextcloud.desktopclient.FileProviderExt/Data/tmp
```

큰 파일을 올리는 중에는 잠시 커질 수 있다. 하지만 **전송이 다 끝났는데도 수십 GB가 그대로라면** 남은 임시 파일을 의심한다. 큰 파일을 서버로 올릴 때 100MB 정도씩 잘라 둔 조각이 지워지지 않고 남는 버그가 있었다. 내 맥에서는 이 폴더가 213GB까지 커졌다.

해결 순서는 이렇다.

1. 아직 서버에 안 올라간 파일이 있으면 **원본을 다른 폴더에 복사**해 둔다.
2. 모든 전송이 끝났고 서버에 최신 파일이 있는지 확인한다.
3. Nextcloud 앱을 **34.0.2 이상**으로 업데이트한다. 업로드 조각이 쌓이는 문제를 고친 버전이다.
4. 앱을 종료하고, 남아 있는 옛 조각을 휴지통으로 옮긴다.

1번과 2번을 건너뛰지 말자. 이 폴더에는 올리다 만 파일의 조각도 들어 있을 수 있다. `No such file or directory`가 나오면 이 폴더가 없는 것이니 이 글의 문제가 아니다.

## 내 폴더도 같은 문제인지 보기

터미널에 이 줄을 넣으면 Finder에서 폴더가 열린다.

```bash
open ~/Library/Containers/com.nextcloud.desktopclient.FileProviderExt/Data/tmp
```

안에 이런 것이 많으면 같은 문제일 가능성이 높다.

| 보이는 것 | 정체 |
|---|---|
| `__fpfsdocID(숫자)`로 시작하는 폴더. 안에 `1`, `2`, `3` 같은 파일 | 업로드하려고 자른 조각. 내 맥과 이슈의 보고에서는 마지막 것 말고 하나가 104,857,600바이트(약 105MB)였다 |
| `0A6A5DB5-E839-…`처럼 긴 영문·숫자 폴더 | 내 맥에서는 이것도 안에 같은 크기의 조각이 있었다 |
| `CFNetworkDownload_….tmp` | 내려받는 중이거나, 받다가 끊겨 남은 파일 |

파일 이름이 숫자뿐이라 원래 무슨 파일이었는지는 알기 어렵다.

`Operation not permitted`가 나오면 폴더가 빈 것이 아니라 **읽을 권한이 없는 것**이다. macOS가 터미널이 다른 앱의 데이터에 접근해도 되는지 물으면 허용하고 다시 실행한다.

## 왜 쌓였나

[Nextcloud 공식 저장소의 이슈](https://github.com/nextcloud/desktop/issues/8995)에 같은 증상이 모여 있다. 20GB, 77GB, 134GB까지 쌓였다는 보고가 있다. 업로드가 끊긴 뒤 다시 시도하면 조각이 한 벌 더 생겼다는 사람도 있고, 업로드가 성공했는데도 조각이 남았다는 사람도 있다.

오래된 업로드 조각을 정리하는 변경은 2026년 8월 19일에 나온 [34.0.2](https://github.com/nextcloud/desktop/releases/tag/v34.0.2)와 10월 12일에 나온 [35.0.0](https://github.com/nextcloud/desktop/releases/tag/v35.0.0)에 들어갔다. 버전은 Finder의 응용 프로그램 폴더에서 Nextcloud를 고르고 `Command + I`를 누르면 보인다.

**업데이트해도 예전에 쌓인 것은 그대로 남을 수 있다.** [35.0.7의 정리 코드](https://github.com/nextcloud/desktop/blob/v35.0.7/shell_integration/MacOSX/NextcloudFileProviderKit/Sources/NextcloudFileProviderKit/Utilities/ChunkUploadCleanup.swift)를 읽어 보니, 앱이 시작될 때 폴더를 통째로 비우는 것이 아니라, 앱이 기록해 둔 업로드 가운데 이어 올릴 수 없는 것만 지운다. 기록이 없는 옛 조각은 대상이 아니다. 끊긴 다운로드(`CFNetworkDownload`)도 이 코드가 다루지 않는다.

## 안전하게 지우기

Nextcloud 개발자는 `__fpfsdocID` 폴더를 지워도 되느냐는 질문에 [포럼에서 이렇게 답했다](https://help.nextcloud.com/t/clearing-local-storage-of-mac-app/246353). 앱이 꺼져 있고 전송이 모두 끝났다면 Finder에서 지울 수 있다는 것이다. 이 두 조건을 이렇게 맞춘다.

**1. 전송이 끝났는지 본다.** 앱에 동기화 오류나 진행 중 표시가 없어야 한다. Finder에서 구름 모양은 두 가지다.

- 아래 화살표가 있는 구름: 서버에는 있고 맥에 내려받지 않은 파일이다. 괜찮다.
- **테두리만 있는 구름: 아직 다 올라가지 않은 파일이다.** 원본을 Nextcloud 밖의 폴더(예: 데스크탑)에 복사해 두고, 올라갈 때까지 정리를 미룬다.

그다음 브라우저로 Nextcloud에 로그인해 최근에 올리거나 고친 파일이 있는지, 크기와 수정 날짜가 맞는지 본다.

**2. 앱을 업데이트하고 끝낸다.** 메뉴 막대의 Nextcloud 아이콘에서 종료한 뒤, 남은 프로세스가 없는지 본다.

```bash
pgrep -fl 'Nextcloud.app'
```

아무것도 나오지 않아야 한다. 무언가 나오면 잠시 기다렸다가 다시 보고, 계속 남아 있으면 지우지 않는다. 이 명령은 앱이 꺼졌는지만 알려 준다. 전송이 끝났는지는 1번에서 확인한 것으로 판단한다.

**3. 오래된 조각만 휴지통으로 옮긴다.** 위의 `open` 명령으로 연 창에서 `__fpfsdocID`로 시작하고 수정 날짜가 오래된 폴더를 고른다. 무엇인지 모르겠는 것은 그대로 둔다. `tmp` 폴더 자체나 그 위의 폴더는 건드리지 않는다. 터미널의 `rm`은 되돌릴 수 없으니 쓰지 않는다.

**4. 앱을 다시 켜고 며칠 본다.** 파일이 잘 열리고 동기화도 정상이면, 휴지통에서 옮겨 둔 폴더만 골라 오른쪽 클릭하고 "즉시 삭제"를 누른다. 저장 공간은 이때 늘어난다.

## 확인을 먼저 하라는 이유

처음에는 나도 "원본은 서버에 있으니 다 지워도 된다"고 적어 뒀다. 나중에 보니 위험한 말이었다. 2026년 가을, 앱은 멀쩡해 보이는데 두 달 가까이 맥에서 고친 파일이 서버로 올라가지 않은 일을 겪었기 때문이다. 그런 때 조각까지 지우면 되살릴 길이 하나 줄어든다.

그래서 12월에 다시 정리할 때는 지우기 전에 파일을 비교했다. 가장 큰 조각 묶음 두 개(약 12GB)를 이어 붙여 읽어 보니 여러 파일을 묶은 tar와 zip 파일이었고, 안에 든 파일 2,081개를 서버 목록과 맞춰 봤다. 이 두 묶음에서 따로 건져 둔 파일은 0개였다. 다만 느슨한 비교였다. 100KB가 넘는 파일은 크기만 같아도 서버에 있는 것으로 봤고, 시스템 파일은 뺐고, 내용은 대조하지 않았다.

## 자동 정리는 약 7개월 동안 "0개"만 적었다

6월에 213GB를 지운 뒤, 매일 정오와 로그인할 때 이틀 넘은 파일을 지우는 스크립트를 macOS의 예약 실행 기능(LaunchAgent)에 등록했다. 기록은 12월 29일까지 233줄이 쌓였고 전부 똑같았다.

```
deleted=0 total=0
```

지울 것이 없다는 뜻으로 읽었다. 그런데 12월 22일에 직접 열어 보니 25.3GB가 있었다.

12월 30일에 같은 폴더를 세는 명령을 두 방법으로 돌려 봤다.

| 실행한 곳 | 결과 |
|---|---|
| 터미널 | 22개 |
| 예약 실행(launchd) | 0개, `Operation not permitted` |

예약 실행에는 이 폴더를 읽을 권한이 없었다. 스크립트는 읽기에 실패해도 "0개"로 적었고, 이 기록 파일에는 오류가 남지 않았다. 지난 7개월도 같은 이유였을 가능성이 높지만, 당시의 오류를 직접 본 것은 아니다.

비슷한 스크립트를 쓴다면 못 읽은 것과 빈 것을 구분해야 한다. 아래는 지우지 않고 크기만 알려 주는 예다.

```bash
#!/bin/sh
TMP_DIR="$HOME/Library/Containers/com.nextcloud.desktopclient.FileProviderExt/Data/tmp"

if result=$(du -sh "$TMP_DIR"); then
  echo "$(date '+%F %T') $result"
else
  echo "$(date '+%F %T') 폴더를 읽지 못함"
  exit 1
fi
```

내 맥에서 터미널로 돌리면 `1.4G`가, 예약 실행으로 돌리면 "폴더를 읽지 못함"이 나왔다. 권한을 넓혀 자동으로 지우게 만들 수도 있겠지만 권하지 않는다. 올리는 중인 조각을 지울 수 있고, 업데이트한 뒤에는 가끔 크기만 봐도 된다.

예약 작업을 확인하고 끄는 방법은 [맥에서 프로세스를 종료해도 다시 살아날 때](/errorsolution/macos-launchagent-process-keeps-restarting/)에 적어 뒀다.

## 확인하지 못한 것

- 213GB는 6월에 정리하며 남긴 기록의 숫자다. 당시 화면은 남아 있지 않다.
- 나는 11월부터 이 폴더를 쓰는 방식(가상 파일) 대신 일반 폴더 동기화를 쓴다. 그래서 34.0.2 이후 버전에서 조각이 정말 안 쌓이는지는 직접 오래 지켜보지 못했다.

## 참고한 자료

- [Leftover files from transfers occupy disk (Nextcloud 이슈 8995)](https://github.com/nextcloud/desktop/issues/8995)
- [남은 업로드 조각을 정리하는 변경 (Nextcloud PR 10565)](https://github.com/nextcloud/desktop/pull/10565)
- [Clearing local storage of mac app (Nextcloud 포럼)](https://help.nextcloud.com/t/clearing-local-storage-of-mac-app/246353)
- [Using the macOS File Provider (Nextcloud 사용 설명서)](https://docs.nextcloud.com/server/stable/user_manual/en/desktop/macosfileprovider.html)
