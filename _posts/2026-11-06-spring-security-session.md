---
layout: post
title: "로그인 버튼 뒤에서는 무슨 일이 일어날까? (Spring Security)"
date: 2026-11-06 21:00:00 +0900
categories: [스프링, 보안]
tags: [java, spring, spring-security, session, bcrypt]
mermaid: true
---

[서블릿으로 로그인을 만들 때]({% post_url 2026-10-23-servlet-cookie-session-filter %})는 세션을 만들고, 필터로 막고, 로그아웃하면 지우는 걸 전부 손으로 했다. 스프링 시큐리티를 쓰니 로그인 요청을 받는 컨트롤러가 아예 없다. `POST /auth/login`을 어디서 받는지 찾아봐도 내 코드에는 안 나온다. 시큐리티의 필터가 앞에서 가로챈다.

```mermaid
sequenceDiagram
    participant B as 브라우저
    participant F as 시큐리티 필터
    participant A as AuthService
    participant D as DB
    B->>F: POST /auth/login
    F->>A: loadUserByUsername(아이디)
    A->>D: 회원 조회
    D-->>A: 회원 정보
    A-->>F: AuthDetails
    F->>F: 잠긴 계정인지, 비밀번호가 맞는지 확인
    alt 성공
        F-->>B: 세션에 저장하고 / 로 이동
    else 실패
        F-->>B: /auth/fail 로 이동
    end
```

내가 하는 일은 회원을 찾아서 건네주는 것까지다. 이 정도로 맡겼으니 잘해 주겠지 싶어서, 계정을 두 개 만들고 믿어도 되는지 시험해 봤다.

## 한 곳만 된다더니

```java
session.maximumSessions(1).sessionRegistry(sessionRegistry);
```

한 계정은 한 군데에서만 쓰게 하는 설정이다. 브라우저 두 개로 같은 계정에 로그인했더니 둘 다 됐다. 관리자 화면의 접속자 수도 이상했다. 로그인한 사람은 두 명인데 3명이라고 나온다.

시큐리티는 "이미 로그인한 그 사람인가?"를 `AuthDetails` 객체로 비교한다. 로그인할 때마다 객체를 새로 만드니 같은 계정이어도 매번 처음 보는 사람이다. 클래스를 열어 보니 이런 주석이 있었다.

```java
// TODO equals(Object o) 오버라이딩 : userId(getUsername()) 가 같으면 같은 사용자
// TODO hashCode() 오버라이딩 : userId(getUsername()) 기준으로 생성
```

[똑같은 책을 `Set`에 두 번 넣었더니 2권이 됐던 일]({% post_url 2026-10-07-java-generic-list-set %})이 바로 떠올랐다. 그때도 `equals()`와 `hashCode()`를 만들어야 한다고 적어만 놓고 안 만들었다. 이번에는 채웠다. (예시 코드)

```java
@Override
public boolean equals(Object o) {
    if (this == o) return true;
    if (!(o instanceof AuthDetails other)) return false;
    return Objects.equals(getUsername(), other.getUsername());
}

@Override
public int hashCode() {
    return Objects.hash(getUsername());
}
```

두 번째 브라우저로 로그인하자 첫 번째에 세션 만료 안내가 떴고, 접속자 수도 2명이 됐다. 설정 한 줄은 맞았는데, 누가 같은 사람인지는 내가 알려 줘야 하는 일이었다. 한 달 전에 미룬 숙제가 로그인까지 따라온 셈이다.

## 통과한 적 없는 "통과"

일반 회원으로 `/method/admin`에 들어가니 이렇게 나왔다.

```
ADMIN 권한 확인 완료! (@PreAuthorize 통과)
```

일반 회원인데? 코드를 보니 `@PreAuthorize`가 안 붙어 있었다. 확인 완료라는 문구만 적혀 있고 확인은 아무도 안 한 것이다. 메서드에 권한을 걸려면 두 군데가 다 있어야 한다. (예시 코드)

```java
@EnableMethodSecurity          // SecurityConfig에
public class SecurityConfig { ... }

@PreAuthorize("hasAuthority('ADMIN')")   // 메서드에
@GetMapping("/method/admin")
```

이제 일반 회원은 403, 관리자는 200이다. 화면의 문구는 증거가 아니라는 걸 [연결 안 된 예외 버튼]({% post_url 2026-10-29-spring-exception-interceptor %})에서도 봤는데, 권한에서 이러면 훨씬 위험하다.

주소로 막는 규칙도 있다.

