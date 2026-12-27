---
layout: post
title: "브랜치, 마음대로 만들면 안 되는 이유"
date: 2026-08-31 20:00:00 +0900
categories: [Git]
tags: [git, branch, github-flow]
mermaid: true
---

[충돌을 한 번 겪고]({% post_url 2026-08-31-first-merge-conflict %}) 나니 브랜치가 막연히 무서워졌다. 그냥 마음대로 만들고 합치면 안 되는구나 싶어서, 나 같은 초보자도 바로 쓸 수 있는 규칙을 찾아봤다.

## me라는 브랜치

마음대로 만든 증거가 내 저장소에 있다. 27일에 연습 저장소를 두 개 만들었는데, 하나에는 `feature/pear`라는 브랜치가 있고 다른 하나에는 `me`가 있다.

`feature/pear`는 이름만 봐도 pear라는 걸 만드는 중이라는 게 보인다. `me`는... 나? 만든 사람도 무슨 작업이었는지 알 수가 없다. 혼자 연습하는 저장소라 넘어갔지만, 이런 브랜치가 다섯 개쯤 있으면 합쳐도 되는지 지워도 되는지 아무도 모른다. 그날 하던 작업대로 이름을 다시 짓는다면 `feature/add-greeting` 정도가 됐을 것이다.

이름 말고도 문제가 있다. `main` 하나에서 여러 작업을 같이 하면 어느 커밋이 어느 기능 때문인지 섞이고, 만들다 만 코드가 `main`을 바로 망가뜨린다.

## 두 종류만 쓰기로 했다

여러 전략이 있는데 제일 단순한 것을 골랐다. `main`에는 항상 잘 돌아가는 코드만 두고, 작업은 그때그때 만든 브랜치에서 한다. 끝나면 `main`에 합치고 브랜치는 지운다.

```mermaid
flowchart LR
    A((main)) --> B((main))
    B --> C((main))
    B -->|브랜치 생성| D((feature/login))
    D --> E((feature/login))
    E -->|merge| C
    C -->|브랜치 생성| F((feature/board))
    F --> G((feature/board))
    G -->|merge| H((main))
```

Git Flow라는 더 유명한 방법도 찾아봤다. `main`, `develop`, `feature`, `release`, `hotfix`까지 다섯 종류를 쓴다. 버전을 나눠서 출시하는 큰 프로젝트에는 어울리지만, 이제 막 충돌 한 번 풀어 본 나에게는 규칙을 외우는 게 더 큰일이다.

이름은 새 기능이면 `feature/login`, 버그를 고치면 `fix/image-path`처럼 앞에 종류를 붙이기로 했다.

## 시작부터 끝까지 따라가 보기

작업 하나를 처음부터 끝까지 적으면 이렇게 된다.

```bash
git switch main
git pull                          # main을 최신으로
git switch -c feature/login       # 새 브랜치를 만들고 이동
git add .
git commit -m "로그인 화면 추가"
git push -u origin feature/login
# main에 합친 다음
git branch -d feature/login       # 다 쓴 브랜치는 지운다
```

중간에 하나 조심할 게 있다. `git branch 이름`은 브랜치를 만들기만 하고 **이동하지는 않는다.** 이걸 모르면 새 브랜치에서 작업하는 줄 알고 `main`에 커밋하게 된다. 만들면서 바로 이동하려면 `git switch -c`를 써야 한다. 첫 글에서 정리한 `git status`가 여기서도 도움이 된다. 첫 줄에 지금 어느 브랜치에 있는지 나온다.

## 규칙이 있으니 덜 무섭다

이렇게 하면 충돌이 왜 줄어드는지도 이제 설명할 수 있다. 작업이 나뉘어 있어서 같은 줄을 동시에 건드릴 일이 적고, 빨리 합치니 `main`과 벌어질 틈이 없다. 시작할 때 `main`을 최신으로 맞추면 남이 고친 내용도 미리 받는다.

충돌 때문에 브랜치가 무서웠는데, 규칙을 정해 두니 오히려 브랜치 덕분에 `main`이 안전해진다. 이제 다 만든 브랜치를 GitHub에 올리기만 하면 되는데, 이번에는 [push가 거절됐다]({% post_url 2026-08-31-push-rejected-or-403 %}).

## 더 학습하면 좋은 개념

- **GitHub Flow**: 이 글의 방법에 Pull Request와 리뷰를 더한 것이다. 팀 프로젝트에서 바로 쓰게 된다.
- **브랜치 보호 규칙**: `main`에 바로 push하지 못하게 GitHub에서 막는 기능이다. 사람이 조심하는 것보다 확실하다.
- **이슈 번호와 브랜치 연결**: `feature/12-login`처럼 번호를 붙이면 왜 만든 브랜치인지 바로 찾을 수 있다.

## 참고 자료

- [GitHub 공식 문서 - GitHub flow](https://docs.github.com/en/get-started/using-github/github-flow)
- [Git 공식 문서 - git switch](https://git-scm.com/docs/git-switch)
