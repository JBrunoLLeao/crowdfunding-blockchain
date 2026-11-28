import { Interface, ZeroAddress } from "ethers";
import { describe, expect, it } from "vitest";
import { abi } from "./config";
import { createdCampaignId } from "./tx";

describe("createdCampaignId", () => {
  it("lê o id da campanha criada no recibo", () => {
    const iface = new Interface(abi);
    const encoded = iface.encodeEventLog(iface.getEvent("CampaignCreated"), [
      7n,
      ZeroAddress,
      "Titulo",
      10n,
      123n,
      2,
    ]);
    expect(createdCampaignId({ logs: [encoded] })).toBe(7);
  });

  it("ignora recibo sem o evento", () => {
    expect(createdCampaignId({ logs: [] })).toBeNull();
    expect(createdCampaignId(null)).toBeNull();
  });
});
