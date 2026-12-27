---
layout: post
title: "판매 중인 메뉴인데 상태가 4로 나왔다 (JDBC)"
date: 2026-10-15 21:00:00 +0900
categories: [Database]
tags: [java, jdbc, mysql, resultset]
mermaid: true
---

자바도 배웠고 SQL도 배웠으니 이제 둘을 붙이면 된다. JDBC를 쓰면 자바 코드에서 SQL을 실행하고 결과를 받아 올 수 있다. 붕어빵초밥이 자바 콘솔에 나오면 성공이다.

```java
Connection con = getConnection();
Statement stmt = con.createStatement();
ResultSet rset = stmt.executeQuery("SELECT * FROM TBL_MENU");

while (rset.next()) {
    System.out.println(rset.getString("MENU_NAME") + " 은/는 "
            + rset.getString("MENU_PRICE") + "원 입니다.");
}
```

메뉴는 잘 나왔다. 그런데 이어서 만든 코드에서 생마늘샐러드의 판매 상태가 이상했다. 데이터베이스에는 `Y`인데 자바는 `4`라고 한다.

## 윗줄을 복사했더니

결과를 자바 객체에 옮겨 담는 부분이다.

```java
menu.setMenuPrice(rset.getInt("MENU_PRICE"));
menu.setCategoryCode(rset.getInt("CATEGORY_CODE"));
menu.setOrderableStatus(rset.getString("CATEGORY_CODE").charAt(0));
```

마지막 줄이 윗줄과 같은 열을 읽고 있다. 판매 상태 자리에 카테고리 번호를 넣었고, 생마늘샐러드는 4번 카테고리다. `ORDERABLE_STATUS`로 바꾸니 `Y`가 나왔다.

[메서드를 배울 때]({% post_url 2026-09-30-java-method-call %}) 확인했듯 타입이 안 맞으면 컴파일러가 막아 준다. 그런데 열 이름은 자바에게 그냥 글자다. 게다가 `4`도 글자 하나라 `char` 자리에 딱 맞았다. 막아 줄 기회가 없었다.

이 줄은 며칠 뒤에 만든 다른 실습 파일에도 똑같이 들어 있다. 코드를 복사하면 실수도 같이 온다.

## 분명히 있는 직원인데 null

동명이인이 있는지 확인하고 직원 정보를 담는 코드도 있었다.

```java
while (rset.next()) {
    nameList.add(rset.getString("EMP_NAME"));
}
if (nameList.size() >= 2) {
    throw new IllegalArgumentException("동명이인 발생!!");
}
if (rset.next()) {
    employee = new EmployeeDTO();
    // ...
}
```

동명이인이면 예외를 던지는 것까지는 [배운 대로]({% post_url 2026-10-08-java-exception-file %}) 잘했다. 그런데 직원이 한 명이면 `employee = null`이 나온다.

`ResultSet`은 처음에 첫 행의 바로 앞을 가리키고, `next()`를 부를 때마다 한 줄씩 내려간다. 되돌아오지는 않는다.

```mermaid
flowchart LR
    A[처음: 첫 행 앞] -->|"next() true"| B[1행]
    B -->|"next() false"| C[끝]
    C -->|"next() false"| C
```

이름을 세느라 `while`로 끝까지 내려가 버렸으니, 아래의 `if (rset.next())`는 언제나 `false`다. 한 번 지나갈 때 필요한 걸 다 챙겨야 한다. (예시 코드)

```java
List<EmployeeDTO> employees = new ArrayList<>();
while (rset.next()) {
    EmployeeDTO employee = new EmployeeDTO();
    employee.setEmp_id(rset.getInt("EMP_ID"));
    employee.setEmp_name(rset.getString("EMP_NAME"));
    employees.add(employee);
}
```

목록에 담아 두면 크기로 동명이인을 확인하고, 한 명이면 그대로 꺼내 쓰면 된다.

## 잊어버린다고 닫히는 건 아니다

일주일 전 파일 입출력에서 `close()`를 빼먹었었다. 이번에는 `finally`까지 만들어 뒀다. 그런데 안을 보니 이렇다.

