---
layout: post
title: "마늘 메뉴를 찾았는데 하나만 나왔다 (SELECT와 WHERE)"
date: 2026-10-12 21:00:00 +0900
categories: [Database]
tags: [mysql, sql, select, where, group-by]
mermaid: true
---

자바로 만든 [책과 몬스터]({% post_url 2026-10-08-java-exception-file %})는 프로그램을 끄면 사라졌다. 10월 12일부터는 꺼도 남아 있는 곳, 데이터베이스를 배웠다. 첫 연습 상대는 메뉴판이다. 열무김치라떼, 앙버터김치찜, 붕어빵초밥이 있는 식당인데 장사가 될지는 모르겠다 ㅋㅋ

그 메뉴판에서 "마늘이 들어간 메뉴"를 찾는 쿼리를 다시 실행했더니 하나만 나왔다. 메뉴 36개를 눈으로 훑어보니 마늘 메뉴는 세 개다.

## 틀린 게 아니라 다른 걸 물어봤다

```sql
select menu_name, menu_price
from tbl_menu
where menu_name like '생마늘%';
```

`%`는 "아무 글자나 몇 개든"이라는 뜻이다. 그러니 이 쿼리는 "마늘이 들어간 메뉴"가 아니라 "생마늘로 시작하는 메뉴"를 찾는다. 생마늘샐러드 하나가 나온 게 맞는 답이다. `'%마늘%'`로 바꾸니 코다리마늘빵과 흑마늘아메리카노까지 세 개가 나왔다.

[25살에게 학생 할인을 해 준 코드]({% post_url 2026-09-29-java-condition-loop %})와 비슷한 상황이다. 문법은 맞고 실행도 되는데 내가 하려던 말과 다르다. 자바에서 한 번 당하고 나니 SQL 결과도 주석에 적힌 요구사항과 하나씩 맞춰 보게 됐고, 그러다 두 개를 더 찾았다.

## 제일 비싼 메뉴가 빠진 TOP 5

비싼 순서로 5개를 뽑는 쿼리는 일단 에러부터 났다.

```
ERROR 1146 (42S02): Table 'menudb.tbl_menutbl_menu' doesn't exist
```

`from` 뒤에 테이블 이름이 두 번 붙어 있었다. 에러에 틀린 이름이 그대로 적혀 있으니 고치는 데 몇 초면 된다.

문제는 고친 다음이다. 5개가 예쁘게 나왔는데 맨 위가 22000원짜리 마라깐쇼한라봉이다. 메뉴판에는 35000원짜리 붕어빵초밥이 있다.

```sql
limit 1, 5   -- 마라깐쇼한라봉 22000부터
limit 0, 5   -- 붕어빵초밥 35000부터
```

번호가 0부터 시작해서 1은 두 번째 행이다. 자바 배열에서 배운 규칙이 여기도 똑같았다. 에러가 난 쿼리는 바로 고쳤는데, 에러 없이 1등만 쏙 빠진 쿼리는 메뉴판을 모르면 그대로 믿을 뻔했다.

## 따옴표가 또

계산한 값에 `연산결과`라는 이름을 붙이고 그 이름으로 정렬도 해 봤다.

```sql
select menu_code, menu_price, menu_code * menu_price as `연산결과`
from tbl_menu
order by `연산결과` desc;
```

여기서 백틱(`` ` ``)을 작은따옴표로 바꾸면 에러는 안 나는데 정렬이 안 된다. 첫 줄이 630000이어야 하는데 4500이 나왔다. 작은따옴표로 감싼 것은 열 이름이 아니라 그냥 글자다. 모든 행을 같은 글자로 줄 세우니 순서가 바뀔 리 없다.

나흘 전 자바의 `"map2 = + map2"`도, 8월의 커밋 메시지도 따옴표 안에 들어가서 글자가 돼 버린 경우였다. 언어가 바뀌어도 따옴표는 계속 나를 괴롭힌다.

## NULL은 같은지 물어볼 수 없다

`NULL`은 0이나 빈 글자가 아니라 값이 없다는 표시다. 상위 카테고리가 없는 행을 `ref_category_code = null`로 세니 0개, `is null`로 세니 3개였다. 없는 것과는 같은지 비교할 수가 없어서 `=`를 쓰면 언제나 0개다. 이것도 에러가 안 난다.

## 묶어서 세기

카테고리마다 메뉴가 몇 개인지 세고, 3개 이상인 것만 남기는 쿼리다.

```sql
select category_code, count(*) as 메뉴수
from tbl_menu
group by category_code
having count(*) >= 3;
```

조건이니까 `where`에 쓰고 싶어진다. 해 보면 `Invalid use of group function` 에러가 난다. SQL은 쓰는 순서와 처리되는 순서가 다르기 때문이다.

```mermaid
flowchart LR
    A[FROM] --> B[WHERE<br>행 고르기] --> C[GROUP BY<br>묶기] --> D[HAVING<br>묶음 고르기] --> E[SELECT] --> F[ORDER BY] --> G[LIMIT]
```

`WHERE` 차례에는 아직 묶기 전이라 셀 게 없다. 위에서 아래로 읽는 자바에 익숙해진 참이라 이 그림이 있어야 이해가 됐다.

비슷하게 `select name, count(*) from users;`도 막힌다. 개수는 한 줄인데 이름은 여러 개라 누구 이름을 넣을지 정할 수가 없다. 데이터베이스가 대충 하나 골라 주지 않고 에러를 내 주는 게 오히려 고맙다.

여기까지는 테이블 하나에서 꺼내기만 했다. 다음 날은 [테이블 여러 개를 합치고, 값을 바꾸기 시작했다]({% post_url 2026-10-13-sql-join-transaction %}). 꺼내다 틀리면 다시 꺼내면 되지만, 바꾸다 틀리면 돈이 사라진다.

## 더 학습하면 좋은 개념

- **커서 기반 페이징**: `limit`의 앞 숫자가 커지면 건너뛸 행도 많아져 느려진다. 마지막으로 본 번호부터 찾는 방법으로 해결한다.
- **윈도우 함수**: `group by`처럼 묶어서 계산하지만 행을 줄이지 않는다. "카테고리별 가격 순위"를 구할 수 있다.
- **전문 검색(Full-Text)**: `%마늘%`은 앞이 정해지지 않아서 인덱스로 빨리 찾기 어렵다. 검색 기능을 만들 때 필요하다.

## 참고 자료

- [MySQL 공식 문서 - SELECT](https://dev.mysql.com/doc/refman/8.0/en/select.html)
- [MySQL 공식 문서 - 패턴 매칭](https://dev.mysql.com/doc/refman/8.0/en/pattern-matching.html)
- [MySQL 공식 문서 - NULL 다루기](https://dev.mysql.com/doc/refman/8.0/en/working-with-null.html)
- [MySQL 공식 문서 - GROUP BY 처리](https://dev.mysql.com/doc/refman/8.0/en/group-by-handling.html)
