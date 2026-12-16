# 웹 페이지 본문 추출

## Decisions

- 웹 페이지 본문 추출에는 오픈소스 라이브러리 `defuddle`을 씁니다. 다른 추출기(Readability, Turndown 단독 등)로 바꾸거나 섞지 않습니다.
- 추출은 이 앱의 서버에서 실행합니다. 서버가 대상 URL의 HTML을 직접 가져오고, 서버 측 DOM 구현 위에서 `defuddle/node`를 실행해 Markdown과 메타데이터(제목, 저자, 사이트 등)를 얻습니다.
- defuddle의 유료 호스팅 API(`defuddle.md/<url>`)는 쓰지 않습니다.

## Boundaries

- 어떤 서버 측 DOM 구현을 쓸지는 정하지 않습니다. 2026-12 검증에서는 `linkedom`으로 동작을 확인했습니다.
- 자바스크립트를 실행해야 내용이 그려지는 페이지(SPA)의 렌더링까지 약속하는 결정이 아닙니다. 서버가 받은 HTML에 본문이 없으면 추출에 실패한 것으로 다룹니다.
- 서버가 임의 URL을 가져오므로, 내부망·루프백 주소 차단 같은 보호 장치는 이 결정과 별개로 각 작업 단위가 갖춰야 합니다.
- 변환 API에는 사용량 제한과 남용 방지가 없습니다. 개인 학습용으로 로컬에서 쓰는 동안의 임시 동작입니다. 누구나 임의 URL을 이 서버로 가져오게 할 수 있어서, 공개되면 남의 사이트에 요청을 보내는 프록시로 악용될 수 있습니다.

## Why

사용자가 defuddle을 필수 추출 라이브러리로 지정했습니다. 브라우저에서는 CORS 때문에 다른 사이트의 HTML을 읽을 수 없어서, 클라이언트만으로 추출하는 구조는 성립하지 않습니다. 호스팅 API는 설치 없이 쓸 수 있지만, 무료 범위를 넘으면 요청 블록을 사서 API 키로 호출해야 합니다. 직접 실행하면 키와 비용 없이 같은 라이브러리 결과를 얻습니다.

## Reconsider when

- 이 앱을 공개 URL로 배포하기 전: 변환 API의 사용량 제한과 남용 방지를 정합니다.
- 사용자가 자주 넣는 페이지 상당수가 서버 fetch로는 본문이 비어 나와서, 브라우저 렌더링이 필요하다는 근거가 쌓일 때
- 배포 환경이 서버 측 코드 실행이나 외부 HTTP 요청을 허용하지 않게 될 때
- defuddle이 `defuddle/node` 진입점을 없애거나, DOM 없이 URL만 받는 API로 바꿀 때

## Still-rejected alternatives

- 브라우저에서 대상 페이지를 직접 fetch해 추출 — CORS로 대부분의 사이트에서 막힙니다. 다시 볼 조건은 없습니다.
- `defuddle.md` 호스팅 API 호출 — 요청량이 늘면 유료 키가 필요하고 외부 서비스 가용성에 묶입니다. 서버 실행이 불가능한 배포 환경으로 옮길 때 다시 봅니다.

## Evidence worth preserving

- 2026-12-16, `defuddle@0.19.13` + `linkedom@0.18.15`. `next@16.4.5` 스크래치 앱의 route handler에서 `next build` 후 `next start`로 호출해 정상 동작을 확인했습니다.
- 같은 조합으로 페이지 5개를 추출했습니다(stephango.com 글, en.wikipedia.org 문서, news.hada.io, react.dev/learn, x.com 프로필). 제목은 모두 나왔습니다. 저자는 react.dev, news.hada.io에서 빈 문자열이었습니다. Wikipedia 문서는 Markdown 약 34,000자, 추출 시간 약 0.8초였습니다.
