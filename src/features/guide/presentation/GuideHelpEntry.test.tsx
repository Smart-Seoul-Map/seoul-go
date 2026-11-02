import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { GUIDE_HELP_MESSAGES_KO } from "../config/guideHelpMessages.ko";
import { GUIDE_QUESTION_MAX_LENGTH } from "../domain/guideKeywordSearch";
import { GuideHelpEntry } from "./GuideHelpEntry";

afterEach(cleanup);

function renderEntry() {
  const onOpen = vi.fn();
  const onAsk = vi.fn();
  const onInputFocus = vi.fn();
  render(<GuideHelpEntry onOpen={onOpen} onAsk={onAsk} onInputFocus={onInputFocus} />);
  const input = screen.getByRole("textbox", { name: GUIDE_HELP_MESSAGES_KO.inputLabel });

  return { onOpen, onAsk, onInputFocus, input, form: input.closest("form")! };
}

test("말풍선 아이콘을 누르면 패널을 연다", () => {
  const { onOpen, onAsk } = renderEntry();

  fireEvent.click(screen.getByRole("button", { name: GUIDE_HELP_MESSAGES_KO.openButton }));

  expect(onOpen).toHaveBeenCalledOnce();
  expect(onAsk).not.toHaveBeenCalled();
});

test("입력칸에 포커스가 가면 onInputFocus를 부른다(AI 준비를 미리 시작, 후속 2 D1)", () => {
  const { onOpen, onAsk, onInputFocus, input } = renderEntry();

  fireEvent.focus(input);

  expect(onInputFocus).toHaveBeenCalledOnce();
  expect(onOpen).not.toHaveBeenCalled();
  expect(onAsk).not.toHaveBeenCalled();
});

test("입력하고 Enter로 보내면 친 문장을 그대로 넘기고 입력창을 비운다", () => {
  const { onOpen, onAsk, input, form } = renderEntry();

  fireEvent.change(input, { target: { value: " 다트가 안 돼! " } });
  // 한 줄 입력 form에서 Enter는 form 제출이다.
  fireEvent.submit(form);

  expect(onAsk).toHaveBeenCalledExactlyOnceWith(" 다트가 안 돼! ");
  expect(onOpen).not.toHaveBeenCalled();
  expect(input).toHaveValue("");
});

test("보내기 버튼으로도 보낸다", () => {
  const { onAsk, input } = renderEntry();

  fireEvent.change(input, { target: { value: "서울에디션이 뭐야" } });
  fireEvent.click(screen.getByRole("button", { name: GUIDE_HELP_MESSAGES_KO.submit }));

  expect(onAsk).toHaveBeenCalledExactlyOnceWith("서울에디션이 뭐야");
  expect(input).toHaveValue("");
});

test("공백만 있으면 보내지 않는다", () => {
  const { onAsk, input, form } = renderEntry();

  fireEvent.change(input, { target: { value: "   " } });
  expect(screen.getByRole("button", { name: GUIDE_HELP_MESSAGES_KO.submit })).toBeDisabled();
  fireEvent.submit(form);

  expect(onAsk).not.toHaveBeenCalled();
});

test("입력 form은 PostHog 자동 수집에서 빠지고 100자까지만 받는다", () => {
  const { input, form } = renderEntry();

  expect(form).toHaveClass("ph-no-capture");
  expect(input).toHaveAttribute("maxlength", String(GUIDE_QUESTION_MAX_LENGTH));
});
