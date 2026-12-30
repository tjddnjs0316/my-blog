---
layout: post
title: "로그아웃하고 새로고침했더니 500 에러 (쿠키, 세션, 필터)"
date: 2026-10-23 21:00:00 +0900
categories: [서블릿, 보안]
tags: [java, servlet, cookie, session, filter]
mermaid: true
---

HTTP는 요청 하나가 끝나면 상대를 잊어버린다. 방금 로그인한 사람도 다음 화면에서는 처음 보는 사람이다. 그래서 기억을 맡겨 둘 곳이 필요한데, 브라우저에 맡기면 쿠키, 서버에 맡기면 세션이다.

세션도 쿠키를 쓴다. 서버는 `JSESSIONID`라는 번호만 쿠키로 주고 진짜 정보는 자기가 갖고 있는다. 옷 보관소의 번호표 같은 것이다. 쿠키는 사용자가 볼 수도 고칠 수도 있으니 로그인 정보는 세션에 둔다.

10월 23일 수업 코드를 다시 띄우고, [전날 새로고침에서 재미를 봤으니]({% post_url 2026-10-22-servlet-forward-redirect %}) 이번에도 로그인, 로그아웃, 새로고침까지 눌러 봤다. 500 에러가 났다. 로그아웃을 이미 했는데 말이다.

## 로그아웃했는데 왜 세션이 있지?

```
java.lang.NullPointerException: Cannot invoke "Object.toString()"
because the return value of "HttpSession.getAttribute(String)" is null
```

```java
HttpSession session = req.getSession(false);
if (session != null) {
    loggedInUser = session.getAttribute("loggedInUser").toString();
    pwd = session.getAttribute("userPwd").toString();
}
```

세션이 있으면 로그인한 사람이라고 보는 코드다. 로그아웃하면 세션을 없애니까 맞는 말 같다. 실제로 로그아웃 직후 첫 화면은 "로그인 안됨!!"으로 잘 나온다. 두 번째에만 터진다.

그 사이에 누가 세션을 만들었다는 뜻인데, 범인은 결과를 보여주는 JSP였다. JSP는 기본 설정에서 세션이 없으면 새로 만든다.

```mermaid
sequenceDiagram
    participant B as 브라우저
    participant S as SessionServlet
    participant J as session-result.jsp
    B->>S: 로그아웃 후 첫 요청 (세션 없음)
    S->>J: forward
    J-->>B: 화면 + 새 세션 번호
    B->>S: 새로고침 (빈 세션 있음)
    S-->>B: null.toString() → 500
```

로그인한 적 없는 사람이 `/session`을 두 번 열어도, 30초가 지나 세션이 만료돼도 똑같이 터졌다. 번호표가 있다고 맡긴 옷이 있는 건 아니었다. 세션 안에 `loggedInUser`가 있는지를 봐야 한다.

```java
loggedInUser = (String) session.getAttribute("loggedInUser");
pwd = (String) session.getAttribute("userPwd");
```

`null.toString()`은 터지지만 `(String) null`은 그냥 `null`이다. 재밌는 건 같은 파일의 `doPost()`에 이미 "메서드로 형변환하는 것보다 캐스트 연산자가 안정적"이라는 주석과 함께 고친 코드가 있었다는 점이다. `doGet()`만 안 고쳤다. [이틀 만에 baseurl을 또 틀렸을 때]({% post_url 2026-09-01-html-basic-tags-practice %})처럼, 한 군데를 고쳤으면 같은 코드가 또 있는지 찾아봐야 한다.

## 한 박자 늦는 쿠키

쿠키 쪽도 이상했다. `choco`를 저장했더니 화면에는 "없음!"이 나오고, 이어서 `vanilla`를 저장하니 `choco`가 나왔다.

```java
Cookie cookie = new Cookie("userValue", cookieValue);
cookie.setMaxAge(60 * 60);
resp.addCookie(cookie);

doGet(req, resp);   // 여기서 req.getCookies()로 읽는다
```

`addCookie()`는 나가는 응답에 쿠키를 담고, `getCookies()`는 들어온 요청의 쿠키를 읽는다. 브라우저는 새 쿠키를 아직 받지도 못했으니 항상 하나 전의 값이 나온다. `doGet()`을 부르는 대신 `resp.sendRedirect("/cookie")`로 바꾸니 바로 `choco`가 나왔다. (예시 코드) 전날 배운 "요청이 한 번이냐, 두 번이냐"가 하루 만에 쓸모가 생겼다.

