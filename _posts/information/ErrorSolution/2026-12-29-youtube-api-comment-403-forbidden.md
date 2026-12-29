---
title: "유튜브 API 댓글 403 forbidden 해결 — 권한이 맞는데도 안 되면 예약 영상인지 확인"
excerpt: "commentThreads.insert가 403 insufficient permissions로 실패할 때, 권한이 아니라 영상이 비공개(예약)라서일 수 있다. reason 값별로 먼저 볼 것과 공개된 뒤 댓글을 다는 코드를 정리했다."

categories:
  - ErrorSolution
tags:
  - YouTube Data API
  - 유튜브 API
  - commentThreads
  - "403"
  - forbidden
  - 예약 공개
  - Python
  - 오류
  - 해결방법
---

# 유튜브 API 댓글 403 forbidden 해결

```
403 forbidden
The comment thread couldn't be created due to insufficient permissions.
```

(문구는 공식 문서의 표현이다. 실제 화면에서는 조금 다를 수 있다.)

영상 업로드는 됐는데 바로 이어서 댓글을 달 때만 이 오류가 난다면, **영상이 비공개 상태인지부터 확인한다.** 예약 공개로 올린 영상도 공개 시각 전까지는 비공개다.

유튜브는 비공개 영상에 댓글을 허용하지 않는다. [유튜브 고객센터](https://support.google.com/youtube/answer/157177?hl=ko)에 이렇게 적혀 있다.

> 비공개 동영상에는 댓글을 남길 수 없습니다.

해결 방법은 둘 중 하나다.

- 예약이 꼭 필요하면 **공개된 뒤에** 댓글을 단다. 코드는 아래에 있다.
- 예약이 필요 없으면 처음부터 공개로 올리고 댓글을 단다.

어느 쪽이든 **댓글이 실패했다고 영상을 자동으로 지우거나 다시 올리게 만들지는 말자.** 나는 그렇게 해 뒀다가 완성된 영상 여섯 개를 잃었다.

## 왜 예약 영상이 비공개인가

API로 예약 공개를 하려면 `publishAt`에 시각을 넣는다. 그런데 [공식 문서](https://developers.google.com/youtube/v3/docs/videos)를 보면 이 값은 `privacyStatus`가 `private`이고 한 번도 공개된 적 없는 영상에만 넣을 수 있다.

```python
status = {
    "privacyStatus": "private",
    "publishAt": "2030-01-05T09:00:00+00:00",  # 한국 시각 18시
}
```

시각은 반드시 앞으로 올 시각으로 바꿔 넣는다. 지난 시각을 넣으면 영상이 **바로 공개된다.** 끝의 `+00:00`은 세계 표준시라서 한국 시각보다 9시간 늦다.

예약은 곧 "정한 시각까지 비공개"라는 뜻이다. 그래서 업로드 직후의 댓글 요청은 막힌다.

헷갈리는 이유는 오류 문구다. "권한이 부족하다"고만 하고 영상이 비공개라는 말은 없다. [API 오류 문서](https://developers.google.com/youtube/data/reference/rest/v3/errors)의 설명도 요청 인증이 제대로 안 됐을 수 있다는 정도다.

## 내 경우: 같은 내용을 공개로 올리니 됐다

개인 프로젝트로 쇼츠를 자동으로 올리는 프로그램을 만들었다. 영상을 올리고 바로 첫 댓글을 다는 구조인데, 2026년 7월 2일부터 16일 사이에 예약 공개로 올린 영상에서 이 오류가 여섯 번 났다.

원인을 좁혀 준 건 그중 한 영상이다. 예약 공개로 올렸을 때는 403이 났고, 다음 실행 때 같은 내용을 공개로 다시 올리니 정상으로 발행됐다. 내용도 로그인 토큰도 같아서 비공개 상태를 원인으로 봤다. 고객센터의 설명과도 맞는다.

당시 응답 원문은 남아 있지 않아서, 이 내용은 그때 코드를 고치며 남긴 기록을 따랐다.

영상 여섯 개를 잃은 건 댓글이 실패하면 방금 올린 영상을 지우도록 만들어 둔 탓이다. 나는 예약 공개를 없애고, 올릴 시간이 되면 바로 공개로 올리게 바꿨다. 다만 이것만으로는 다른 이유로 댓글이 실패할 때 영상이 지워지는 문제까지 막지 못한다. 업로드가 끝나면 영상 ID부터 저장하고, 댓글 실패는 따로 기록하는 편이 안전하다.

## reason별로 먼저 볼 것

아래 코드에서 `service`는 구글 로그인(OAuth)을 마친 유튜브 API 연결 객체, `request`는 `execute()`를 붙이기 전의 댓글 요청이다. 처음 실행하는 자리를 이렇게 감싼다.

```python
from googleapiclient.errors import HttpError

try:
    request.execute()
except HttpError as error:
    print(error.resp.status, error.error_details)
    print(error.content)  # 위 줄에 reason이 없으면 여기서 찾는다
    raise
```

출력에서 `reason`을 찾아 아래 표와 비교한다. 표는 원인을 확정해 주는 것이 아니라 무엇부터 볼지 알려 준다.

| 코드 | reason | 먼저 볼 것 |
|---|---|---|
| 403 | `forbidden` | 영상이 비공개나 예약 상태인지. 아니라면 인증한 계정과 권한 |
| 403 | `insufficientPermissions` | 토큰의 권한 범위(scope) |
| 403 | `ineligibleAccount` | 유튜브 계정과 구글 계정의 연결 |
| 400 | `mfkWrite` | 아동용으로 지정된 영상인지 |

댓글을 다는 데 필요한 권한은 `https://www.googleapis.com/auth/youtube.force-ssl`이다. 업로드 권한인 `youtube.upload`만 받아 둔 토큰이라면 업로드는 되고 댓글은 안 된다. 이때는 코드에 권한을 추가하고, 다시 로그인해 동의한 뒤 새로 받은 토큰을 써야 한다. 프로그램이 예전 토큰 파일을 계속 읽고 있지 않은지도 확인한다.

## 영상이 비공개인지 확인하기

```python
items = service.videos().list(part="status", id="영상ID").execute()["items"]
if items:
    print(items[0]["status"])
else:
    print("영상을 찾지 못함: 영상 ID와 로그인한 계정을 확인")
```

`privacyStatus`가 `private`이면 지금은 댓글을 달 수 없다. 비공개 영상은 다른 계정이나 API 키만으로 조회하면 찾지 못할 수 있으니, 영상을 올린 계정으로 로그인한 `service`를 쓴다.

## 공개된 뒤에 댓글 달기

업로드할 때 댓글을 달지 말고, 영상 ID와 댓글 내용을 저장해 둔다. 그리고 아래 함수를 공개 시각 이후에 부른다.

```python
def comment_if_ready(service, video_id, text):
    """댓글을 달면 True, 아직 비공개면 False. 조회나 등록이 실패하면 예외가 난다."""
    items = service.videos().list(part="status", id=video_id).execute()["items"]
    if not items:
        raise ValueError(f"영상을 찾지 못함: {video_id}")
    if items[0]["status"]["privacyStatus"] == "private":
        return False  # 예약 영상도 공개 전에는 private이다. 다음 실행 때 다시 본다.

    service.commentThreads().insert(
        part="snippet",
        body={
            "snippet": {
                "videoId": video_id,
                "topLevelComment": {"snippet": {"textOriginal": text}},
            }
        },
    ).execute()
    return True
```

`True`가 나오면 바로 저장한 목록에서 뺀다. 이 함수는 부를 때마다 새 댓글을 달기 때문에, 그러지 않으면 같은 댓글이 또 달린다. 댓글은 달렸는데 응답을 받기 전에 연결이 끊길 수도 있다. 결과가 불확실하면 영상에서 댓글을 먼저 확인하고 다시 실행한다. 같은 영상을 두 프로그램이 동시에 처리하지 않게 하는 것도 필요하다.

이 함수는 실제 유튜브가 아니라 가짜 응답으로 시험했다(google-api-python-client 2.204.1). 비공개, 공개, 일부 공개, 영상 없음, 403 응답까지 예상대로 움직였다. 나는 예약을 없애는 쪽을 골랐기 때문에, 이 방식을 실제 채널에서 오래 돌려 본 것은 아니다.

## 일부 공개로 올리면 안 되나?

고객센터 설명으로는 일부 공개 영상에는 댓글을 달 수 있다. 검색에 드러나지만 않으면 되는 영상이라면 쓸 만하다. 단, 링크를 받은 사람은 누구나 보고 다시 공유할 수 있다.

다만 일부 공개는 예약이 아니다. 정한 시각에 저절로 공개되지 않으니, 공개로 바꾸는 요청을 직접 보내야 한다. 일부 공개로 올려 댓글을 단 뒤 다시 예약으로 돌리는 방법은 시험해 보지 않았다.

## 참고한 자료

- [동영상 공개 범위 설정 변경 (유튜브 고객센터)](https://support.google.com/youtube/answer/157177?hl=ko)
- [videos 리소스 (YouTube Data API)](https://developers.google.com/youtube/v3/docs/videos)
- [commentThreads.insert (YouTube Data API)](https://developers.google.com/youtube/v3/docs/commentThreads/insert)
- [오류 목록 (YouTube Data API)](https://developers.google.com/youtube/data/reference/rest/v3/errors)
