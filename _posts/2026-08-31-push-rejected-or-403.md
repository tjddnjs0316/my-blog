---
layout: post
title: "push가 거절됐다, 충돌일까 403일까?"
date: 2026-08-31 21:00:00 +0900
categories: [Git]
tags: [git, github, push, pull-request]
mermaid: true
---

충돌도 풀어 봤고 브랜치 규칙도 정했으니 이제 올리기만 하면 되는 줄 알았다. 그런데 `git push`를 하니 에러가 났고, 그 메시지 중에 `403`이라는 숫자가 보였다. 비슷한 타이밍에 같이 나타나서 나는 이걸 전부 "충돌이 났다" 하나로 묶어서 생각했다.

## 어디에서 일어나는 일일까?

헷갈린 이유를 따라가 보니 commit, push, pull, PR이 각각 어디에서 일어나는 일인지 구분하지 못하고 있었다.

```mermaid
flowchart LR
    A[파일 수정] --> B[git add]
    B --> C[git commit]
    C --> D[git push]
    D --> E[Pull Request 생성]
    E --> F[코드 리뷰]
    F --> G[main에 merge]
```

`commit`까지는 전부 내 컴퓨터 안의 일이다. `push`는 쌓아 둔 커밋을 GitHub로 올리고, `pull`은 GitHub의 최신 내용을 받아서 합친다. Pull Request는 명령어가 아니라 GitHub에서 "이 브랜치를 합쳐도 될까요?" 하고 물어보는 절차다.

이렇게 나누고 보니 push가 실패하는 이유도 둘로 갈렸다. GitHub까지 갔는데 순서가 안 맞는 경우, 그리고 아예 들어갈 수 없는 경우다.

## 거절한 이유가 달랐다

`! [rejected]`는 "네가 모르는 커밋이 여기 있으니 먼저 받아라"는 뜻이다. `git pull`로 받고 다시 push하면 된다.

`403 Forbidden`은 "너는 여기에 올릴 수 없다"는 뜻이다. 로그인한 계정이 맞는지, 저장소 권한이 있는지, 토큰이 살아 있는지를 봐야 한다. 이때는 pull을 백 번 해도 해결되지 않는다.

```mermaid
flowchart TD
    A[git push 실패] --> B{에러 메시지 확인}
    B -->|rejected| C[원격에 새 커밋 있음 → pull 먼저]
    B -->|403 Forbidden| D[권한 문제 → 계정과 토큰 확인]
```

## 일부러 거절당해 보기

`rejected`는 혼자서도 만들어 볼 수 있다. 저장소 하나를 두 폴더에 복제하고, 한쪽에서 먼저 push한 다음 다른 쪽에서 push하면 된다. 해 보니 괄호 안의 글자가 두 가지로 나왔다.

```
! [rejected]  main -> main (fetch first)
! [rejected]  main -> main (non-fast-forward)
```

`fetch first`는 GitHub에 새 커밋이 있다는 걸 내 컴퓨터가 아직 모르는 상태다. `non-fast-forward`는 `git fetch`로 받아서 알고는 있는데 아직 합치지 않은 상태다. 첫 충돌 글에서 본 `Fast-forward`의 반대말인 셈이다. 어느 쪽이든 받아서 합친 다음 다시 올리면 된다.

```bash
git pull origin main
git push origin main
```

그리고 `rejected`가 떴다고 충돌이 난 것도 아니었다. 양쪽이 다른 파일을 고쳤다면 pull만 해도 자동으로 합쳐진다. 진짜 충돌은 pull하는 순간에, 같은 줄을 다르게 고쳤을 때만 난다. 그건 [이미 해 본 일]({% post_url 2026-08-31-first-merge-conflict %})이다.

일주일 동안 Git을 쓰면서 겪은 일을 늘어놓으니 비슷한 점이 보인다. 메시지에 답이 있는데 안 읽은 것이다. 스테이징도, 충돌도, 403도 그랬다. 소개 글에 "초보자 개발 과정"이라고 적은 사람의 첫 목표로는 이 정도가 적당한 것 같다. 에러가 나면 검색창보다 메시지를 먼저 읽는 것. 다음 날 HTML을 배우면서 바로 시험대에 올랐다. [빌드가 세 번 연속으로 실패했다]({% post_url 2026-09-01-html-basic-tags-practice %}).

## 더 학습하면 좋은 개념

- **`git fetch`와 `git pull`의 차이**: fetch는 받기만 하고, pull은 받아서 합치기까지 한다. 위의 두 메시지가 왜 다른지 여기서 갈린다.
- **개인 액세스 토큰(PAT)과 SSH 키**: GitHub에 "나"라는 걸 증명하는 방법이다. 403을 풀 때 필요하다.
- **`git push --force`가 위험한 이유**: rejected를 억지로 밀어붙이면 다른 사람의 커밋이 사라질 수 있다.

## 참고 자료

- [Git 공식 문서 - git push](https://git-scm.com/docs/git-push)
- [GitHub 공식 문서 - non-fast-forward 에러 해결하기](https://docs.github.com/en/get-started/using-git/dealing-with-non-fast-forward-errors)
- [GitHub 공식 문서 - 개인 액세스 토큰 관리](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens)