```java
auth.requestMatchers("/auth/login", "/user/signup", "/auth/fail", "/").permitAll();
auth.requestMatchers("/admin/*").hasAnyAuthority("ADMIN");
auth.requestMatchers("/user/*").hasAnyAuthority("USER", "ADMIN");
auth.anyRequest().authenticated();
```

위에서부터 보다가 처음 맞는 줄에서 끝난다. [`if`로 등급을 매길 때]({% post_url 2026-09-29-java-condition-loop %})와 똑같다. `/user/signup`을 여는 줄이 `/user/*`보다 아래에 있으면, 회원가입을 하려고 로그인을 해야 하는 이상한 사이트가 된다.

## 비밀번호는 또 콘솔에

가입한 뒤 DB를 보니 비밀번호가 `$2a$10$`로 시작하는 60자로 바뀌어 있었다. `BCrypt`는 되돌릴 수 없고, 같은 비밀번호도 매번 다르게 나온다. DB가 새어 나가도 원래 비밀번호는 바로 알 수 없다. 든든하다. 그리고 콘솔에는,

```
회원가입 시 화면에서 넘어오는 값 = SignupDTO(userId=u1, userName=kim, userPass=pw1, role=USER)
```

...있다. 이게 벌써 몇 번째인지 모르겠다. [AOP 때]({% post_url 2026-10-27-spring-aop %}) 배운 대로 `@ToString.Exclude`를 붙이거나 이 줄을 지워야 한다. 비밀번호 필드를 만들면 `Exclude`부터 붙이는 걸 순서로 정해 두는 게 낫겠다.

## 일부러 안 알려 주는 것

"존재하지 않는 아이디입니다."라는 안내를 만들어 뒀는데, 없는 아이디로 로그인해도 안 나온다. "아이디가 존재하지 않거나 비밀번호가 일치하지 않습니다."만 나온다. 또 어디 연결이 빠졌나 하고 찾아봤는데 이번엔 버그가 아니었다.

없는 아이디라고 알려 주면, 아이디를 하나씩 넣어 보면서 누가 가입했는지 알아낼 수 있다. 그래서 시큐리티가 두 경우를 일부러 똑같이 만든다. 친절한 안내가 늘 좋은 건 아니라는 걸 처음 알았다.

다섯 번 틀리면 계정이 잠기는 것도 확인했다. 여섯 번째부터는 맞는 비밀번호를 넣어도 못 들어간다. 그런데 푸는 기능이 없다. 남의 아이디로 일부러 다섯 번 틀리면 그 사람을 영영 막을 수 있다는 뜻이니, 시간이 지나면 풀리게 해야 한다.

가입 화면에서 관리자를 고를 수 있는 것도 테스트용이다. 화면에서 선택지만 지워도 요청에 `role=ADMIN`을 넣어 보내면 그만이라, 서버에서 무조건 `USER`로 저장해야 한다. `csrf.disable()`도 마찬가지로 실제 서비스에서는 켜 둬야 한다.

9월 말에 "부르질 않았는데 어떻게 나와요"를 적던 때부터 한 달 넘게 서버 쪽만 봤다. 화면은 9월의 [Flex와 Grid]({% post_url 2026-09-03-css-flex-grid-tailwind %}) 이후로 거의 그대로다. 다음 주제는 다시 브라우저, 이번에는 [자바스크립트]({% post_url 2026-11-17-javascript-basic %})다.

## 더 학습하면 좋은 개념

- **CSRF 토큰**: 우리 화면에서 보낸 요청이 맞는지 확인하는 값이다. `csrf.disable()`을 지우면 필요해진다.
- **JWT 인증**: 세션 대신 서명된 토큰으로 로그인 상태를 확인한다. 서버가 여러 대일 때 많이 비교하는 방법이다.
- **OAuth 2.0 로그인**: 구글이나 카카오 계정으로 로그인하는 방식이다. 비밀번호를 직접 보관하지 않아도 된다.

## 참고 자료

- [Spring Security - 구조](https://docs.spring.io/spring-security/reference/servlet/architecture.html)
- [Spring Security - 폼 로그인](https://docs.spring.io/spring-security/reference/servlet/authentication/passwords/form.html)
- [Spring Security - 세션 관리](https://docs.spring.io/spring-security/reference/servlet/authentication/session-management.html)
- [Spring Security - 메서드 보안](https://docs.spring.io/spring-security/reference/servlet/authorization/method-security.html)
- [Spring Security - 비밀번호 저장](https://docs.spring.io/spring-security/reference/features/authentication/password-storage.html)
- [Spring Security - CSRF](https://docs.spring.io/spring-security/reference/servlet/exploits/csrf.html)
