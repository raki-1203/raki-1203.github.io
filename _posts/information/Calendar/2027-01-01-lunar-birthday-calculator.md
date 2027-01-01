---
title: "음력 생일·제사 날짜 계산기: 앞으로 10년 음력 양력 변환"
excerpt: "음력 월과 일을 넣으면 앞으로 10번의 양력 날짜와 요일, 남은 날을 보여 주는 음력 생일 계산기. 윤달 생일과 음력 30일 제사 날짜도 찾을 수 있다."
categories:
  - Calendar
tags:
  - 음력
  - 음력 생일 계산기
  - 양력 변환
  - 음력 생일
  - 제사 날짜
  - 윤달
toc: false
---

음력 생일이나 제사 날짜를 고르면 **오늘부터 앞으로 10번의 양력 날짜**가 나온다. 한국 음력 기준이다.

<style>
.lunar-calc { margin: 1.5em 0 2em; padding: 1em; border: 1px solid #d5d9dd; border-radius: 8px; font-size: 1rem; }
.lunar-calc p { margin: 0; font-size: 1rem; }
.lunar-calc__fields { display: flex; gap: .75em; }
.lunar-calc__fields label { flex: 1; margin: 0; font-size: 1rem; font-weight: bold; }
.lunar-calc select { display: block; width: 100%; height: 48px; margin: .25em 0 0; padding: 0 .75em; border: 1px solid #8a9299; border-radius: 6px; font-size: 1.125rem; }
.lunar-calc .lunar-calc__leap { display: flex; align-items: center; gap: .5em; min-height: 48px; margin: .25em 0; font-size: 1rem; }
.lunar-calc__leap input { width: 22px; height: 22px; margin: 0; }
.lunar-calc button { width: 100%; min-height: 48px; border: 0; border-radius: 6px; background: #1f5f8b; color: #fff; font-size: 1.125rem; font-weight: bold; cursor: pointer; }
.lunar-calc button:focus-visible, .lunar-calc__leap input:focus-visible { outline: 3px solid #f0a500; outline-offset: 2px; }
.lunar-calc .lunar-calc__title { margin-top: 1.25em; font-size: 1.125rem; font-weight: bold; }
.lunar-calc .lunar-calc__notice { margin-top: .5em; padding: .6em .75em; border-radius: 6px; background: #fff6e0; font-size: .9375rem; }
.lunar-calc .lunar-calc__list { margin: .5em 0 0; padding: 0; list-style: none; }
.lunar-calc .lunar-calc__list li { margin: 0; padding: .75em 0; border-bottom: 1px solid #e5e8eb; }
.lunar-calc .lunar-calc__list li:last-child { border-bottom: 0; }
.lunar-calc .lunar-calc__date { display: flex; flex-wrap: wrap; align-items: center; gap: .1em .5em; font-size: 1.0625rem; }
.lunar-calc__left { margin-left: auto; color: #1f5f8b; white-space: nowrap; }
.lunar-calc .lunar-calc__missing { color: #a33a00; font-weight: bold; }
.lunar-calc .lunar-calc__sub { color: #5c6368; font-size: .9375rem; }
.lunar-calc .is-missing .lunar-calc__date { margin-top: .35em; }
.lunar-calc__badge { padding: .1em .5em; border-radius: 4px; background: #a33a00; color: #fff; font-size: .8125rem; }
</style>

<div class="lunar-calc" id="lunar-calc">
  <div class="lunar-calc__fields">
    <label>음력 월
      <select id="lunar-month" autocomplete="off">{% for m in (1..12) %}<option value="{{ m }}">{{ m }}월</option>{% endfor %}</select>
    </label>
    <label>음력 일
      <select id="lunar-day" autocomplete="off">{% for d in (1..30) %}<option value="{{ d }}">{{ d }}일</option>{% endfor %}</select>
    </label>
  </div>
  <label class="lunar-calc__leap"><input type="checkbox" id="lunar-leap" autocomplete="off"> 윤달에 태어났거나 돌아가셨다</label>
  <button type="button">양력 날짜 보기</button>
  <noscript><p class="lunar-calc__notice">계산하려면 브라우저에서 자바스크립트를 켜야 한다.</p></noscript>
  <div id="lunar-result" aria-live="polite"></div>
</div>

<script src="{{ '/assets/js/lunar-birthday-calculator.js' | relative_url }}" defer></script>

고른 날짜는 이 브라우저 안에서만 계산하고 어디에도 보내지 않는다.

## 쓰는 법

1. 음력 월과 일을 고른다. 양력 생일만 안다면 먼저 태어난 해의 음력 날짜를 찾아야 한다.
2. 윤달 날짜일 때만 윤달 칸을 켠다. 잘 모르겠으면 끈 채로 둔다.
3. «양력 날짜 보기»를 누른다. 날짜마다 요일과 남은 날이 함께 나온다.

2027년 날짜를 한눈에 보고 싶다면 [2027년 음력 양력 변환표](/calendar/lunar-2027-table/)가 편하다.

## 음력 30일이 없는 해

음력 한 달은 29일이거나 30일이고, 같은 달이라도 해마다 길이가 다르다. 예를 들어 음력 1월은 2026년에 30일까지 있지만 2027년에는 29일까지만 있다.

그래서 음력 30일 생일이나 제사는 날짜가 없는 해가 생긴다. 계산기는 그 해에 "없음"이라고 적고, 흔히 챙기는 **그달 마지막 날인 29일**을 «대체»로 보여 준다.

## 윤달 생일과 제사

윤달은 음력 날짜와 계절을 맞추려고 2~3년에 한 번 끼워 넣는 달이다. 어느 달 뒤에 들어갈지는 해마다 달라서, 같은 윤달이 다시 오기까지 10년이 넘게 걸리기도 한다.

- 그 윤달이 없는 해에는 "없음"이라고 적고, 이름이 같은 보통 달(평달)의 날짜를 «대체»로 보여 준다. 윤5월 15일이라면 5월 15일이다.
- 윤달 칸을 끄면 늘 평달로 계산한다. 2028년처럼 5월과 윤5월이 모두 있는 해에도 앞의 5월 날짜가 나온다.

대체 날짜는 정답이 아니다. 30일 대신 다음 달 1일에 챙기는 집도 있고, 제사를 전날 밤에 지내는 집도 있다. 가족이 정한 기준이 있으면 그 기준을 따르자.

## 1~2월 날짜가 전년도 음력인 이유

음력 새해는 양력 1월 1일이 아니라 **설날**에 시작한다. 설날은 양력 1월 하순이나 2월에 있으므로, 그 전까지는 아직 지난해 음력이다.

2027년 설날은 2월 7일이다. 그래서 2027년 1월 20일은 음력 2027년이 아니라 **음력 2026년 12월 13일**이다. 음력 11월이나 12월 생일이 이듬해 양력 1~2월로 나오는 것도 같은 이유다.

## 자료와 확인한 범위

- 날짜 표는 한국 음력을 따르는 공개 자료 [korean-lunar-calendar](https://github.com/usingsky/korean_lunar_calendar_js)(MIT 라이선스, © 2022 Jinil Lee)에서 가져왔다.
- 2026년 2월 17일(음력 1월 1일)부터 2050년 12월 31일까지 모든 달의 시작일, 길이, 윤달을 [한국천문연구원 음양력변환계산](https://astro.kasi.re.kr/kor/life/pageView/8) 결과와 대조했고 모두 같았다(2027년 1월 1일 확인).
- 천문연구원 변환기가 2050년까지만 지원해서 이 계산기도 거기까지만 계산한다.

## 해마다 다시 찾기 귀찮다면

음력 날짜를 한 번 등록하면 해마다 바뀌는 양력 날짜를 달력에 넣고 알려 주는 아이폰 앱 [루니칼](https://apps.apple.com/kr/app/lunical/id6758265561)도 있다. 이 글을 쓴 사람이 직접 만든 무료 앱이고, 앱 안에 광고가 나온다.