```java
} finally {
    // finally 블럭은 생성 된 자원을 해체하는 것에
    // 많이 사용이 된다.
    con = null;
}
```

"해체"한다고 적어 놓고 `null`을 넣었다. 이게 정말 닫히는지 궁금해서 연결을 10번 만들고 MySQL의 접속 수를 세어 봤다. (예시 코드)

| 상황 | MySQL에 연결된 수 |
|---|---|
| 시작 | 1 |
| 10번 연결하고 `con = null` | **11** |
| `close()` 호출 후 | 1 |

하나도 안 닫혔다. `null`을 넣으면 내 변수가 연결을 잊어버릴 뿐 데이터베이스는 계속 기다리고 있다. 받을 수 있는 연결 수는 정해져 있으니 이렇게 쌓이면 나중에는 아무도 접속하지 못한다. 다음 파일부터는 `close()`를 부르고 있었다. 닫을 때는 `ResultSet`, `Statement`, `Connection`처럼 연 순서의 반대로 닫는데, `try-with-resources`를 쓰면 그 순서까지 알아서 지켜 준다.

## 숨겨 놓고 바로 출력하기

처음에는 접속 정보를 코드에 적었고, 두 번째 파일부터는 `jdbc-config.properties`로 옮겼다. 비밀번호를 코드에서 빼내려는 것이다. 여기까지는 좋았는데 바로 다음 줄이 문제였다.

```java
prop.load(new FileReader(".../jdbc-config.properties"));
System.out.println("prop = " + prop);
```

```
prop = {password=****, driver=com.mysql.cj.jdbc.Driver, user=****, url=jdbc:mysql://...}
```

여기서는 값을 가렸지만 실제 콘솔에는 그대로 나온다. 잘 읽었나 확인하려고 찍은 줄이 숨긴 비밀번호를 다시 꺼내 놨다. [회원의 `toString()`]({% post_url 2026-10-01-java-string-array-class %})에 이어 두 번째다. 확인이 끝나면 지워야 하고, 설정 파일은 `.gitignore`에 넣어서 GitHub에도 안 올라가게 해야 한다.

## 열 줄짜리를 한 줄로

연결하고 닫는 코드는 기능마다 필요하고, 한 번에 열 줄이 넘는다. 더하기를 메서드로 묶었던 것처럼 `JDBCTemplate`이라는 클래스로 모았다. 이제 `getConnection()`과 `close(con)`이면 된다. 접속 정보가 바뀌어도 설정 파일 하나만 고친다.

네 가지 문제를 찾는 동안 에러 메시지는 하나도 안 나왔다. 그런데 아직 제일 위험한 걸 못 봤다. 메뉴 이름을 입력받아 SQL에 그대로 이어 붙이는 줄이 있었는데, [거기에 메뉴 이름이 아닌 걸 넣으면]({% post_url 2026-10-19-jdbc-preparedstatement %}) 어떻게 될까?

## 더 학습하면 좋은 개념

- **커넥션 풀**: 연결을 미리 만들어 두고 빌려 쓰는 방식이다. 연결을 만들고 닫는 비용을 줄여 준다.
- **환경 변수와 비밀 관리**: 비밀번호를 파일이 아니라 실행 환경에서 받는 방법이다. 배포할 때 꼭 필요하다.
- **ORM(JPA)**: 행을 객체로 옮기는 일을 대신해 준다. 열 이름을 직접 적다가 생기는 실수가 줄어든다.

## 참고 자료

- [Oracle Java Tutorials - JDBC 기본](https://docs.oracle.com/javase/tutorial/jdbc/basics/index.html)
- [Oracle Java Tutorials - 연결 만들기](https://docs.oracle.com/javase/tutorial/jdbc/basics/connecting.html)
- [Oracle Java Tutorials - SQL 실행하기](https://docs.oracle.com/javase/tutorial/jdbc/basics/processingsqlstatements.html)
- [Java 21 API - ResultSet](https://docs.oracle.com/en/java/javase/21/docs/api/java.sql/java/sql/ResultSet.html)
- [Java 21 API - Connection](https://docs.oracle.com/en/java/javase/21/docs/api/java.sql/java/sql/Connection.html)
