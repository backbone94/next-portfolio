# 🌐 포트폴리오 사이트

## 📖 프로젝트 소개 (Project Overview)

[기존 포트폴리오](https://github.com/backbone94/portfolio) 프로젝트를 리뉴얼하였습니다.

기존 포트폴리오 사이트는 HTML, CSS, JavaScript로 개발되어 반응형 디자인이 구현되지 않아 모바일에서 디자인이 깨지는 문제가 있었습니다.

이번 리뉴얼을 통해 Next.js와 Tailwind CSS를 사용하여 반응형 디자인을 완벽하게 구현하였으며, 모바일에서도 깨지지 않는 UI를 제공합니다.

또한 추후 사이트의 확장 가능성을 고려하여, 최적화 및 성능 부분에서 비교적 우위를 가지고 있는 Next.js 프레임워크를 활용하여 진행하였습니다.

## 🌍 웹사이트

포트폴리오 사이트는 Vercel를 통해 배포되었으며, 다음 URL에서 확인할 수 있습니다:

**[https://leejj.dev](https://leejj.dev)**

## 방문 통계 배포

기존 운영 DB에서는 이 기능을 배포하기 전에 Neon SQL Editor에서 [db/visit_tracking.sql](db/visit_tracking.sql)을 실행합니다.
IP 위치로 서울 자치구를 추정하는 기능을 배포하기 전에는 [db/visit_location.sql](db/visit_location.sql)을 적용합니다.
서울 우편번호와 자치구를 연결할 때 [우정사업본부의 우편번호 부여표](https://www.koreapost.go.kr/kpost/subIndex/208.do?pSiteIdx=125)를 사용합니다.
히트맵과 세션에 방문 목록과 같은 봇 필터를 적용하려면 배포 전에 [db/visit_behavior.sql](db/visit_behavior.sql)을 실행합니다.
기존에 행동 기록을 쓰던 DB에서도 이 파일을 다시 실행하면 방문 기록을 연결하는 칸과 인덱스가 추가됩니다.
새 DB를 만들 때는 `node --env-file=.env.local db/init.mjs`를 실행합니다.

서버는 기존에 등록한 집 네트워크와 Vercel의 `EXCLUDED_IPS`에 설정한 고정 공인 IP를 기록에서 제외합니다.
휴대폰에서 관리자 화면에 로그인한 브라우저는 모바일 데이터로 접속해도 방문, 행동, 질문을 기록하지 않습니다.

## 📚 기술 스택

![Next.js](https://img.shields.io/badge/Next.js-FFFFFF?style=for-the-badge&logo=next.js&logoColor=000000)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)
