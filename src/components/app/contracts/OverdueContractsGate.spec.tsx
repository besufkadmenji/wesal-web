import { OverdueContractsGate } from "@/components/app/contracts/OverdueContractsGate";
import en from "@/config/i18n/locales/en.json";
import { ContractService } from "@/services/contract.service";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const push = vi.fn();
const location = { pathname: "/en", search: "" };
const viewer = {
  me: { user: null, provider: { id: "provider-1" } } as unknown,
  isLoggedIn: true,
};

vi.mock("@/assets/icons/contracts/popup/clock.svg", () => ({
  default: (props: object) => <svg {...props} />,
}));
vi.mock("@/assets/icons/close.svg", () => ({
  default: (props: object) => <svg {...props} />,
}));
vi.mock("@/hooks/useDict", () => ({ useDict: () => en }));
vi.mock("@/hooks/useMe", () => ({ useMe: () => viewer }));
vi.mock("@/hooks/use.app.router", () => ({ useAppRouter: () => ({ push }) }));
vi.mock("next/navigation", () => ({
  usePathname: () => location.pathname,
  useSearchParams: () => new URLSearchParams(location.search),
}));
vi.mock("@/services/contract.service", () => ({
  ContractService: { overdue: vi.fn() },
}));

const renderGate = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <OverdueContractsGate />
    </QueryClientProvider>,
  );

describe("OverdueContractsGate (S4-19 reminder, 1amdj41mqxk)", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    push.mockReset();
    location.pathname = "/en";
    location.search = "";
    vi.mocked(ContractService.overdue).mockReset();
    vi.mocked(ContractService.overdue).mockResolvedValue([
      { id: "contract-1675", publicId: 101675 },
      { id: "contract-1700", publicId: 101700 },
    ] as never);
  });
  afterEach(cleanup);

  it("reminds the provider of the oldest overdue contract", async () => {
    renderGate();
    expect(await screen.findByText(en.contracts.overdueTitle)).toBeVisible();
    expect(screen.getByText(/101675/)).toBeVisible();
    expect(
      screen.getByText(en.contracts.overdueProviderDescription),
    ).toBeVisible();
  });

  it("can be closed, and stays closed for that contract this session", async () => {
    const first = renderGate();
    await screen.findByText(/101675/);
    await userEvent.click(
      screen.getByRole("button", { name: en.common.close }),
    );
    expect(screen.queryByText(/101675/)).toBeNull();
    first.unmount();

    renderGate();
    // The next overdue contract still gets its own reminder.
    expect(await screen.findByText(/101700/)).toBeVisible();
    expect(screen.queryByText(/101675/)).toBeNull();
  });

  it("opening the details counts as closing it", async () => {
    const first = renderGate();
    await screen.findByText(/101675/);
    await userEvent.click(
      screen.getByRole("button", { name: en.contracts.overdueDetails }),
    );
    expect(push).toHaveBeenCalledWith("/contracts?contractId=contract-1675");
    first.unmount();

    // e.g. after closing the sheet or opening the chat from it
    location.pathname = "/en/conversations/conversation-1";
    renderGate();
    expect(await screen.findByText(/101700/)).toBeVisible();
    expect(screen.queryByText(/101675/)).toBeNull();
  });

  it("is hidden on that contract's details", async () => {
    location.pathname = "/en/contracts";
    location.search = "contractId=contract-1675";
    renderGate();
    await vi.waitFor(() => expect(ContractService.overdue).toHaveBeenCalled());
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(screen.queryByText(en.contracts.overdueTitle)).toBeNull();
  });
});
