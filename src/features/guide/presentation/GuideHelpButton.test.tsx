import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { GuideHelpButton } from "./GuideHelpButton";

afterEach(cleanup);

test("'?'를 누르면 onClick만 부르고 누르기를 받는 부모(근처 추천 카드 등)로 올라가지 않는다", () => {
  const onClick = vi.fn();
  const onParentClick = vi.fn();
  render(
    <div onClick={onParentClick}>
      <GuideHelpButton ariaLabel="서울 미래유산 도움말" onClick={onClick} />
    </div>
  );
  const button = screen.getByRole("button", { name: "서울 미래유산 도움말" });

  fireEvent.click(button);

  expect(onClick).toHaveBeenCalledOnce();
  expect(onParentClick).not.toHaveBeenCalled();
  expect(button).toHaveAttribute("aria-haspopup", "dialog");
});
