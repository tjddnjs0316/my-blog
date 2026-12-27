---
layout: post
title: "세 번 불렀는데 init은 한 번만 나왔다 (서블릿 생명주기)"
date: 2026-10-21 21:00:00 +0900
categories: [Backend]
tags: [java, servlet, tomcat, http]
mermaid: true
---

[9월에 메서드를 배울 때]({% post_url 2026-09-30-java-method-call %}) "`main()`은 누가 부를까?"가 궁금했다. 답은 자바였다. 10월 21일에 배운 서블릿에는 그 `main`조차 없다. 톰캣이라는 프로그램이 먼저 켜져서 기다리다가, 브라우저가 요청을 보내면 맞는 서블릿을 찾아 불러 준다.

```mermaid
flowchart LR
    A[브라우저] -->|요청| B[톰캣] -->|주소로 찾기| C[서블릿]
    C -->|응답| B --> A
```

내가 부르지 않으니 언제 몇 번 불리는지도 알 수 없다. 그래서 수업 코드를 톰캣 11로 다시 띄우고 같은 주소를 세 번 불러 봤다.

## 한 번, 그리고 세 번

```
기본생성자 호출됨...
init() 호출됨... : 1
service() 호출됨... : 1
service() 호출됨... : 2
service() 호출됨... : 3
```

생성자와 `init()`은 첫 요청 때 한 번 나오고 끝이다. 그다음부터는 `service()`만 불린다. 서버를 내리면 `destroy()`가 한 번 나온다.

객체를 하나만 만들어 계속 쓴다. [싱글톤]({% post_url 2026-10-06-java-singleton-inheritance %})을 배울 때는 "모두 같은 객체를 가리킨다"는 그림이 안 그려졌는데, 숫자가 1, 2, 3으로 이어지는 걸 보니 확실히 보인다. 요청마다 새 객체였다면 계속 1이었을 것이다.

이 말은 다른 사람의 요청도 같은 객체로 들어온다는 뜻이다. 필드에 이름을 저장해 두면 내 이름과 다른 사람 이름이 섞일 수 있다. 요청마다 다른 값은 메서드 안의 변수에 담아야 한다.

## 주소는 맞는데 405

`/formdata`를 주소창에 치니 `405`가 나왔다. 주소를 틀렸으면 `404`여야 하는데 숫자가 다르다.

`service()`는 요청 방식을 보고 `doGet()`이나 `doPost()`로 나눠 준다. 이 서블릿에는 `doPost()`만 있다. 그런데 주소창에 직접 치거나 링크를 누르면 GET이다. 집은 맞게 찾아갔는데 문이 다른 쪽에 있는 셈이다.

[푸시가 거절됐을 때]({% post_url 2026-08-31-push-rejected-or-403 %}) `rejected`와 `403`이 완전히 다른 문제였던 것처럼, 여기서도 숫자를 읽으면 볼 곳이 정해진다. `404`면 `@WebServlet`의 주소, `405`면 `doGet`과 `doPost`, `500`이면 서버 콘솔이다.

## 두 달 만에 다시 만난 name

폼으로 보낸 값은 이렇게 꺼낸다.

```java
String name = req.getParameter("name");
int age = Integer.parseInt(req.getParameter("age"));
```

여기 적는 이름은 HTML의 `name` 속성이다. `id`가 아니다. 9월에 [폼을 만들 때]({% post_url 2026-09-02-html-form-css-selector %}) 성별 라디오의 `name`이 서로 달라 둘 다 선택됐었다. 그때는 화면에서만 보이는 문제였는데, 이제 그 이름으로 서버가 값을 찾는다. 이름이 틀리면 값이 `null`로 온다.

수업 주석에는 GET이 200자 정도까지라고 되어 있어서 찾아봤는데 HTTP 표준에는 그런 숫자가 없다. 브라우저와 서버마다 받을 수 있는 길이가 다를 뿐이다. 그래도 값이 주소에 그대로 보이니 비밀번호를 GET으로 보내면 안 된다. POST도 숨겨 줄 뿐 암호화해 주지는 않아서 HTTPS가 필요하다.

## 나이를 안 썼을 뿐인데 서버가 고장 났다

폼에서 나이 칸을 비우고 제출해 봤다. 화면에 500이 떴고 콘솔에는 이렇게 남았다.

```
java.lang.NumberFormatException: For input string: ""
```

`getParameter()`는 언제나 글자를 준다. 빈 글자를 숫자로 바꾸려다 터졌다. 500은 "서버가 잘못했다"는 뜻인데, 정작 한 일은 손님이 칸 하나를 비운 것뿐이다. 먼저 확인하도록 고쳐 봤다. (예시 코드)

```java
String ageParam = req.getParameter("age");
if (ageParam == null || ageParam.isEmpty()) {
    resp.sendError(400, "나이를 입력해주세요.");
    return;
}
int age = Integer.parseInt(ageParam);
```

이제 빈칸은 "요청이 잘못됐다"는 `400`이 된다. 뿌듯해서 `abc`도 넣어 봤더니 다시 500이다 ㅋㅋ `NumberFormatException`까지 잡아야 끝난다.

HTML에서 `type="number"`를 쓰면 되지 않을까 싶지만, 주소창에서 `?age=abc`로 고치면 폼은 거치지도 않는다. 화면의 검사는 친절이고, 진짜 검사는 서버가 해야 한다.

서블릿 하나가 요청을 받고 화면까지 만들었는데, 일이 늘어나면 다른 서블릿에게 넘기고 싶어진다. [넘기는 방법이 두 가지]({% post_url 2026-10-22-servlet-forward-redirect %})라는 게 다음 이야기다.

## 더 학습하면 좋은 개념

- **스레드 안전성**: 요청마다 스레드가 다르고 서블릿은 하나다. 필드를 쓰면 왜 위험한지 정확히 이해할 수 있다.
- **`loadOnStartup`**: 첫 요청이 아니라 서버가 켜질 때 미리 만들게 하는 설정이다. 첫 사용자가 느린 문제를 줄인다.
- **DispatcherServlet**: 스프링 MVC의 핵심인데 이것도 서블릿이다. 이날 배운 내용이 스프링에서 그대로 쓰인다.

## 참고 자료

- [Jakarta Servlet 6.1 - Servlet (생명주기)](https://jakarta.ee/specifications/servlet/6.1/apidocs/jakarta.servlet/jakarta/servlet/Servlet.html)
- [Jakarta Servlet 6.1 - HttpServlet](https://jakarta.ee/specifications/servlet/6.1/apidocs/jakarta.servlet/jakarta/servlet/http/HttpServlet.html)
- [Jakarta Servlet 6.1 명세](https://jakarta.ee/specifications/servlet/6.1/jakarta-servlet-spec-6.1.html)
- [MDN - HTTP 요청 메서드](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods)
