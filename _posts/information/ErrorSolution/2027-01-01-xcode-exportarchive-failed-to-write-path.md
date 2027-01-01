---
title: "Xcode exportArchive Failed to write path 오류 — 아카이브는 됐는데 IPA 내보내기가 실패할 때"
excerpt: "xcodebuild -exportArchive가 Failed to write path for the executable, Copy failed로 끝나면 맥의 남은 저장 공간부터 본다. 오류에 나온 Symbols 파일의 정체, 안전하게 비울 것, 아카이브를 다시 만들지 않고 내보내기만 하는 법을 정리했다."

categories:
  - ErrorSolution
tags:
  - Xcode
  - exportArchive
  - xcodebuild
  - Failed to write path
  - EXPORT FAILED
  - IPA
  - DerivedData
  - 디스크 부족
  - 해결방법
---

# 아카이브는 성공했는데 IPA 내보내기가 실패할 때

iOS 앱을 터미널이나 스크립트로 내보내다 이런 오류가 나왔다면, **맥의 남은 저장 공간부터** 본다. 내가 겪었을 때 적어 둔 메모에서 경로와 긴 번호를 줄여 옮겼다.

```
error: exportArchive Failed to write path for the executable with uuid:
/var/folders/.../Symbols/4C4C4457-....symbols.
error: exportArchive Copy failed
** EXPORT FAILED **
```

"쓰지 못했다"는 말뿐이고 공간이 부족하다는 말은 없다. 2026년 5월 이 오류 바로 뒤에 친 명령이 `ENOSPC`(남은 공간 없음)로 실패해서 공간 부족을 의심했다. 49GB를 비우고 다시 빌드하니 성공했다.

해결 순서는 이렇다.

1. 방금 만든 아카이브(`.xcarchive`)가 어디 있는지 찾아 둔다. 정리하다가 지우면 안 된다.
2. 남은 공간을 본다.
3. 부족하면 Xcode를 끄고 `DerivedData`부터 비운다.
4. 아카이브가 남아 있으면 **내보내기만 다시** 한다. 처음부터 빌드하지 않아도 된다.

