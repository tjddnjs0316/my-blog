---
layout: post
title: "주소창은 그대로인데 다른 서블릿이 답했다 (forward와 redirect)"
date: 2026-10-22 21:00:00 +0900
categories: [Backend]
tags: [java, servlet, forward, redirect]
mermaid: true
---

서블릿으로 화면을 만드는 건 꽤 고된 일이다.

```java
PrintWriter out = resp.getWriter();
out.print("<h1>Servlet 의 응답 결과!</h1>");
```

[9월에는 HTML 파일에 바로 쓰던 태그]({% post_url 2026-09-01-html-basic-tags-practice %})를 이제 자바 문자열로 하나씩 이어 붙인다. 로그인도 처리하고 화면도 만들면 금방 읽을 수 없는 코드가 된다. 그래서 처리하는 서블릿과 화면 만드는 서블릿을 나누고, 중간에 일을 넘긴다. 10월 22일에 배운 건 그 넘기는 방법 두 가지다.

둘 다 결과 화면은 잘 나온다. 다른 점은 주소창과 서버 콘솔에 있었다.

## 브라우저는 모르는 일

로그인은 `/forward`로 요청했는데 환영 화면은 `/print` 서블릿이 만들었다. 주소창에는 계속 `/forward`라고 나온다.

```java
req.setAttribute("userId", id);
RequestDispatcher rd = req.getRequestDispatcher("/print");
rd.forward(req, resp);
```

```
[요청 된 URL] : /forward
사용자의 로그인 요청을 처리하는 서블릿 호출됨...
로그인 성공!!!
/print 서블릿 호출됨...
[/forward 최종 수행 시간] : 4ms
```

서블릿은 둘이 움직였는데 요청은 하나다. 서버 안에서 넘긴 일이라 브라우저는 알 방법이 없고, 그래서 주소도 안 바뀐다. `req`를 통째로 넘기니 `setAttribute()`로 담은 값도 같이 간다.

회원가입은 다르게 넘긴다.

```java
// 회원가입 처리...
resp.sendRedirect("/redirect");
```

이때 브라우저가 받은 응답에는 화면이 없다. `302`와 `Location: /redirect`, 즉 "저 주소로 다시 와"라는 말뿐이다. 브라우저가 그 말대로 새 요청을 보내니 콘솔에 요청이 두 번 찍히고 주소창도 바뀐다.

```mermaid
sequenceDiagram
    participant B as 브라우저
    participant A as 첫 서블릿
    participant C as 두 번째 서블릿
    Note over B,C: forward (요청 1번)
    B->>A: POST /forward
    A->>C: req, resp 전달
    C-->>B: 화면 (주소는 /forward)
    Note over B,C: redirect (요청 2번)
    B->>A: GET /otherservlet
    A-->>B: 302, /redirect로 가세요
    B->>C: GET /redirect
    C-->>B: 화면 (주소는 /redirect)
```

## 새로고침을 눌러 봤다

여기까지는 그렇구나 하고 넘어갈 수 있는데, 새로고침에서 차이가 커진다. 새로고침은 마지막 요청을 한 번 더 보내는 것이다.

forward 쪽은 마지막 요청이 `POST /forward`다. 같은 요청을 다시 보내니 콘솔에 "로그인 성공!!!"이 또 찍혔다. 로그인이라 다행이지 주문이었으면 두 번 주문된다. redirect 쪽은 마지막 요청이 완료 화면을 보여주는 GET이라, 화면만 다시 나오고 가입은 다시 되지 않는다.

그래서 데이터를 바꾼 다음에는 redirect를 쓴다. POST로 처리하고, redirect로 보내고, GET으로 보여준다. 앞 글자를 따서 PRG 패턴이라고 부르는데, 이 순서는 뒤에 스프링으로 [파일을 올릴 때]({% post_url 2026-10-30-spring-file-upload-thymeleaf %})도 그대로 쓴다.

## 링크를 누르면 회원이 생긴다

redirect 예제를 다시 보다가 걸리는 게 있었다. 회원가입인데 `a` 태그로 요청한다. 링크는 GET이다.

GET은 데이터를 바꾸지 않는 요청으로 약속되어 있어서, 브라우저나 검색 로봇이 링크를 미리 열어 보기도 한다. 누가 열어 보기만 해도 회원이 생기면 곤란하다. redirect를 보여주려고 단순하게 만든 예제겠지만, 진짜로 만든다면 `form`의 POST여야 한다. 전날 GET과 POST를 구분해 놓은 덕분에 눈에 들어왔다.

## 이름에 태그를 넣으면?

사흘 전에 [메뉴 이름에 SQL을 넣어 본 뒤로]({% post_url 2026-10-19-jdbc-preparedstatement %}) 입력 칸만 보면 이상한 걸 넣어 보고 싶어진다. 환영 화면은 아이디를 HTML에 그대로 붙이고 있었다. 아이디를 `<b>hi</b>`라고 넣었다.

```
<b>hi</b>님 환영합니다.
```

화면에 태그가 글자로 보이는 게 아니라 정말 굵은 글씨가 됐다. `script` 태그라면 남의 브라우저에서 코드가 실행된다. XSS라는 공격이다. SQL 인젝션과 원인이 같다. 입력받은 글자를 코드 사이에 그대로 끼워 넣었기 때문이다. `<`를 `&lt;`로 바꿔서 출력하면 글자로만 보인다.

에러 화면도 `web.xml`에 적어 두면 한 서블릿이 모아서 만든다. 어디서 404가 나든 `/showerrorpage`로 넘어간다. 이것도 서버 안에서 넘기는 거라 주소는 바뀌지 않는다.

redirect는 요청이 새로 시작되니 `req`에 담은 값이 사라진다. 그러면 이런 문제가 생긴다. 방금 로그인한 사람이 다음 화면으로 넘어갔을 때, 서버는 [그 사람을 어떻게 알아볼까]({% post_url 2026-10-23-servlet-cookie-session-filter %})?

## 더 학습하면 좋은 개념

- **멱등성**: 같은 요청을 여러 번 보내도 결과가 같은 성질이다. 중복 결제를 막는 설계의 기본이다.
- **303과 307**: redirect에도 종류가 있다. 다시 요청할 때 POST를 유지할지 GET으로 바꿀지가 다르다.
- **Flash 속성**: redirect를 한 다음 한 번만 쓸 값을 전달하는 스프링의 방법이다. "저장되었습니다" 메시지에 쓴다.

## 참고 자료

- [Jakarta Servlet 6.1 - RequestDispatcher](https://jakarta.ee/specifications/servlet/6.1/apidocs/jakarta.servlet/jakarta/servlet/RequestDispatcher.html)
- [Jakarta Servlet 6.1 - HttpServletResponse](https://jakarta.ee/specifications/servlet/6.1/apidocs/jakarta.servlet/jakarta/servlet/http/HttpServletResponse.html)
- [MDN - HTTP 리다이렉션](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Redirections)
- [MDN - 302 Found](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/302)
- [OWASP - XSS 방어](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html)
