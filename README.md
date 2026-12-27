<div align="center">

<img src="assets/img/avatar.jpg" alt="성원" width="120" />

# 성원's BLOG

### 개발 초보의 폭풍 성장기

**기술 스택 칸에 "아직 없어요 ㅠ"라고 적고 시작했다.** 부트캠프에서 배우고 틀린 것들을 날짜대로 적어 갑니다.

[![Build and Deploy](https://github.com/tjddnjs0316/my-blog/actions/workflows/pages-deploy.yml/badge.svg)](https://github.com/tjddnjs0316/my-blog/actions/workflows/pages-deploy.yml)
![Jekyll](https://img.shields.io/badge/Jekyll-Chirpy_7.6-CC0000?logo=jekyll&logoColor=white)
![Ruby](https://img.shields.io/badge/Ruby-3.4-CC342D?logo=ruby&logoColor=white)
![GitHub Pages](https://img.shields.io/badge/GitHub_Pages-배포-222222?logo=githubpages&logoColor=white)
![Posts](https://img.shields.io/badge/글-48편-1f6feb)

[📝 블로그 바로 가기](https://tjddnjs0316.github.io/my-blog/) · [전체 글](https://tjddnjs0316.github.io/my-blog/archives/) · [첫 글부터 읽기](https://tjddnjs0316.github.io/my-blog/posts/sourcetree-vs-git-commands/)

<br/>

<img src="docs/screenshots/home.jpg" alt="블로그 첫 화면" width="900" />

</div>

---

## 이 블로그는

6개월 부트캠프에서 배운 내용을 **그날그날 직접 겪은 문제**를 중심으로 정리하는 학습 블로그입니다.

"JPA란 무엇인가" 같은 개념 정리 대신, **"SQL을 안 썼는데 저장이 됐다"** 처럼 수업 중에 실제로 막히고 놀랐던 순간을 제목으로 삼습니다. 왜 그런 일이 일어났는지 따라가다 보면 개념이 자연스럽게 따라오도록 썼어요.

```mermaid
flowchart LR
    A["🏫 수업<br/>오늘 배운 것"] --> B["❓ 막힌 순간<br/>에러 · 이상한 결과"]
    B --> C["🔍 원인 찾기<br/>공식 문서 · 직접 실험"]
    C --> D["✍️ 글로 정리<br/>STAR 구조 · 코드 · 표"]
    D --> E["🚀 push<br/>자동 빌드 · 배포"]
    E -. 다음 수업 .-> A
```

## 한눈에 보기

<div align="center">

| 📝 글 | 📅 기간 | 📚 장 | 🗂️ 카테고리 |
| :---: | :---: | :---: | :---: |
| **48편** | **2026.08.28 ~ 12.24** | **6장** | **6개** |

| Backend | Frontend | Java | Database | Git | AI |
| :---: | :---: | :---: | :---: | :---: | :---: |
| 19편 | 12편 | 7편 | 4편 | 4편 | 2편 |

</div>

## 차례

블로그 첫 화면의 차례와 같습니다. 장을 펼치면 글 목록이 나와요.

| | 장 | 기간 | 글 | 무엇을 배웠나 |
| :---: | --- | :---: | :---: | --- |
| 🌱 | **1장 · Git과 첫 화면** | 8/28 ~ 9/8 | 9편 | Git 명령어, HTML · CSS, AI로 기획하기 |
| ☕ | **2장 · 자바** | 9/29 ~ 10/8 | 7편 | 조건문부터 객체지향, 컬렉션, 예외까지 |
| 🗄️ | **3장 · DB와 서블릿** | 10/12 ~ 10/23 | 7편 | SQL, 트랜잭션, JDBC, 서블릿, 세션 |
| 🌿 | **4장 · 스프링** | 10/26 ~ 11/6 | 9편 | IoC · DI, AOP, Spring MVC, JPA, Security |
| ⚛️ | **5장 · 자바스크립트와 리액트** | 11/17 ~ 12/1 | 9편 | JS 기초, DOM, 비동기, React, TypeScript, Next.js |
| 📈 | **6장 · 서버 운영** | 12/15 ~ 12/24 | 7편 | REST API, 이벤트, 비동기, 캐시, 모니터링 |

<details>
<summary><b>🌱 1장 · Git과 첫 화면</b> <sub>(9편)</sub></summary>
<br/>

- `8/28` [버튼으로는 되는데 명령어는 왜 헷갈릴까? (Sourcetree와 Git)](https://tjddnjs0316.github.io/my-blog/posts/sourcetree-vs-git-commands/)
- `8/31` [머지 충돌, 처음으로 당황한 날](https://tjddnjs0316.github.io/my-blog/posts/first-merge-conflict/)
- `8/31` [브랜치, 마음대로 만들면 안 되는 이유](https://tjddnjs0316.github.io/my-blog/posts/git-branch-strategy/)
- `8/31` [push가 거절됐다, 충돌일까 403일까?](https://tjddnjs0316.github.io/my-blog/posts/push-rejected-or-403/)
- `9/1` [HTML 태그로 자기소개서 만들어보기](https://tjddnjs0316.github.io/my-blog/posts/html-basic-tags-practice/)
- `9/2` [분명히 색을 줬는데 왜 안 바뀔까? (CSS 선택자)](https://tjddnjs0316.github.io/my-blog/posts/html-form-css-selector/)
- `9/3` [카드 3장이 왜 한 줄에 안 들어갈까? (Flex와 Grid)](https://tjddnjs0316.github.io/my-blog/posts/css-flex-grid-tailwind/)
- `9/4` [AI가 뽑아준 색상표, 진짜 그 사이트 색일까?](https://tjddnjs0316.github.io/my-blog/posts/ai-design-clone/)
- `9/8` [문서 세 개를 거쳤더니 '30분'의 뜻이 바뀌었다 (AI로 기획하기)](https://tjddnjs0316.github.io/my-blog/posts/ai-product-planning/)

</details>

<details>
<summary><b>☕ 2장 · 자바</b> <sub>(7편)</sub></summary>
<br/>

- `9/29` [조건만 뒤집었더니 25살이 학생 할인을 받았다 (조건문과 반복문)](https://tjddnjs0316.github.io/my-blog/posts/java-condition-loop/)
- `9/30` [부르질 않았는데 어떻게 나와요? (메서드)](https://tjddnjs0316.github.io/my-blog/posts/java-method-call/)
- `10/1` [둘 다 java인데 왜 false일까? (String과 클래스)](https://tjddnjs0316.github.io/my-blog/posts/java-string-array-class/)
- `10/6` [하나만 만들기로 했는데 두 개가 만들어졌다 (싱글톤과 상속)](https://tjddnjs0316.github.io/my-blog/posts/java-singleton-inheritance/)
- `10/7` [피카츄 체력이 -200이 됐다 (캡슐화와 추상화)](https://tjddnjs0316.github.io/my-blog/posts/java-encapsulation/)
- `10/7` [가격순으로 정렬한다더니 홍길동전이 먼저 나왔다 (제네릭과 컬렉션)](https://tjddnjs0316.github.io/my-blog/posts/java-generic-list-set/)
- `10/8` ['프로그램 종료'가 끝까지 안 나왔다 (예외와 파일)](https://tjddnjs0316.github.io/my-blog/posts/java-exception-file/)

</details>

<details>
<summary><b>🗄️ 3장 · DB와 서블릿</b> <sub>(7편)</sub></summary>
<br/>

- `10/12` [마늘 메뉴를 찾았는데 하나만 나왔다 (SELECT와 WHERE)](https://tjddnjs0316.github.io/my-blog/posts/sql-select-where/)
- `10/13` [이체는 성공했는데 3000원이 사라졌다 (JOIN과 트랜잭션)](https://tjddnjs0316.github.io/my-blog/posts/sql-join-transaction/)
- `10/15` [판매 중인 메뉴인데 상태가 4로 나왔다 (JDBC)](https://tjddnjs0316.github.io/my-blog/posts/jdbc-connection-resultset/)
- `10/19` [작은따옴표 몇 개로 메뉴 36개가 다 나왔다 (PreparedStatement)](https://tjddnjs0316.github.io/my-blog/posts/jdbc-preparedstatement/)
- `10/21` [세 번 불렀는데 init은 한 번만 나왔다 (서블릿 생명주기)](https://tjddnjs0316.github.io/my-blog/posts/servlet-lifecycle-request/)
- `10/22` [주소창은 그대로인데 다른 서블릿이 답했다 (forward와 redirect)](https://tjddnjs0316.github.io/my-blog/posts/servlet-forward-redirect/)
- `10/23` [로그아웃하고 새로고침했더니 500 에러 (쿠키, 세션, 필터)](https://tjddnjs0316.github.io/my-blog/posts/servlet-cookie-session-filter/)

</details>

<details>
<summary><b>🌿 4장 · 스프링</b> <sub>(9편)</sub></summary>
<br/>

- `10/26` [new를 안 썼는데 객체가 생겼다 (IoC, DI)](https://tjddnjs0316.github.io/my-blog/posts/spring-ioc-di/)
- `10/27` [핵심 코드는 그대로 두고 로그 남기기 (AOP)](https://tjddnjs0316.github.io/my-blog/posts/spring-aop/)
- `10/28` [주소를 치면 어떤 메서드가 실행될까? (Spring MVC)](https://tjddnjs0316.github.io/my-blog/posts/spring-mvc-request-mapping/)
- `10/29` [에러 페이지도 내 손으로 (예외 처리, 인터셉터)](https://tjddnjs0316.github.io/my-blog/posts/spring-exception-interceptor/)
- `10/30` [내가 올린 파일은 어디로 갔을까? (파일 업로드, 타임리프)](https://tjddnjs0316.github.io/my-blog/posts/spring-file-upload-thymeleaf/)
- `11/2` [SQL을 안 썼는데 저장이 됐다 (JPA)](https://tjddnjs0316.github.io/my-blog/posts/jpa-persistence-context/)
- `11/3` [자바 클래스가 테이블이 되기까지 (엔티티 매핑)](https://tjddnjs0316.github.io/my-blog/posts/jpa-entity-mapping/)
- `11/4` [배운 걸 다 모아 메뉴판 만들기 (JPA 미니 프로젝트)](https://tjddnjs0316.github.io/my-blog/posts/jpa-menu-project/)
- `11/6` [로그인 버튼 뒤에서는 무슨 일이 일어날까? (Spring Security)](https://tjddnjs0316.github.io/my-blog/posts/spring-security-session/)

</details>

<details>
<summary><b>⚛️ 5장 · 자바스크립트와 리액트</b> <sub>(9편)</sub></summary>
<br/>

- `11/17` [자바랑 이름만 비슷했다 (JavaScript 기초)](https://tjddnjs0316.github.io/my-blog/posts/javascript-basic/)
- `11/18` [버튼을 누르면 화면이 바뀌기까지 (DOM, 이벤트)](https://tjddnjs0316.github.io/my-blog/posts/dom-event/)
- `11/20` [왜 순서대로 실행되지 않을까? (비동기)](https://tjddnjs0316.github.io/my-blog/posts/javascript-async/)
- `11/23` [HTML인 줄 알았는데 자바스크립트였다 (JSX)](https://tjddnjs0316.github.io/my-blog/posts/react-jsx/)
- `11/24` [화면을 레고처럼 조립하기 (컴포넌트)](https://tjddnjs0316.github.io/my-blog/posts/react-component/)
- `11/25` [값을 바꿨는데 화면은 왜 그대로일까? (props, state)](https://tjddnjs0316.github.io/my-blog/posts/react-props-state/)
- `11/26` [포켓몬을 화면에 불러오기 (useEffect, API)](https://tjddnjs0316.github.io/my-blog/posts/react-useeffect-api/)
- `11/30` [실행하기 전에 틀린 걸 알려준다 (TypeScript)](https://tjddnjs0316.github.io/my-blog/posts/typescript-basic/)
- `12/1` [폴더를 만들었더니 주소가 생겼다 (Next.js)](https://tjddnjs0316.github.io/my-blog/posts/nextjs-routing/)

</details>

<details>
<summary><b>📈 6장 · 서버 운영</b> <sub>(7편)</sub></summary>
<br/>

- `12/15` [화면 대신 데이터만 보내기 (REST API)](https://tjddnjs0316.github.io/my-blog/posts/rest-api/)
- `12/17` [결제는 됐는데 알림 때문에 취소된다고? (Spring Event)](https://tjddnjs0316.github.io/my-blog/posts/spring-event/)
- `12/18` [3초짜리 결제를 기다리지 않는 방법 (비동기, 재시도)](https://tjddnjs0316.github.io/my-blog/posts/spring-async-retry/)
- `12/21` [두 번째부터는 DB에 안 물어본다 (Cache)](https://tjddnjs0316.github.io/my-blog/posts/spring-cache/)
- `12/22` [서버야, 지금 괜찮니? (Actuator, 메트릭)](https://tjddnjs0316.github.io/my-blog/posts/spring-actuator-metrics/)
- `12/23` [숫자를 그래프로 보니 보이는 것 (Prometheus, Grafana)](https://tjddnjs0316.github.io/my-blog/posts/prometheus-grafana-k6/)
- `12/24` [서버가 먼저 알려 주는 크리스마스이브 (Loki, 알림)](https://tjddnjs0316.github.io/my-blog/posts/loki-alert/)

</details>


## 글은 이렇게 씁니다

모든 글은 **STAR 구조**를 바탕으로, 직접 겪은 문제 해결 과정이 중심이 되도록 씁니다. 글쓰기 규칙 전체는 [CLAUDE.md](./CLAUDE.md)에 있습니다.

| 단계 | 의미 | 글에서 다루는 것 |
| :---: | --- | --- |
| **S** | Situation · 상황 | 어떤 수업, 어떤 실습이었는지 |
| **T** | Task · 과제 | 무엇이 문제였는지, 무엇이 이상했는지 |
| **A** | Action · 행동 | 시도한 방법과 시행착오 (글의 절반 이상) |
| **R** | Result · 결과 | 무엇이 바뀌었고 무엇을 배웠는지 |

글마다 끝에는 **더 학습하면 좋은 개념**과 **공식 문서 참고 자료**를 붙입니다. 흐름이나 구조는 표와 Mermaid 다이어그램으로 보여 줍니다.

## 화면 둘러보기

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/post.jpg" alt="글 화면" /><br/>
      <b>글</b><br/><sub>코드 블록, 오른쪽 바로가기 목차, 읽는 시간</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/archives.jpg" alt="전체 글" /><br/>
      <b>전체 글</b><br/><sub>날짜순으로 모아 보는 타임라인</sub>
    </td>
  </tr>
  <tr>
    <td colspan="2" align="center">
      <img src="docs/screenshots/categories.jpg" alt="카테고리" width="60%" /><br/>
      <b>카테고리</b><br/><sub>Backend · Frontend · Java · Database · Git · AI</sub>
    </td>
  </tr>
</table>

## 기술 스택

| 영역 | 사용 기술 |
| --- | --- |
| 사이트 | [Jekyll](https://jekyllrb.com/) · [Chirpy 테마](https://github.com/cotes2020/jekyll-theme-chirpy) 7.6 (홈 · 사이드바 · 스타일 직접 수정) |
| 글 | Markdown · Mermaid 다이어그램 · 코드 하이라이트 |
| 배포 | GitHub Actions로 빌드 → html-proofer로 깨진 링크 검사 → GitHub Pages |
| 글쓰기 도우미 | Claude Code 스킬 `/learn`(배울 때 질문) · `/note`(학습 노트를 글로 정리) |

## 폴더 구성

```text
_posts/              블로그 글 (YYYY-MM-DD-영어제목.md)
_drafts/             아직 올리지 않은 초안
_tabs/               소개 · 전체 글 · 카테고리 페이지
_layouts/home.html   첫 화면 (소개 · 차례 · 최신 글)
_layouts/post.html   글 화면
_includes/           사이드바 등 테마에서 바꾼 조각
_data/locales/       한국어 화면 문구
assets/              프로필 사진, 스타일
index.html           첫 화면의 차례 (장 이름과 시작 날짜)
_config.yml          사이트 설정
CLAUDE.md            글쓰기 규칙 (STAR 구조, 마크다운, 게시 규칙)
.claude/skills/      /learn · /note 스킬
docs/screenshots/    README 화면 사진 (블로그 빌드에서는 빠짐)
```

## 새 글 올리기

1. `_posts/`에 `YYYY-MM-DD-영어제목.md` 파일을 만듭니다. (예: `2026-12-24-loki-alert.md`)
2. 맨 위에 머리말을 적습니다. 다이어그램을 쓰는 글에는 `mermaid: true`를 넣습니다.

   ```yaml
   ---
   layout: post
   title: "서버가 먼저 알려 주는 크리스마스이브 (Loki, 알림)"
   date: 2026-12-24 21:00:00 +0900
   categories: [Backend]
   mermaid: true
   ---
   ```

3. 새 장을 시작할 때는 `index.html`의 `chapters`에 장 이름과 시작 날짜를 추가합니다.
4. `main`에 push하면 GitHub Actions가 빌드하고 배포합니다. 1~2분 뒤 블로그에 반영됩니다.

로컬에서 먼저 확인하려면:

```bash
bundle install
bundle exec jekyll serve   # http://localhost:4000/my-blog/
```

<div align="center">

<sub>Made with ☕ by <b>성원</b> · 을지대 X 원티드 포텐업 부트캠프에서</sub>

</div>
