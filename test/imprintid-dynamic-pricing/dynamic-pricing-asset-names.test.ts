import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

const extensionRoot = new URL("../../extensions/imprintid-dynamic-pricing/", import.meta.url);

test("the theme block uses collision-safe storefront asset names", async () => {
  const [block, client] = await Promise.all([
    readFile(new URL("blocks/dynamic-pricing.liquid", extensionRoot), "utf8"),
    readFile(new URL("assets/imprintid-dynamic-pricing-bundle.js", extensionRoot), "utf8"),
  ]);

  assert.match(block, /'imprintid-dynamic-pricing-bundle\.js' \| asset_url/);
  assert.doesNotMatch(block, /'dynamic-pricing\.js' \| asset_url/);
  assert.doesNotMatch(client, /^import\s/m);
  assert.match(client, /function readSignedV2Quote/);
  assert.match(client, /"quoteId"/);
  assert.match(client, /"issuedAtServer"/);
  assert.match(client, /catalog\.productColors && catalog\.productColors\.length/);
});

test("quote forms keep named fields and validate before submission", async () => {
  const [block, client, styles] = await Promise.all([
    readFile(new URL("blocks/dynamic-pricing.liquid", extensionRoot), "utf8"),
    readFile(new URL("assets/dynamic-pricing.js", extensionRoot), "utf8"),
    readFile(new URL("assets/dynamic-pricing.css", extensionRoot), "utf8"),
  ]);

  for (const name of ["name", "email", "quantity", "message", "website"]) {
    assert.match(block, new RegExp(`name=["']${name}["']`));
  }
  assert.match(client, /ensureInquiryFieldNames/);
  assert.match(client, /reportValidity\(\)/);
  assert.match(styles, /min-height:\s*48px/);
  assert.match(styles, /min-height:\s*50px/);
});

