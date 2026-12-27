---
layout: post
title: "서버가 먼저 알려 주는 크리스마스이브 (Loki, 알림)"
date: 2026-12-24 21:00:00 +0900
categories: [Backend]
tags: [loki, grafana, logging, mdc, alert]
mermaid: true
---

12월 24일 오전 11시 41분, 내 Loki에 첫 번째 ERROR가 들어왔다.

```
APPLICATION FAILED TO START
Web server failed to start. Port 8080 was already in use.
```

결제 장애도 아니고 서버 오류도 아니다. 이미 켜 둔 서버를 또 켰다. 앞의 기록을 보면 11시 37분에 켠 게 있으니 4분 전에 켜 놓고 잊은 모양이다. 로그를 모으는 시스템을 만들고 처음으로 잡은 범인이 나였다 ㅋㅋ

그래도 하나는 확실해졌다. 콘솔은 창을 닫으면 사라지는데 Loki에 보낸 건 남는다. 며칠 뒤에도 몇 시 몇 분에 뭘 했는지 다 나온다.

## 로그 한 줄에 번호표 붙이기

어제 그래프로는 결제가 몇 건 실패했는지 안다. 누구의 어떤 결제인지는 모른다. 그건 로그가 안다. 대신 찾을 수 있게 남겨야 한다.

```java
log.atLevel(approved ? Level.INFO : Level.WARN).addKeyValue("event", event)
        .addKeyValue("paymentId", paymentId).addKeyValue("amount", payment.getAmount())
        .log("[결제] {} - paymentId={}", event, paymentId);
```

문장 속에 섞어 쓰던 값을 따로 이름 붙여 넣는다. 그러면 금액만 꺼내 더할 수도 있다. 결제 실패를 `ERROR`가 아니라 `WARN`으로 남기는 것도 정해 둔 것이다. 거절은 결제 시스템이 한 일이지 우리 코드가 고장 난 게 아니다. 전부 `ERROR`로 남기면 진짜 고장이 묻힌다. [그저께]({% post_url 2026-12-22-spring-actuator-metrics %}) 정원 초과를 500에서 뺀 것과 같은 이유다.

요청마다 번호표도 붙인다. 결제 요청 하나를 보내고 응답에 붙어 온 번호로 찾아봤다.

```
http-nio-exec-3   결제 시작됨 - paymentId=1           user-1  c491d749
lms-async-1       승인 요청 - paymentId=1 (3초 소요)   user-1  c491d749
lms-async-1       결제 완료됨 - paymentId=1           user-1  c491d749
```

중간에 스레드가 바뀌었는데도 번호가 이어진다. 원래 이 번호표는 스레드마다 따로라서 `@Async`로 넘어가면 사라진다. 넘길 때 복사해 주고 끝나면 지우는 코드가 따로 있다. 안 지우면 다음 손님 로그에 앞 손님 번호가 남는다.

그리고 이번에는 로그에 비밀번호가 없다. 이름도 없다. `user-1` 같은 가명과 번호만 남기고, 누구인지는 필요할 때 DB에서 찾는다. 10월부터 몇 번이나 비밀번호를 찍고 나서야 도착한 자리다.

## 12시 53분 30초

점심 무렵 알람 규칙을 하나 만들고 12시 50분에 한 번 고쳤다. 이름은 `[조성원] 결제 성공률 90% 하락`. 최근 5분 동안 결제 성공률이 90% 아래로 떨어진 채 1분이 지나면 울린다. 받는 곳은 슬랙으로 만들어 뒀다.

그리고 결제 시스템을 일부러 망가뜨리는 k6 시나리오를 켰다. Grafana와 Loki에 남은 기록을 이어 붙이면 이렇게 된다.

```mermaid
sequenceDiagram
    participant K as k6
    participant S as 서버
    participant G as Grafana
    K->>S: 12시 52분 01초 수강생 5명 시작
    K->>S: 잠시 뒤 결제 거절 모드 켜기
    S->>S: 12시 52분 14초 첫 결제 실패 (WARN)
    G->>G: 12시 52분 30초 대기 (성공률 40%)
    G->>G: 12시 53분 30초 알람 (성공률 9%)
```

첫 실패부터 알람까지 1분 16초가 걸렸다. 그 사이에도 손님은 계속 결제에 실패하고 있었다. 바로 울리게 하면 되지 않나 싶지만, 그러면 한두 번 삐끗할 때마다 울린다. 자주 틀리는 알람은 나중에 안 보게 된다. 그래서 1분을 기다린다.

