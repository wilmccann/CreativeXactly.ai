import { settledRx } from "../../base44/shared/compliance.ts";
import type { AdvertiserContext, SleepMetadata, SleepProduct } from "../../base44/shared/types.ts";

export const DEFAULT_CONTEXT: AdvertiserContext = {
  advertiserName: "", campaignObjective: "Conversion", creativeStyle: "UGC", hasTikTokPixel: "No",
  hasProductCatalog: "No", activeSKUs: "10–100", runningSmartPlus: "No",
};
export const DEFAULT_METADATA: SleepMetadata = {
  productTypeId: "", productName: "", fdaNumber: "", rxOtc: "Unsure", evidence: "Unsure", contentSource: "Brand",
  paidPartnershipLabel: "Unsure", expertFeatured: "None", fdaProofUploaded: "Unsure", targets18Plus: "Unsure", claimText: "",
};
/** Rx/OTC is settled by the product type, unless the spreadsheet lists both. */
export function defaultRx(p: SleepProduct): SleepMetadata["rxOtc"] {
  return settledRx(p) ?? "Unsure";
}
