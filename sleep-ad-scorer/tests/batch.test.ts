import { describe, expect, it } from "vitest";
import { readBatch, resultsCsv, TEMPLATE } from "../src/lib/batch.ts";

describe("batch CSV", () => {
  it("reads its own template", () => {
    const { items, error } = readBatch(TEMPLATE);
    expect(error).toBeUndefined();
    expect(items.map((i) => i.status)).toEqual(["pending", "pending"]);
    expect(items[0].metadata).toMatchObject({ fdaNumber: "K123456", rxOtc: "OTC", targets18Plus: "Yes" });
    expect(items[1].metadata).toMatchObject({ contentSource: "Paid or gifted creator", paidPartnershipLabel: "No" });
    expect(items.flatMap((i) => i.warnings)).toEqual([]);
  });
  it("skips bad rows and warns about unknown values", () => {
    const { items } = readBatch("image_url,product_type,advertiser_name,evidence\nhttps://x.com/a.png,Nope,Acme,\nnot-a-url,Forehead cooling,Acme,\nhttps://x.com/a.png,Forehead cooling,Acme,maybe\n");
    expect(items.map((i) => i.status)).toEqual(["skipped", "skipped", "pending"]);
    expect(items[2].warnings).toHaveLength(1);
    expect(resultsCsv(items).split("\r\n")[0]).toContain("image_url");
  });
  it("needs the two key columns", () => expect(readBatch("a,b\n1,2").error).toMatch(/product_type/));
});