공간이 넉넉한데도 같은 오류가 난다면 [아래 항목](#공간이-넉넉한데도-나온다면)을 본다.

## 1. 남은 공간 확인하기

터미널에 그대로 붙여 넣는다. 첫 줄은 홈 폴더, 둘째 줄은 오류에 나온 `/var/folders` 안의 임시 폴더다.

```bash
df -h ~ "$(getconf DARWIN_USER_TEMP_DIR)"
```

`Avail` 칸이 남은 공간이다. 두 줄의 맨 앞 이름(예: `/dev/disk3s5`)이 같으면 같은 볼륨이라, 홈 폴더의 파일을 지워도 임시 폴더가 쓸 공간이 늘어난다. 내 맥이 그랬다. IPA를 외장 디스크에 저장한다면 그 디스크의 남은 공간도 따로 본다.

실패한 **뒤에** 보면 여유가 있어 보일 수도 있다. 내보내는 동안에만 공간을 더 쓸 수 있어서다. 애매하면 터미널 창을 하나 더 열어 아래 줄을 켜 두고, 원래 창에서 내보내기를 다시 한다. 2초마다 보여 주며 `Control + C`로 끝낸다. 2초보다 짧게 줄었다 돌아온 것은 놓칠 수 있다.

```bash
while true; do df -h "$(getconf DARWIN_USER_TEMP_DIR)"; sleep 2; done
```

## 2. 공간 비우기

먼저 다시 쓸 `.xcarchive`와 `ExportOptions.plist`(배포 방식을 적은 파일)가 지울 폴더 안에 있지 않은지 확인한다. 안에 있으면 다른 곳으로 옮겨 둔다.

그다음 무엇이 큰지 본다. 폴더가 없다는 메시지(`No such file or directory`)는 넘어가도 된다.

```bash
du -sh ~/Library/Developer/Xcode/DerivedData ~/Library/Developer/Xcode/Archives
```

| 폴더 | 무엇인가 | 지워도 되나 |
|---|---|---|
| `DerivedData` | 빌드하면서 만든 중간 파일 | 직접 넣어 둔 것이 없으면 된다. 다음 빌드가 오래 걸린다 |
| `Archives` | 배포하려고 만든 아카이브 | **TestFlight를 포함해 배포한 빌드는 모두 남긴다** |

2027년 1월 1일 내 맥의 `DerivedData`는 21GB였다. Xcode를 끄고, 터미널에서 돌고 있는 빌드도 없는지 확인한 뒤 Finder에서 연다.

```bash
open ~/Library/Developer/Xcode
```

`DerivedData` 폴더를 휴지통으로 옮긴다. [휴지통에서도 지워야 공간이 늘어난다](https://support.apple.com/en-us/102624). 휴지통에서 이 폴더만 골라 오른쪽 클릭하고 "즉시 삭제"를 누르면 다른 파일은 남는다.

`Archives`는 다르다. 애플은 [배포한 빌드마다 아카이브를 보관하라](https://developer.apple.com/documentation/xcode/building-your-app-to-include-debugging-information)고 적었다. 없으면 앱이 죽었을 때 보고서로 원인을 찾지 못할 수 있다. 공간이 급하면 외장 디스크에 복사하고, 복사본이 온전한지 확인한 다음에 원본을 정리한다.

Xcode가 아닌 것이 공간을 차지할 때도 있다. 내 맥에서는 [Nextcloud 임시 파일이 213GB](/errorsolution/mac-nextcloud-tmp-disk-space/)까지 쌓인 적이 있다.

## 3. 내보내기만 다시 하기

쓰던 스크립트를 바로 다시 돌리지 않는다. 시작할 때 이전 아카이브를 지우는 스크립트도 있다. 스크립트를 편집기로 열어 `-archivePath`와 `-exportOptionsPlist` 뒤에 적힌 경로를 찾는다.

**먼저 업로드 설정인지 확인한다.** 아래 경로를 찾은 것으로 바꿔 실행한다.

```bash
plutil -p "/내/프로젝트/ExportOptions.plist"
```

- `"destination" => "upload"`가 보이면 일단 멈춘다. 이 설정으로 내보내면 **바로 애플에 올라간다.** 지금 올리려던 것이 맞을 때만 진행한다.
- `"destination" => "export"`이면 내 맥에 저장한다. `destination`이 아예 없을 때도 Xcode 26.6의 도움말에는 기본값이 `export`라고 나온다.

저장하는 설정이면 내보내기만 실행한다. 세 경로를 모두 자기 것으로 바꾸고, `-exportPath`에는 새 폴더 이름을 쓴다. 경로에 빈칸이 있을 수 있으니 따옴표는 그대로 둔다.

```bash
xcodebuild -exportArchive \
  -archivePath "/내/프로젝트/build/App.xcarchive" \
  -exportPath "/내/프로젝트/build/export-retry" \
  -exportOptionsPlist "/내/프로젝트/ExportOptions.plist"
```

`** EXPORT SUCCEEDED **`가 나오고 새 폴더에 `.ipa` 파일이 있으면 된 것이다. 미리 만들어 둔 90MB짜리 아카이브로 해 보니 다시 빌드하지 않고 IPA가 나왔다.

Xcode 화면의 Organizer에 있는 **Distribute App**은 고른 방법에 따라 [애플에 업로드까지 진행한다](https://developer.apple.com/documentation/xcode/distributing-your-app-for-beta-testing-and-releases). 아직 올릴 생각이 없다면 위의 명령을 쓴다.

## Symbols 파일은 무엇인가

정상으로 끝난 내보내기의 로그를 열어 보니, 오류에 나온 것과 같은 모양의 경로가 있었다.

```
Processing step: IDEDistributionSymbolsStep
Writing /var/folders/.../T/XcodeDistPipeline.~~~SZAR5v/Symbols/E179CEEE-....symbols
```

Xcode는 임시 폴더 안에 작업 폴더를 만들고 거기에 심볼 파일을 썼다. 심볼은 앱이 죽은 위치를 함수 이름으로 바꿔 보여 주는 데 쓰는 정보다. 그래서 이 오류는 **심볼 파일을 임시 폴더에 쓰다가 막혔다**는 뜻으로 읽을 수 있다.

iOS 아카이브 하나를 앱스토어용(`app-store-connect`)으로, 업로드 없이 저장만 하도록 내보냈다. 조건마다 한 번씩 돌렸다.

| 바꾼 것 | 결과 |
|---|---|
| `TMPDIR`을 다른 폴더로 지정 | 로그의 작업 경로는 그대로 `/var/folders`였고, 지정한 폴더는 끝난 뒤 비어 있었다 |
| `uploadSymbols`를 `false`로 | IPA 안에 심볼 파일이 없었다. 크기는 22.6MB에서 19.5MB로 줄었다 |
| `-exportPath`를 12MB짜리 작은 디스크로 | 아래의 다른 오류가 났다 |

`TMPDIR`을 외장 디스크로 돌리는 방법은 이 시험에서는 통하지 않았다. `uploadSymbols`를 끄는 것도 먼저 권하지는 않는다. 임시 공간이 얼마나 줄어드는지는 재지 않았고, 이렇게 만든 앱을 올리면 심볼이 함께 가지 않는다. 그때는 오류 보고서를 읽을 때 맥에 보관한 아카이브가 필요하다.

**결과를 저장할 디스크**가 부족했을 때는 이유가 바로 나왔다.

```
error: exportArchive “App.ipa” couldn’t be copied to “out” because there isn’t enough space.
```

이때는 `-exportPath`로 지정한 디스크를 비우거나 다른 곳을 지정한다.

## 공간이 넉넉한데도 나온다면

메시지는 "쓰지 못했다"까지만 알려 준다. 다른 이유일 수도 있으니 자세한 로그를 본다. 내보내기를 실행했을 때 나온 글에서 `xcdistributionlogs`로 끝나는 경로를 찾아, 아래 따옴표 안에 전체를 넣는다. Finder에서 그 로그의 위치가 열린다.

```bash
open -R "/var/folders/여기에-전체-경로.xcdistributionlogs"
```

폴더처럼 열리지 않으면 오른쪽 클릭하고 "패키지 내용 보기"를 누른다. 안에 있는 `IDEDistributionPipeline.log`에서 오류에 나온 `.symbols` 파일 이름을 찾아 앞뒤를 읽는다. 없으면 실패한 시각 근처의 `error`를 찾는다. 로그에는 팀 이름과 계정 정보가 들어 있을 수 있으니 그대로 인터넷에 올리지 않는다.

실패한 `error:` 줄에 인증서가 없다거나(`No signing certificate`) 맞는 프로파일을 찾지 못했다고 나오면 서명 설정을 확인한다. 로그에 `provisioning profile`이라는 말이 있다는 것만으로는 서명 문제라고 할 수 없다.

## 확인한 것과 못 한 것

시험은 2027년 1월 1일 macOS 26.5.2, Xcode 26.6에서 했다. 임시 폴더를 일부러 가득 채워 같은 오류를 다시 내 보지는 못했다. 공간 부족이 원인이라는 근거는 5월에 겪은 한 번이고, 그때의 로그 원본도 남아 있지 않다. 실패하는 순간 공간을 얼마나 쓰는지도 재지 않았다.

5월에는 아카이브(528MB)부터 다시 만들었다. 지금이라면 아카이브가 남아 있는지부터 봤을 것이다.

스크립트가 실패했는데 성공으로 보인다면 [tee를 붙이면 종료 코드가 0으로 나오는 문제](/errorsolution/bash-tee-exit-code-pipefail/)도 확인해 보자.

## 참고한 자료

- [Apple: Building your app to include debugging information](https://developer.apple.com/documentation/xcode/building-your-app-to-include-debugging-information)
- [Apple: Distributing your app for beta testing and releases](https://developer.apple.com/documentation/xcode/distributing-your-app-for-beta-testing-and-releases)
- [Apple: Mac의 저장 공간 확보하기](https://support.apple.com/en-us/102624)
- 터미널의 `xcodebuild -help`
