/*
 * 음력 생일·제사 날짜 계산기 (/calendar/lunar-birthday-calculator/)
 *
 * MONTHS 표는 korean-lunar-calendar 0.4.0 의 한국 음력 자료에서 2026~2050년을 옮긴 것이다.
 * https://github.com/usingsky/korean_lunar_calendar_js
 *
 * MIT License
 *
 * Copyright (c) 2022 Jinil Lee
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
(function () {
  'use strict';

  var DAY_MS = 86400000;
  var COUNT = 10;
  var FIRST_DAY = Date.UTC(2026, 1, 17) / DAY_MS; // 음력 2026년 1월 1일
  var LAST_DAY = Date.UTC(2050, 11, 31) / DAY_MS; // 한국천문연구원 변환기와 대조할 수 있는 마지막 날

  // [음력 연도, 윤달(없으면 0), 달 길이(0 = 29일, 1 = 30일). 윤달은 같은 달 바로 뒤에 온다]
  // 2050년은 11월까지만 있다. 12월은 양력 2051년이라 범위 밖이다.
  var MONTHS = [
    [2026, 0, '101001010111'],
    [2027, 0, '010100100111'],
    [2028, 5, '0110100100110'],
    [2029, 0, '110110010011'],
    [2030, 0, '010110101010'],
    [2031, 3, '1010101101010'],
    [2032, 0, '100101101101'],
    [2033, 11, '0100101011101'],
    [2034, 0, '010010101110'],
    [2035, 0, '101001001101'],
    [2036, 6, '1101001001101'],
    [2037, 0, '110100100101'],
    [2038, 0, '110101010010'],
    [2039, 5, '1101101010100'],
    [2040, 0, '101101101010'],
    [2041, 0, '100101101101'],
    [2042, 2, '0100101011011'],
    [2043, 0, '010010011011'],
    [2044, 7, '1010010010111'],
    [2045, 0, '101001001011'],
    [2046, 0, '101100100101'],
    [2047, 5, '1011010100101'],
    [2048, 0, '011011010100'],
    [2049, 0, '101011011010'],
    [2050, 3, '100101011011']
  ];

  // 연도마다 { year, plain: {월: 달}, leap: {월: 달} }, 달은 { start, length }
  var YEARS = (function () {
    var start = FIRST_DAY;
    return MONTHS.map(function (row) {
      var year = { year: row[0], plain: {}, leap: {} };
      var month = 0;
      var afterLeapMonth = false;
      row[2].split('').forEach(function (bit) {
        var isLeap = month === row[1] && month > 0 && !afterLeapMonth;
        if (isLeap) { afterLeapMonth = true; } else { month += 1; }
        var length = 29 + Number(bit);
        year[isLeap ? 'leap' : 'plain'][month] = { start: start, length: length };
        start += length;
      });
      return year;
    });
  })();

  // today: 1970-01-01부터 센 날수. 오늘을 포함해 앞으로 올 날짜를 최대 COUNT개 돌려준다.
  function upcoming(month, day, wantLeap, today) {
    var rows = [];
    for (var i = 0; i < YEARS.length && rows.length < COUNT; i++) {
      var year = YEARS[i];
      var noLeap = wantLeap && !year.leap[month];
      var found = wantLeap && !noLeap ? year.leap[month] : year.plain[month];
      if (!found) { break; }
      var usedDay = Math.min(day, found.length);
      var date = found.start + usedDay - 1;
      if (date > LAST_DAY) { break; }
      if (date < today) { continue; }
      rows.push({
        year: year.year,
        date: date,
        daysLeft: date - today,
        noLeap: noLeap,
        noDay: usedDay !== day,
        usedLeap: wantLeap && !noLeap,
        usedDay: usedDay
      });
    }
    return rows;
  }

  if (typeof module === 'object' && module.exports) {
    module.exports = upcoming;
    return;
  }

  var root = document.getElementById('lunar-calc');
  if (!root) { return; }

  function add(parent, tag, className, text) {
    var el = document.createElement(tag);
    if (className) { el.className = className; }
    if (text) { el.textContent = text; }
    parent.appendChild(el);
    return el;
  }

  function monthName(month, leap) {
    return (leap ? '윤' : '') + month + '월';
  }

  function solarText(dayNumber) {
    var d = new Date(dayNumber * DAY_MS);
    return d.getUTCFullYear() + '년 ' + (d.getUTCMonth() + 1) + '월 ' + d.getUTCDate() + '일 (' +
      '일월화수목금토'.charAt(d.getUTCDay()) + ')';
  }

  function missingReason(row, month) {
    if (row.noLeap) {
      return '이 해에는 윤' + month + '월이 없다.' +
        (row.noDay ? ' 평달 ' + month + '월도 29일까지다.' : '');
    }
    return '이 해 ' + monthName(month, row.usedLeap) + '은 29일까지다.';
  }

  function render(out, month, day, leap, rows) {
    out.textContent = '';
    var wanted = monthName(month, leap) + ' ' + day + '일';
    add(out, 'p', 'lunar-calc__title', '음력 ' + wanted + '의 양력 날짜');

    var missing = rows.filter(function (row) { return row.noLeap || row.noDay; }).length;
    if (missing) {
      add(out, 'p', 'lunar-calc__notice', rows.length + '번 가운데 ' + missing +
        '번은 그 해에 음력 ' + wanted + '이 없다. 흔히 챙기는 날짜를 «대체»로 적었다. 집안마다 기준이 다를 수 있다.');
    }

    var list = add(out, 'ol', 'lunar-calc__list');
    rows.forEach(function (row) {
      var isMissing = row.noLeap || row.noDay;
      var item = add(list, 'li', isMissing ? 'is-missing' : '');
      if (isMissing) {
        add(item, 'p', 'lunar-calc__missing', '음력 ' + row.year + '년 ' + wanted + ' 없음');
        add(item, 'p', 'lunar-calc__sub', missingReason(row, month));
      }
      var line = add(item, 'p', 'lunar-calc__date');
      if (isMissing) { add(line, 'span', 'lunar-calc__badge', '대체'); }
      add(line, 'strong', '', solarText(row.date));
      add(line, 'span', 'lunar-calc__left', row.daysLeft === 0 ? '오늘' : row.daysLeft.toLocaleString('ko-KR') + '일 남음');
      add(item, 'p', 'lunar-calc__sub', '음력 ' + row.year + '년 ' +
        (row.noLeap ? '평달 ' : '') + monthName(month, row.usedLeap) + ' ' + row.usedDay + '일');
    });

    if (rows.length < COUNT) {
      add(out, 'p', 'lunar-calc__notice', '이 계산기는 양력 2050년 12월 31일까지만 계산한다.');
    }
  }

  // 입력을 바꾸면 이전 날짜의 결과가 남아 헷갈리지 않게 지운다.
  root.addEventListener('change', function () {
    document.getElementById('lunar-result').textContent = '';
  });

  root.querySelector('button').addEventListener('click', function () {
    var month = Number(document.getElementById('lunar-month').value);
    var day = Number(document.getElementById('lunar-day').value);
    var leap = document.getElementById('lunar-leap').checked;
    var now = new Date();
    var today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / DAY_MS;
    render(document.getElementById('lunar-result'), month, day, leap, upcoming(month, day, leap, today));
  });
})();
