import { Interface } from "ethers";
import { abi } from "./config";

const iface = new Interface(abi);

/** Id da campanha criada, lido do recibo. Null se o evento não estiver lá. */
export function createdCampaignId(receipt) {
  for (const log of receipt?.logs ?? []) {
    try {
      const parsed = iface.parseLog(log);
      if (parsed?.name === "CampaignCreated") return Number(parsed.args.id);
    } catch {
      /* log de outro contrato */
    }
  }
  return null;
}
