// 영역 → 세부 그룹 → 유형 분류 체계와 유형별 기본 해설 정보

export const AREAS = [
  { id: 'num', name: '수리능력', short: '수리', color: '#257de0' },
  { id: 'data', name: '자료해석', short: '자료', color: '#f47230' },
  { id: 'lang', name: '언어·독해', short: '언어', color: '#00b894' },
  { id: 'logic', name: '논리·추론', short: '논리', color: '#6a4ce2' },
  { id: 'solve', name: '문제해결', short: '문제해결', color: '#008a17' },
  { id: 'situ', name: '상황판단', short: '상황', color: '#ec4647' },
];

// base: 난이도 3 기준 권장 풀이시간(초)
export const GROUPS = [
  {
    id: 'basic', area: 'num', name: '기본연산', base: 30,
    quick: '앞자리부터 어림해 보기를 먼저 지운 뒤, 남은 보기만 끝자리로 확정합니다.',
    tip: '끝자리(일의 자리) 계산만으로 정답이 갈리는지 먼저 확인하세요.',
    mistakes: '연산 순서(곱셈·나눗셈 우선)와 부호 처리 실수가 가장 많습니다.',
    alt: '분배법칙·결합법칙으로 계산하기 쉬운 수(10, 100의 배수)로 묶어 계산합니다.',
    types: [
      { id: 'basic.arith', name: '사칙연산', concept: '덧셈·뺄셈·곱셈·나눗셈의 기본 계산', formula: 'a×b, a÷b, 분배법칙 a×(b+c)=a×b+a×c' },
      { id: 'basic.frac', name: '분수 계산', concept: '통분과 약분', formula: 'a/b + c/d = (ad+bc)/bd' },
      { id: 'basic.dec', name: '소수 계산', concept: '소수점 자리 맞추기', formula: '소수 곱셈: 자릿수 합만큼 소수점 이동' },
      { id: 'basic.int', name: '정수 계산', concept: '음수의 덧셈·곱셈 부호 규칙', formula: '(−)×(−)=(+), (−)×(+)=(−)' },
      { id: 'basic.mixed', name: '혼합 계산', concept: '여러 연산이 섞인 식의 계산', formula: '곱셈·나눗셈 → 덧셈·뺄셈 순서' },
      { id: 'basic.paren', name: '괄호 계산', concept: '괄호 안을 먼저 계산', formula: '( ) → { } → [ ] 순서' },
      { id: 'basic.order', name: '계산 순서', concept: '연산 우선순위 판단', formula: '괄호 > 거듭제곱 > 곱셈·나눗셈 > 덧셈·뺄셈' },
      { id: 'basic.mental', name: '빠른 암산', concept: '보수·근삿값을 활용한 암산', formula: 'a×99 = a×100 − a, a×25 = a×100÷4' },
    ],
  },
  {
    id: 'compare', area: 'num', name: '비교연산', base: 40,
    quick: '정확한 값을 구하지 말고 기준값(1, 0.5, 50% 등)과 비교하거나 분자·분모 증가율을 비교합니다.',
    tip: '분수 비교는 "분자 증가율 > 분모 증가율이면 분수가 커진다"를 이용하세요.',
    mistakes: '근삿값을 너무 거칠게 잡아 차이가 작은 보기에서 순서를 뒤집는 실수.',
    alt: '교차곱(a/b vs c/d → ad vs bc)으로 정확하게 비교할 수 있습니다.',
    types: [
      { id: 'compare.size', name: '대소 비교', concept: '여러 수의 크기 순서 판단', formula: '공통 기준으로 환산 후 비교' },
      { id: 'compare.frac', name: '분수 비교', concept: '분수의 크기 비교', formula: 'a/b > c/d ⇔ ad > bc (b,d>0)' },
      { id: 'compare.dec', name: '소수 비교', concept: '자릿값 비교', formula: '높은 자릿값부터 차례로 비교' },
      { id: 'compare.ratio', name: '비율 비교', concept: '비율(부분/전체)의 크기 비교', formula: '비율 = 부분 ÷ 전체' },
      { id: 'compare.calc', name: '계산 결과 비교', concept: '식의 결괏값 비교', formula: '어림셈으로 범위 확인 후 정밀 비교' },
      { id: 'compare.value', name: '수치 비교', concept: '단위가 다른 수치의 비교', formula: '같은 단위로 환산 후 비교' },
    ],
  },
  {
    id: 'ratio', area: 'num', name: '비율연산', base: 60,
    quick: '10%, 5%, 1% 단위로 쪼개 더하면 백분율을 빠르게 계산할 수 있습니다.',
    tip: '증감률 문제는 "기준 연도(분모)"가 무엇인지 먼저 표시하세요.',
    mistakes: '증가율과 증가량 혼동, %와 %p 혼동, 기준값 착오.',
    alt: '비례식(a:b = c:d → ad = bc)으로 바꿔 풀 수 있습니다.',
    types: [
      { id: 'ratio.ratio', name: '비율', concept: '두 양의 상대적 크기', formula: '비율 = 비교하는 양 ÷ 기준량' },
      { id: 'ratio.pct', name: '백분율', concept: '기준량을 100으로 둔 비율', formula: '백분율(%) = 비교하는 양 ÷ 기준량 × 100' },
      { id: 'ratio.change', name: '증감률', concept: '기준 시점 대비 변화 비율', formula: '증감률 = (비교값 − 기준값) ÷ 기준값 × 100' },
      { id: 'ratio.incdec', name: '증가율과 감소율', concept: '증가 후 감소 등 비대칭 변화', formula: 'x% 증가 후 x% 감소 → (1+x)(1−x) = 1−x²' },
      { id: 'ratio.share', name: '비중과 구성비', concept: '전체에서 부분이 차지하는 비율', formula: '구성비 = 항목 ÷ 합계 × 100' },
      { id: 'ratio.prop', name: '비례식', concept: '비의 값이 같은 두 비', formula: 'a:b = c:d ⇔ ad = bc' },
      { id: 'ratio.avg', name: '평균과 가중평균', concept: '가중치를 반영한 평균', formula: '가중평균 = Σ(값×가중치) ÷ Σ가중치' },
      { id: 'ratio.conc', name: '농도', concept: '용액 속 용질의 비율', formula: '농도(%) = 소금 ÷ 소금물 × 100' },
      { id: 'ratio.discount', name: '할인율', concept: '정가 대비 할인 비율', formula: '판매가 = 정가 × (1 − 할인율)' },
      { id: 'ratio.chain', name: '연속 증감률', concept: '여러 번의 증감이 누적된 결과', formula: '최종값 = 처음값 × (1+r₁)(1+r₂)…' },
    ],
  },
  {
    id: 'prob', area: 'num', name: '경우의 수와 확률', base: 120,
    quick: '여사건(1 − P(A가 아님))으로 계산량을 줄일 수 있는지 먼저 확인하세요.',
    tip: '순서가 중요하면 순열, 순서가 상관없으면 조합입니다.',
    mistakes: '순서 고려 여부 혼동, 중복 허용 여부 착오, 같은 것이 있는 경우 중복 계산.',
    alt: '경우의 수가 작으면 수형도(나뭇가지 그림)로 직접 세어 검산합니다.',
    types: [
      { id: 'prob.perm', name: '순열', concept: '서로 다른 n개에서 r개를 골라 일렬로 배열', formula: 'nPr = n! ÷ (n−r)!' },
      { id: 'prob.comb', name: '조합', concept: '서로 다른 n개에서 순서 없이 r개 선택', formula: 'nCr = n! ÷ (r!(n−r)!)' },
      { id: 'prob.rperm', name: '중복순열', concept: '중복을 허용하여 r개를 일렬로 배열', formula: 'nΠr = nʳ' },
      { id: 'prob.rcomb', name: '중복조합', concept: '중복을 허용하여 순서 없이 r개 선택', formula: 'nHr = (n+r−1)Cr' },
      { id: 'prob.prob', name: '확률', concept: '전체 경우 중 사건이 일어나는 비율', formula: 'P(A) = 사건 A의 경우의 수 ÷ 전체 경우의 수' },
      { id: 'prob.cond', name: '조건부 확률', concept: 'B가 일어났을 때 A가 일어날 확률', formula: 'P(A|B) = P(A∩B) ÷ P(B)' },
      { id: 'prob.apply', name: '경우의 수 응용', concept: '합의 법칙과 곱의 법칙', formula: '동시에 일어나면 곱, 따로 일어나면 합' },
    ],
  },
  {
    id: 'applied', area: 'num', name: '응용수리', base: 150,
    quick: '보기의 값을 직접 대입해 조건을 만족하는지 확인하는 역대입이 빠른 경우가 많습니다.',
    tip: '구하는 값을 x로 두고, 단위(시간·분, km·m)를 먼저 통일하세요.',
    mistakes: '단위 환산 누락, 문제에서 묻는 값이 아닌 중간값을 답으로 고르는 실수.',
    alt: '표를 그려 조건을 정리하면 식 세우기가 쉬워집니다.',
    types: [
      { id: 'applied.speed', name: '거리·속력·시간', concept: '거리 = 속력 × 시간', formula: '거리 = 속력 × 시간, 시간 = 거리 ÷ 속력' },
      { id: 'applied.work', name: '일과 작업량', concept: '전체 일을 1로 두고 단위시간 작업량 계산', formula: '함께 할 때 작업량 = 1/a + 1/b' },
      { id: 'applied.conc', name: '농도 응용', concept: '섞기 전후 소금의 양은 보존', formula: '소금 양 = 소금물 × 농도' },
      { id: 'applied.age', name: '나이 문제', concept: '시간이 흘러도 나이 차는 일정', formula: 'n년 후 나이 = 현재 나이 + n' },
      { id: 'applied.price', name: '가격과 금액', concept: '단가 × 수량 = 금액', formula: '총액 = Σ(단가 × 수량)' },
      { id: 'applied.profit', name: '손익과 할인', concept: '원가·정가·판매가의 관계', formula: '정가 = 원가 × (1+이익률), 이익 = 판매가 − 원가' },
      { id: 'applied.clock', name: '시계와 달력', concept: '시침·분침 각도와 요일 주기', formula: '분침 6°/분, 시침 0.5°/분, 요일은 7일 주기' },
      { id: 'applied.eq', name: '방정식 응용', concept: '미지수를 세워 연립방정식 풀이', formula: '조건 2개 → 미지수 2개 연립' },
      { id: 'applied.seq', name: '수열', concept: '등차·등비수열과 합', formula: '등차 aₙ=a+(n−1)d, 합 Sₙ=n(a+aₙ)/2' },
      { id: 'applied.pattern', name: '규칙 찾기', concept: '반복 주기 찾기', formula: 'n번째 항 = (n을 주기로 나눈 나머지)번째' },
      { id: 'applied.etc', name: '기타 응용 문제', concept: '최소공배수·최대공약수 응용', formula: 'LCM(a,b) = a×b ÷ GCD(a,b)' },
    ],
  },
  {
    id: 'data', area: 'data', name: '자료해석', base: 120,
    quick: '보기 중 계산 없이 판단 가능한 것(최댓값, 증감 방향)부터 확인하고, 계산이 필요한 보기는 마지막에 검토합니다.',
    tip: '단위(천 명, 억 원, %)와 각주를 먼저 확인하세요.',
    mistakes: '%와 %p 혼동, 단위 착오, 연도·항목을 잘못 읽는 실수.',
    alt: '어림셈(앞 두 자리)으로 범위를 좁힌 뒤 경계에 가까운 보기만 정밀 계산합니다.',
    types: [
      { id: 'data.table', name: '표 해석', concept: '표의 행·열 관계 파악', formula: '증감률, 비중, 평균 계산' },
      { id: 'data.graph', name: '그래프 해석', concept: '그래프의 추세와 크기 비교', formula: '기울기 = 변화량' },
      { id: 'data.bar', name: '막대그래프', concept: '항목 간 크기 비교', formula: '막대 높이 비교, 차이 계산' },
      { id: 'data.line', name: '선그래프', concept: '시간에 따른 변화 추세', formula: '전년 대비 증감 = 기울기의 부호' },
      { id: 'data.pie', name: '원그래프', concept: '전체에 대한 구성비', formula: '항목 값 = 전체 × 구성비' },
      { id: 'data.combo', name: '복합 그래프', concept: '두 지표를 함께 표시한 그래프', formula: '값과 비율을 각각의 축(범례)으로 읽기' },
      { id: 'data.multi', name: '복합 자료 분석', concept: '표와 그래프를 연결하여 해석', formula: '자료 간 공통 항목 연결' },
      { id: 'data.compare', name: '자료 비교', concept: '항목·시점 간 비교', formula: '차이, 배수, 증감 방향 비교' },
      { id: 'data.avgsum', name: '평균과 합계', concept: '합계와 평균 계산', formula: '평균 = 합계 ÷ 개수' },
      { id: 'data.rate', name: '증감률', concept: '기간 간 증감률', formula: '(비교 − 기준) ÷ 기준 × 100' },
      { id: 'data.share', name: '비중', concept: '합계 대비 항목의 비중', formula: '항목 ÷ 합계 × 100' },
      { id: 'data.stats', name: '통계', concept: '중앙값·범위·평균', formula: '범위 = 최댓값 − 최솟값' },
      { id: 'data.estimate', name: '자료 추정', concept: '주어진 관계로 빈칸 값 추정', formula: '합계 − 나머지 항목 = 빈칸' },
      { id: 'data.error', name: '자료 오류 찾기', concept: '보고서와 자료의 일치 여부 확인', formula: '보고서 문장의 수치를 자료로 검증' },
      { id: 'data.infer', name: '자료를 활용한 추론', concept: '자료를 바탕으로 조건부 추론', formula: '같은 증감률 가정 → 다음 값 = 현재 × (1+r)' },
    ],
  },
  {
    id: 'lang', area: 'lang', name: '언어·독해', base: 90,
    quick: '선택지를 먼저 훑어 확인할 키워드를 정한 뒤 지문에서 근거를 찾습니다.',
    tip: '접속어(그러나, 따라서, 즉)와 지시어(이, 그) 앞뒤에 핵심이 있습니다.',
    mistakes: '지문에 없는 배경지식으로 판단하거나, 일부만 맞는 선택지를 정답으로 고르는 실수.',
    alt: '각 문단의 중심 문장에 표시하며 읽고, 문단 요약을 이어 전체 흐름을 잡습니다.',
    types: [
      { id: 'lang.topic', name: '글의 주제 찾기', concept: '글 전체를 포괄하는 중심 생각', formula: '주제 = 글 전체를 포괄 + 지나치게 넓거나 좁지 않음' },
      { id: 'lang.key', name: '핵심 내용 파악', concept: '글쓴이가 강조하는 내용', formula: '반복 어휘·결론부 주목' },
      { id: 'lang.central', name: '중심 문장 찾기', concept: '나머지 문장이 뒷받침하는 문장', formula: '일반적 진술 vs 구체적 예시 구분' },
      { id: 'lang.detail', name: '세부 내용 파악', concept: '지문의 구체적 정보 확인', formula: '선택지 키워드 ↔ 지문 대응' },
      { id: 'lang.match', name: '내용 일치 및 불일치', concept: '지문과 선택지 대조', formula: '부분 일치·과장·인과 뒤바뀜 주의' },
      { id: 'lang.purpose', name: '글의 목적 파악', concept: '글을 쓴 의도', formula: '설명·설득·안내·제안 구분' },
      { id: 'lang.structure', name: '문단 구조 분석', concept: '글의 전개 방식', formula: '문제-해결, 비교-대조, 주장-근거, 원인-결과' },
      { id: 'lang.order', name: '문장 배열', concept: '논리적 순서로 문장 배열', formula: '접속어·지시어 단서로 앞뒤 연결' },
      { id: 'lang.insert', name: '문장 삽입', concept: '주어진 문장이 들어갈 위치', formula: '지시어·접속어가 가리키는 대상 확인' },
      { id: 'lang.blank', name: '빈칸 추론', concept: '문맥상 빈칸에 들어갈 내용', formula: '빈칸 앞뒤 문장과의 논리 관계' },
      { id: 'lang.summary', name: '요약문 완성', concept: '글 전체를 압축한 문장', formula: '핵심어 2개를 정확히 찾기' },
      { id: 'lang.premise', name: '전제와 결론', concept: '결론을 위해 필요한 숨은 전제', formula: '전제1 + 숨은 전제 → 결론' },
      { id: 'lang.infer', name: '지문을 통한 추론', concept: '지문에서 타당하게 이끌어 낼 수 있는 내용', formula: '지문 근거로 반드시 성립하는지 확인' },
      { id: 'lang.multi', name: '복수 지문 비교', concept: '두 글의 공통점·차이점 비교', formula: '각 글의 입장 요약 후 비교' },
    ],
  },
  {
    id: 'logic', area: 'logic', name: '논리·추론', base: 90,
    quick: '조건을 기호(→, ¬, >)로 바꾸고 확정 조건부터 표에 채웁니다.',
    tip: '"반드시 참"은 모든 경우에서 성립해야 하므로 반례 하나로 지울 수 있습니다.',
    mistakes: '역(q→p)과 이(¬p→¬q)를 대우(¬q→¬p)로 착각하는 실수.',
    alt: '가능한 경우가 적으면 모두 나열하여 소거법으로 확인합니다.',
    types: [
      { id: 'logic.seq', name: '수열 추론', concept: '수의 나열 규칙 발견', formula: '계차·공비·교대·피보나치 패턴' },
      { id: 'logic.rule', name: '규칙 찾기', concept: '문자·숫자 배열의 규칙', formula: '알파벳/한글 순서를 숫자로 환산' },
      { id: 'logic.figure', name: '도형 추리', concept: '도형의 회전·개수 변화 규칙', formula: '행·열 방향의 변화 규칙 분리' },
      { id: 'logic.cond', name: '조건 추리', concept: '여러 조건을 만족하는 배치 찾기', formula: '확정 조건 → 경우 나누기' },
      { id: 'logic.prop', name: '명제 추리', concept: '명제의 연결과 대우', formula: 'p→q 이면 ¬q→¬p (대우)' },
      { id: 'logic.truth', name: '참·거짓 판단', concept: '진술의 참·거짓으로 범인 찾기', formula: '거짓말하는 사람 수 가정 후 모순 확인' },
      { id: 'logic.order', name: '순서 배열', concept: '조건에 따른 순서 결정', formula: '연속·인접 조건을 블록으로 묶기' },
      { id: 'logic.relation', name: '관계 추론', concept: '대소 관계의 추이성', formula: 'A>B, B>C ⇒ A>C' },
      { id: 'logic.verbal', name: '언어 추리', concept: '단어 간 관계 유추', formula: 'A:B = C:D (같은 관계)' },
      { id: 'logic.fallacy', name: '논리적 오류 찾기', concept: '비형식적·형식적 오류', formula: '성급한 일반화, 순환논증, 후건긍정 등' },
      { id: 'logic.nec', name: '필요조건과 충분조건', concept: 'p→q일 때 p는 충분, q는 필요조건', formula: 'p⇒q: p는 q의 충분조건, q는 p의 필요조건' },
      { id: 'logic.conseq', name: '논리적 귀결', concept: '전제로부터 반드시 도출되는 결론', formula: '모든 A는 B, 모든 B는 C ⇒ 모든 A는 C' },
      { id: 'logic.counter', name: '반례 찾기', concept: '주장을 거짓으로 만드는 사례', formula: '"모든 A는 B" 의 반례 = A이면서 B가 아닌 것' },
    ],
  },
  {
    id: 'solve', area: 'solve', name: '문제해결', base: 120,
    quick: '평가 기준과 가중치를 먼저 확인하고, 명백히 탈락하는 대안부터 제거합니다.',
    tip: '모든 대안을 다 계산하지 말고 1·2위 후보만 정밀 계산하세요.',
    mistakes: '가중치 미적용, 제외 조건(필수 요건) 확인 누락.',
    alt: '항목별 차이만 비교(공통 부분 상쇄)하면 계산이 줄어듭니다.',
    types: [
      { id: 'solve.analysis', name: '상황 분석', concept: '주어진 상황에서 가능한 선택 파악', formula: '제약 조건을 모두 만족하는 경우 찾기' },
      { id: 'solve.cond', name: '조건 분석', concept: '여러 조건의 동시 충족 여부', formula: '필수 조건 → 선호 조건 순서로 필터링' },
      { id: 'solve.classify', name: '정보 분류', concept: '규칙에 따른 정보 분류·코드 해석', formula: '코드 체계를 자리별로 분해' },
      { id: 'solve.priority', name: '우선순위 결정', concept: '기준에 따른 순위 결정', formula: '총점 = Σ(점수 × 가중치)' },
      { id: 'solve.best', name: '최적 대안 선택', concept: '평가 기준에 따른 최적안', formula: '가중 합산 점수 최대' },
      { id: 'solve.decision', name: '의사결정', concept: '기대값에 의한 의사결정', formula: '기대값 = Σ(결과 × 확률)' },
      { id: 'solve.cause', name: '원인 분석', concept: '문제의 근본 원인 파악', formula: '현상 → 직접 원인 → 근본 원인' },
      { id: 'solve.solution', name: '해결방안 도출', concept: '원인에 대응하는 해결책', formula: '원인과 해결책의 대응 관계 확인' },
      { id: 'solve.resource', name: '자원 배분', concept: '제한된 자원의 최적 배분', formula: '제약 하에서 효과 합 최대화' },
    ],
  },
  {
    id: 'situ', area: 'situ', name: '상황판단', base: 90,
    quick: '규정의 단서 조항(다만, 예외)과 수치 기준(이상·초과·미만)을 먼저 표시합니다.',
    tip: '선택지의 사례를 규정의 요건에 하나씩 대입하세요.',
    mistakes: '"이상/초과", "이하/미만" 경계 처리와 예외 조항 누락.',
    alt: '규정을 표로 정리한 뒤 사례를 대입하면 실수가 줄어듭니다.',
    types: [
      { id: 'situ.law', name: '규정 및 법령 이해', concept: '규정 조문의 내용 이해', formula: '요건 → 효과, 원칙 → 예외' },
      { id: 'situ.apply', name: '규정 적용', concept: '규정을 사례에 적용하여 계산·판단', formula: '사례 정보를 규정 요건에 대입' },
      { id: 'situ.case', name: '사례 분석', concept: '사례의 쟁점과 판단', formula: '사실관계 → 쟁점 → 판단' },
      { id: 'situ.org', name: '조직 내 의사결정', concept: '조직의 목표와 절차에 맞는 결정', formula: '절차 준수 + 이해관계자 고려' },
      { id: 'situ.task', name: '업무 우선순위', concept: '마감·중요도에 따른 업무 순서', formula: '마감 임박 + 중요도 높은 업무 우선' },
      { id: 'situ.judge', name: '상황별 판단', concept: '업무 상황에서의 적절한 판단', formula: '규정 준수, 보고·공유, 책임 있는 행동' },
      { id: 'situ.response', name: '적절한 대응 방법', concept: '갈등·민원 상황 대응', formula: '경청 → 사실 확인 → 해결 → 공유' },
    ],
  },
];

export const TYPES = {};
export const GROUP = {};
for (const g of GROUPS) {
  GROUP[g.id] = g;
  for (const t of g.types) TYPES[t.id] = { ...t, group: g.id, area: g.area };
}
export const AREA = Object.fromEntries(AREAS.map((a) => [a.id, a]));
export const groupsOf = (areaId) => GROUPS.filter((g) => g.area === areaId);
export const typesOfArea = (areaId) => groupsOf(areaId).flatMap((g) => g.types.map((t) => TYPES[t.id]));

export const LEVEL_NAMES = { 1: '기초', 2: '초급', 3: '중급', 4: '상급', 5: '고급' };

// 난이도별 권장시간 (사용자 목표시간이 있으면 그것을 우선 사용)
export function recSeconds(typeId, diff, targets = {}) {
  const t = TYPES[typeId];
  const g = GROUP[t.group];
  const userT = targets[typeId]?.sec || targets[g.id]?.sec;
  const base = userT || g.base;
  const sec = base * (0.7 + 0.1 * diff);
  return Math.max(10, Math.round(sec / 5) * 5);
}