test("unconfigured products expose Request Quote and Request Info modals while keeping Add to Cart hidden", async () => {
  const { JSDOM } = await import("jsdom");
  const dom = new JSDOM(
    `<!DOCTYPE html><html><body><main>
      <div data-section-id="sec-unpriced" id="shopify-section-sec-unpriced">
        <div data-imprintid-pricing-test-root
          data-sku="RTIC-UNPRICED"
          data-variant-id="2001"
          data-variant-sku="RTIC-UNPRICED"
          data-variant-available="true"
          data-product-gid="gid://shopify/Product/8438070000001"
          data-shopify-product-id="8438070000001"
          data-section-id="sec-unpriced"
          data-variant-map="{&quot;2001&quot;:{&quot;sku&quot;:&quot;RTIC-UNPRICED&quot;,&quot;available&quot;:true}}"
          data-proxy-path="/apps/imprintid-pricing/pricing"
          data-show-breakdown="false">
          <p data-imprintid-pricing-unavailable hidden>Dynamic pricing is currently unavailable for this product.</p>
          <div data-imprintid-pricing-unavailable-actions hidden>
            <button type="button" data-imprintid-pricing-request-quote data-unavailable-quote>Request Quote</button>
            <button type="button" data-imprintid-pricing-request-info data-unavailable-info>Request Info</button>
          </div>
          <p data-imprintid-pricing-loading hidden></p>
          <div data-imprintid-pricing-panel hidden>
            <form data-imprintid-pricing-form novalidate>
              <input type="number" data-imprintid-pricing-quantity min="1" step="1">
              <p data-imprintid-pricing-quantity-error hidden></p>
              <div data-imprintid-pricing-color-wrap hidden><select data-imprintid-pricing-color></select></div>
              <fieldset data-imprintid-pricing-decoration-fieldset>
                <select data-imprintid-pricing-colors><option value="1">1</option></select>
                <select data-imprintid-pricing-locations><option value="1">1</option></select>
                <input type="checkbox" data-imprintid-pricing-reverse-side>
                <div data-imprintid-pricing-reverse-artwork-wrap hidden><input type="checkbox" data-imprintid-pricing-reverse-artwork></div>
                <input type="checkbox" data-imprintid-pricing-repeat-order>
              </fieldset>
              <div data-imprintid-pricing-options></div>
              <select data-imprintid-pricing-production></select>
              <p data-imprintid-pricing-production-hint></p>
            </form>
            <div data-imprintid-pricing-result>
              <span data-imprintid-pricing-list-unit></span><span data-imprintid-pricing-net-unit></span><span data-imprintid-pricing-total></span>
              <p data-imprintid-pricing-tier-note></p>
              <table data-imprintid-pricing-tier-table hidden><tbody data-imprintid-pricing-tier-table-body></tbody></table>
              <details data-imprintid-pricing-breakdown><dl data-imprintid-pricing-breakdown-list></dl></details>
            </div>
            <p data-imprintid-pricing-error hidden></p>
            <div data-imprintid-pricing-actions>
              <button type="button" data-imprintid-pricing-add-to-cart disabled></button>
              <button type="button" data-imprintid-pricing-request-quote>Request Quote</button>
              <button type="button" data-imprintid-pricing-request-info>Request Info</button>
              <p data-imprintid-pricing-add-to-cart-status></p>
            </div>
          </div>
          <dialog data-imprintid-pricing-info-modal>
            <form data-imprintid-pricing-info-form>
              <input type="text" name="name" value="Alex"><input type="email" name="email" value="alex@example.com">
              <textarea name="message">Question</textarea><input type="text" name="website" value="">
              <button type="submit">Send</button>
              <p data-imprintid-pricing-info-error hidden></p><p data-imprintid-pricing-info-success hidden></p>
            </form>
          </dialog>
          <dialog data-imprintid-pricing-quote-modal>
            <form data-imprintid-pricing-quote-form>
              <input type="text" name="name" value="Alex"><input type="email" name="email" value="alex@example.com">
              <input type="number" name="quantity" value="250"><textarea name="message">Need rush</textarea>
              <input type="text" name="website" value="">
              <button type="submit">Submit</button>
              <p data-imprintid-pricing-quote-error hidden></p><p data-imprintid-pricing-quote-success hidden></p>
            </form>
          </dialog>
        </div>
      </div>
    </main></body></html>`,
    { url: "https://example-shop.myshopify.com/products/rtic-unpriced", runScripts: "outside-only" },
  );

  const w = dom.window;
  (globalThis as unknown as { window: typeof w }).window = w;
  globalThis.document = w.document as unknown as Document;
  (w as unknown as { ImprintIdPricingStrings: Record<string, string> }).ImprintIdPricingStrings = {};
  (globalThis as unknown as { AbortController: typeof AbortController }).AbortController = w.AbortController;
  (globalThis as unknown as { CustomEvent: typeof CustomEvent }).CustomEvent = w.CustomEvent;

  // Polyfill <dialog>.showModal / close for jsdom
  let openedModals = 0;
  for (const dlg of Array.from(w.document.querySelectorAll("dialog"))) {
    (dlg as unknown as { showModal: () => void }).showModal = () => {
      dlg.setAttribute("open", "");
      openedModals++;
    };
    (dlg as unknown as { close: () => void }).close = () => {
      dlg.removeAttribute("open");
    };
  }

  (globalThis as unknown as { fetch: typeof fetch }).fetch = (async (input: unknown) => {
    const url = String(input);
    if (url.includes("policyOnly")) {
      return { ok: true, status: 200, json: async () => ({ ok: true, data: { enforcement: { state: "bypass" } } }) } as Response;
    }
    return {
      ok: false,
      status: 404,
      json: async () => ({ ok: false, error: { code: "PRICING_PROFILE_NOT_FOUND", message: "Not configured" } }),
    } as Response;
  }) as typeof fetch;

  await import(`../../extensions/imprintid-dynamic-pricing/assets/dynamic-pricing.js?t=${Date.now()}-${Math.random()}`);
  const root = w.document.querySelector("[data-imprintid-pricing-test-root]") as HTMLElement;
  root.removeAttribute("data-imprintid-pricing-test-root");
  root.setAttribute("data-imprintid-pricing", "");
  const ImprintIdPricing = (w as unknown as { ImprintIdPricing: { PricingBlock: new (r: Element) => unknown } }).ImprintIdPricing;
  new ImprintIdPricing.PricingBlock(root);

  await new Promise((r) => setTimeout(r, 120));

  assert.equal(root.hidden, false, "block remains visible when theme has no native buy buttons");
  assert.equal((root.querySelector("[data-imprintid-pricing-panel]") as HTMLElement).hidden, true, "config panel stays hidden");
  assert.equal((root.querySelector("[data-imprintid-pricing-add-to-cart]") as HTMLButtonElement).disabled, true, "Add to Cart stays disabled");
  assert.equal((root.querySelector("[data-imprintid-pricing-unavailable-actions]") as HTMLElement).hidden, false, "unavailable Quote/Info actions are visible");

  (root.querySelector("[data-unavailable-quote]") as HTMLButtonElement).click();
  assert.equal((root.querySelector("[data-imprintid-pricing-quote-modal]") as HTMLElement).hasAttribute("open"), true, "Quote modal opens in unavailable state");

  (root.querySelector("[data-unavailable-info]") as HTMLButtonElement).click();
  assert.equal((root.querySelector("[data-imprintid-pricing-info-modal]") as HTMLElement).hasAttribute("open"), true, "Info modal opens in unavailable state");
  assert.equal(openedModals, 2);
});
