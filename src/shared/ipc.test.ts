import { describe, expect, it } from "vitest";
import { formatRuntimeSummary, IPC_CHANNELS } from "./ipc";

describe("shared IPC contract", () => {
  it("exposes a stable runtime info channel name", () => {
    expect(IPC_CHANNELS.GET_RUNTIME_INFO).toBe("app:getRuntimeInfo");
  });

  it("formats runtime summary cleanly", () => {
    expect(
      formatRuntimeSummary({
        appName: "linzer-examples-desktop",
        platform: "linux",
        electron: "35.0.0",
        chrome: "134.0.0",
        node: "22.14.0",
      })
    ).toBe("linzer-examples-desktop (linux) · Electron 35.0.0 · Node 22.14.0");
  });
});