띄어쓰기가 있는 `hello world`를 넣으면 이런 예외가 나고 500이 뜬다.

```
java.lang.IllegalArgumentException: 쿠키 값에 유효하지 않은 문자 [32]이(가) 있습니다.
```

32번 문자가 띄어쓰기다. 넣을 때 `URLEncoder.encode()`, 꺼낼 때 `URLDecoder.decode()`를 거치니 `홍 길동`도 들어갔다.

## 문 앞에서 검사하기

로그인해야 볼 수 있는 페이지마다 확인 코드를 넣으면 똑같은 코드가 계속 늘어난다. 필터는 서블릿에 도착하기 전에 요청을 붙잡는다.

```java
@WebFilter("/auth/*")
public class LoginFilter implements Filter {
    // ...
    if (session == null || session.getAttribute("loggedInUser") == null) {
        resp.sendRedirect("/h_cookie_session/cookie_session.html");
    } else {
        chain.doFilter(req, resp);
    }
}
```

`chain.doFilter()`를 불러야 다음으로 넘어가고, 안 부르면 거기서 끝난다. 여기서는 세션과 `loggedInUser`를 둘 다 확인해서 아까 같은 문제도 없다.

그런데 로그인하고 `/auth`에 들어가도 500이 났다. 필터는 통과했는데 도착한 JSP에 `String user = session.getAttribute("loggedInUser");`가 있었다. `Object`를 `String`에 넣으려면 `(String)`이 필요하다. 자바 파일이었으면 컴파일러가 실행도 하기 전에 알려 줬을 텐데, JSP는 처음 열 때 컴파일된다. 페이지를 직접 열어 보기 전에는 아무도 말해 주지 않는다.

걸린 시간을 재는 `PerformanceFilter`에도 구멍이 있었다. 서블릿에서 예외가 나면 뒤쪽 코드가 실행되지 않아서, 하필 문제가 생긴 요청의 기록만 빠진다. `finally`로 감싸니 에러 난 요청도 기록됐다. (예시 코드)

```java
try {
    chain.doFilter(request, response);
} finally {
    long endTime = System.currentTimeMillis();
    System.out.println("[" + req.getRequestURI() + " 최종 수행 시간] : " + (endTime - startTime) + "ms");
}
```

하나 더 적어 두면, 수업 코드는 동작을 보여주려고 비밀번호도 세션에 넣고 화면에 출력한다. 진짜 서비스라면 로그인할 때 한 번 비교하고 버려야 한다.

## 서블릿까지 와서

여기까지 오면 웹 서비스에 필요한 건 다 직접 만들어 본 셈이다. 요청 받기, 화면 넘기기, 로그인 기억하기, 문 앞에서 막기. 대신 손이 정말 많이 간다. 객체도 전부 내가 `new` 해서 이어 줘야 한다. 다음 주에 배우는 [스프링]({% post_url 2026-10-26-spring-ioc-di %})은 그 `new`부터 가져간다. 이날의 `LoginFilter`도 11월에 [시큐리티]({% post_url 2026-11-06-spring-security-session %})라는 이름으로 다시 만난다.

## 더 학습하면 좋은 개념

- **쿠키 보안 속성(`HttpOnly`, `Secure`, `SameSite`)**: 세션 번호를 훔치면 그 사람인 척할 수 있다. 그걸 막아 주는 설정이다.
- **세션 고정 공격**: 로그인할 때 세션 번호를 새로 바꿔야 하는 이유다. `changeSessionId()`로 할 수 있다.
- **JWT**: 정보를 서버가 아니라 서명된 토큰에 담는 방식이다. 세션과 비교하면 장단점이 분명해진다.

## 참고 자료

- [Jakarta Servlet 6.1 - HttpSession](https://jakarta.ee/specifications/servlet/6.1/apidocs/jakarta.servlet/jakarta/servlet/http/HttpSession.html)
- [Jakarta Servlet 6.1 - Cookie](https://jakarta.ee/specifications/servlet/6.1/apidocs/jakarta.servlet/jakarta/servlet/http/Cookie.html)
- [Jakarta Servlet 6.1 - Filter](https://jakarta.ee/specifications/servlet/6.1/apidocs/jakarta.servlet/jakarta/servlet/Filter.html)
- [MDN - HTTP 쿠키 사용하기](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Cookies)
- [OWASP - 세션 관리](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)
