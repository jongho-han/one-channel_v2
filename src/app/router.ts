import { $, focusElement, scrollToTop } from '../core/dom';
import { MENU_GROUPS, SCREEN_BY_ID } from '../data/menu';
import { checkScreenEntry } from '../features/entryCheck';
import { stepsOf } from '../screens/stepFlow/stepRules';
import { STEP_FLOWS } from '../screens/stepFlows';
import { freshScreenState, state, type Page, type Route } from '../state/store';
import { closeModal } from '../ui/modal';
import { render } from './render';

/* 라우터 ================================================================ */
export function navigate(page: Page, screenId: string | null = null): void {
  state.history.push(state.route);
  state.route = { page, screenId };
  if (page === 'screen') state.screen = freshScreenState();
  pushBrowserEntry();
  showNewPage();
}

/** 앱바 뒤로·취소 버튼: 이전 화면, 없으면 메인 */
export function goBack(): void {
  const previous = state.history.pop();
  if (!previous) return navigate('home');
  returnTo(previous);
}

/** 브라우저(휴대폰) 뒤로가기: 이전 화면으로. 기록을 새로 쌓지 않고, 돌아갈 화면이 없으면 메인 */
export function browserBack(): void {
  closeModal();   // 열린 팝업은 닫고 이전 화면으로
  const previous = state.history.pop();
  if (previous) return returnTo(previous);
  if (state.route.page !== 'home') returnTo({ page: 'home', screenId: null });
}

function returnTo(route: Route): void {
  if (state.route.page === 'login') state.pendingScreenId = null;   // 로그인하지 않고 돌아가면 이어서 열 화면 취소
  state.route = route;
  if (route.page === 'screen') state.screen = freshScreenState();
  showNewPage();
}

/** 화면 이동마다 브라우저 기록을 하나 쌓아 뒤로가기가 사이트를 떠나지 않고 이전 화면으로 오게 함 */
function pushBrowserEntry(): void {
  try {
    window.history.pushState({ app: true }, '');
  } catch {
    /* 기록을 쓸 수 없는 환경: 앱바 뒤로 버튼만 사용 */
  }
}

/** 새 화면을 그린 뒤 맨 위로 올리고 초점을 화면 제목(h1)으로 옮김 (KWCAG 9번 초점 이동) */
export function showNewPage(): void {
  render();
  scrollToTop();
  focusElement($('#main h1') || $('#main'));
  checkScreenEntry(() => navigate('home'));   // 진입 확인 팝업이 있는 화면 (닫으면 제목으로 초점 복귀)
}

/** 문서 제목: 「화면 이름 (진행 단계) | 1Depth | 서비스명」 (KWCAG 15번 제목 제공) */
export function documentTitle(): string {
  const service = 'iM라이프 사이버창구';
  const { page, screenId } = state.route;
  if (page === 'home')  return service;
  if (page === 'all')   return `전체메뉴 | ${service}`;
  if (page === 'login') return `로그인 | ${service}`;

  const screen = SCREEN_BY_ID[screenId ?? ''];
  const flow = state.screen.flow;
  const steps = screen.screenType === 'T3' ? stepsOf(STEP_FLOWS[screen.id]) : null;
  const step = steps && flow ? ` (${flow.step + 1}/${steps.length} ${steps[flow.step]})` : '';
  return `${screen.depth3}${step} | ${MENU_GROUPS[screen.depth1].label} | ${service}`;
}

/** 업무 화면 열기: 로그인이 필요한 화면이면 로그인 화면을 먼저 보여줌 */
export function openScreen(screenId: string): void {
  const screen = SCREEN_BY_ID[screenId];
  if (!screen) return;
  if (screen.authLevel !== 'A0' && !state.isLoggedIn) {
    state.pendingScreenId = screenId;
    return navigate('login');
  }
  navigate('screen', screenId);
}

/** 햄버거 버튼: 전체메뉴가 열려 있으면 닫고 이전 화면으로 */
export function toggleAllMenu(): void {
  if (state.route.page === 'all') goBack();
  else navigate('all');
}
