import { fireEvent, render, screen, within } from '@testing-library/react';
import { AllMenuPage } from '../../../src/pages/AllMenuPage';
import { HomePage } from '../../../src/pages/HomePage';
import { LoginPage } from '../../../src/pages/LoginPage';
import { ScreenFrame } from '../../../src/pages/ScreenPage';

const noop = () => {};

describe('HomePage', () => {
  test('비로그인: 로그인 카드, 할 일 없음', () => {
    render(<HomePage isLoggedIn={false} search={() => []} onOpen={noop} announce={noop} />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('보험 업무, 찾지 말고 물어보세요');
    expect(screen.getByRole('heading', { name: '로그인하고 바로 처리하세요' })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: '지금 확인이 필요해요' })).toBeNull();
  });

  test('로그인: 인사·내 보험 요약·할 일·공지', () => {
    render(<HomePage isLoggedIn search={() => []} onOpen={noop} announce={noop} />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('홍길동님, 무엇을 도와드릴까요?');
    expect(screen.getByText('보유계약').nextElementSibling?.textContent).toBe('8건');
    expect(screen.getByRole('heading', { name: '지금 확인이 필요해요' })).toBeTruthy();
    expect(screen.getAllByRole('button', { name: /공지|안내/ }).some(button => button.dataset.notice === 'n10')).toBe(true);
  });

  test('바로가기 추가 버튼: 앞에 iM 심볼(장식) + 글자', () => {
    render(<HomePage isLoggedIn={false} search={() => []} onOpen={noop} announce={noop} />);
    const button = screen.getByRole('button', { name: '바로가기 추가' });
    expect(button.dataset.action).toBe('open-shortcut');
    expect(button.textContent).toBe('바로가기 추가');
    const symbol = button.firstElementChild;
    expect(symbol?.tagName.toLowerCase()).toBe('svg');
    expect(symbol?.classList.contains('logo-symbol')).toBe(true);
    expect(symbol?.getAttribute('aria-hidden')).toBe('true');
  });
  test('자주 찾는 업무: 업무별 색 타일 아이콘 8개(장식), 메뉴명 버튼', () => {
    render(<HomePage isLoggedIn={false} search={() => []} onOpen={noop} announce={noop} />);
    const buttons = Array.from(document.querySelectorAll<HTMLElement>('.quick .q'));
    expect(buttons.map(button => button.textContent)).toEqual(['보험금 청구', '내 계약 조회', '보험료 납입', '보험계약대출', '연말정산 증명서', '주소·연락처 변경', '숨은 보험금 찾기', '자동이체 변경']);
    const tones = buttons.map(button => button.querySelector('.ic')?.className);
    expect(tones).toEqual(['ic tone-green', 'ic tone-sky', 'ic tone-orange', 'ic tone-indigo', 'ic tone-pink', 'ic tone-gray', 'ic tone-mint', 'ic tone-purple']);
    buttons.forEach(button => expect(button.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true'));
  });

  test('고객센터: 청구서류 받기 옆 자주하는질문(FAQ) — 회사 홈페이지 새 창 링크', () => {
    render(<HomePage isLoggedIn={false} search={() => []} onOpen={noop} announce={noop} />);
    const faq = screen.getByRole('link', { name: /^자주하는질문\(FAQ\)\s?\(새 창\)$/ });
    expect(faq.getAttribute('href')).toBe('https://www.imlifeins.co.kr/BB/BB_A010.do');
    expect(faq.getAttribute('target')).toBe('_blank');
    expect(faq.getAttribute('rel')).toBe('noopener noreferrer');
    expect(faq.className).toBe('btn sm');
    const claimDocs = screen.getByRole('button', { name: '청구서류 받기' });
    expect(claimDocs.nextElementSibling).toBe(faq);
  });
});

describe('AllMenuPage', () => {
  test('2Depth 펼침 상태·누르면 알림·검색 필터', () => {
    const { container } = render(<AllMenuPage openSections={new Set(['대출|보험계약대출'])} announce={noop} />);
    const open = container.querySelector('.acc.open');
    expect(open?.getAttribute('data-key')).toBe('대출|보험계약대출');
    const header = open?.querySelector('.acc-h') as HTMLButtonElement;
    expect(header.getAttribute('aria-expanded')).toBe('true');
    expect(header.dataset.action).toBe('toggle-menu-section');

    fireEvent.input(screen.getByLabelText('메뉴 이름으로 찾기'), { target: { value: 'zzzz' } });
    expect((document.getElementById('amNone') as HTMLElement).hidden).toBe(false);
    fireEvent.input(screen.getByLabelText('메뉴 이름으로 찾기'), { target: { value: '증명서' } });
    const visible = [...container.querySelectorAll<HTMLElement>('#amList li')].filter(item => !item.hidden);
    expect(visible.length).toBeGreaterThan(0);
    expect(visible.every(item => item.dataset.n?.includes('증명서'))).toBe(true);
  });
});

test('LoginPage: 이어서 열 화면 안내와 인증수단', () => {
  render(<LoginPage pendingTitle="계약종합현황" />);
  expect(screen.getByText('계약종합현황').closest('p')?.textContent).toBe('계약종합현황 화면은 본인 확인 후 이용할 수 있습니다.');
  expect(screen.getByRole('button', { name: /간편인증/ }).dataset).toMatchObject({ action: 'login', method: '간편인증' });
});

test('ScreenFrame: 좌측 메뉴 현재 화면·경로·인증 배지·본문', () => {
  render(<ScreenFrame screen={{ id: 'PY-05', depth1: '보험', depth2: '보험금청구/신청', depth3: '중도인출 신청', screenType: 'T3', authLevel: 'A2', bizType: '지급', target: '계약자' }}>
    <p>본문</p>
  </ScreenFrame>);
  const nav = screen.getByRole('navigation', { name: '보험' });
  expect(within(nav).getByRole('button', { current: 'page' }).textContent).toBe('중도인출 신청');
  expect(screen.getByRole('navigation', { name: '현재 위치' }).textContent).toContain('보험금청구/신청');
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('중도인출 신청');
  expect(screen.getByText('추가인증 필요')).toBeTruthy();
  expect(screen.getByText('신청하신 금액은 본인 명의 계좌로 입금됩니다.')).toBeTruthy();
  expect(document.getElementById('sbody')?.textContent).toBe('본문');
});