울린 다음에 할 일도 규칙에 같이 적어 뒀다. Loki에서 `WARN`을 찾아보고, 실패한 수강생은 DB에서 찾아 다시 결제하도록 안내한다. 적어 둔 대로 찾아봤다.

```
sum(sum_over_time({app="lms"} | json | event="결제 실패됨" | unwrap amount [2h]))
```

119건, 661만 원이다. "결제가 좀 실패했어요"보다 "3분 동안 661만 원을 놓쳤어요"가 훨씬 급하게 들린다. 연습이라 다행이다.

## 로그가 알려 준 다른 이야기

같은 로그로 강좌별 조회와 신청도 세어 봤다.

| 강좌 | 봤다 | 신청했다 |
|---|---|---|
| 7번 스프링 부트 입문 | 173 | 93 |
| 9번 Git과 협업 | 339 | 17 |

9번은 제일 많이 봤는데 신청은 스무 명 중 한 명꼴이다. 메인 배너에 걸려 있어 구경만 하고 나가도록 k6에 짜여 있는 이야기라고 한다. 진짜 서비스였으면 소개 페이지나 가격을 다시 볼 일이다. 보기만 하고 나간 사람은 DB에 아무 흔적이 없다. 로그에만 있다.

글을 쓰면서 수강생을 40명으로 늘려 [줄이 넘치게]({% post_url 2026-12-23-prometheus-grafana-k6 %}) 해 봤더니 25초 만에 `ERROR`가 900건 쌓였다. DB를 열어 보니 거절된 결제 900건이 모두 `REQUESTED`로 멈춰 있었다. 저장은 먼저 됐는데 맡길 스레드가 없어서 거절당한 것들이다. [18일에]({% post_url 2026-12-18-spring-async-retry %}) 배운 스케줄러가 왜 필요한지 여기서 다시 봤다. 이 프로젝트에는 그게 없다.

## 마지막까지 이름 하나

글을 쓰려고 알람 규칙을 다시 열었다가 라벨에서 멈췄다.

```
serverity = critical
```

`severity`다. 라벨로 나눠 보내는 규칙을 아직 안 만들어서 아무 일도 안 났지만, "`severity`가 `critical`이면 전화하기"를 만들었다면 이 알람만 조용히 빠졌을 것이다. 9월 2일 [`gender1`]({% post_url 2026-09-02-html-form-css-selector %})부터 `menuDTO`, `stytle`을 지나 크리스마스이브의 `serverity`까지 왔다. 이쯤이면 내 특기다.

그날은 12시 57분에 Grafana를 껐다. 알람이 풀리는 걸 보기 전이라 기록상으로는 아직도 울리는 중이다.

8월 28일에는 [`git status`도 안 보고]({% post_url 2026-08-28-sourcetree-vs-git-commands %}) 커밋했다. 메시지가 떠도 안 읽었고, 화면이 나오면 되는 줄 알았다. 넉 달 뒤에는 서버가 먼저 말을 걸게 만들고 있다. 오타는 여전히 낸다. 대신 남은 기록을 열어서 어디서 틀렸는지 찾을 줄은 알게 됐다. 이 글들도 전부 그렇게 썼다. 미루고 미루다 12월 말에 폴더를 하나씩 다시 열어서.

다음에는 미루지 말고 그날 써야지.

## 더 학습하면 좋은 개념

- **로그 라벨 설계**: 결제 번호를 라벨로 쓰면 Loki가 버티지 못한다. 라벨로 좁히고 내용으로 거르는 이유다.
- **분산 추적(OpenTelemetry)**: 서버가 여러 대로 나뉘면 요청 번호도 서버를 건너 이어져야 한다.
- **알림 피로**: 자주 울리는 알람은 무시하게 된다. 무엇에 울리게 할지 고르는 것도 설계다.

## 참고 자료

- [Loki - LogQL](https://grafana.com/docs/loki/latest/query/)
- [Loki - 라벨](https://grafana.com/docs/loki/latest/get-started/labels/)
- [Grafana - 알림](https://grafana.com/docs/grafana/latest/alerting/)
- [Logback - MDC](https://logback.qos.ch/manual/mdc.html)
- [SLF4J 매뉴얼](https://www.slf4j.org/manual.html)
