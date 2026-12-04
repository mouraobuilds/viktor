const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const test = require("node:test");

const context = { URL };
vm.runInNewContext(
  fs.readFileSync(
    path.join(__dirname, "..", "shared", "navigation-policy.js"),
    "utf8",
  ),
  context,
);
const { shouldBlockLink, shouldBlockForm } = context.ViktorNavigationPolicy;

const currentUrl = "https://example.com/article?mode=read";

test("blocks an unmodified same-tab link to another web document", () => {
  assert.equal(
    shouldBlockLink({ currentUrl, href: "/another-page", target: "_self" }),
    true,
  );
});

test("allows same-document fragment links and ordinary in-page navigation", () => {
  assert.equal(shouldBlockLink({ currentUrl, href: "#section" }), false);
  assert.equal(
    shouldBlockLink({
      currentUrl,
      href: "https://example.com/article?mode=read#section",
    }),
    false,
  );
});

test("does not block links that open a new browsing context or download a file", () => {
  assert.equal(
    shouldBlockLink({ currentUrl, href: "/another-page", target: "_blank" }),
    false,
  );
  assert.equal(
    shouldBlockLink({ currentUrl, href: "/report.pdf", download: true }),
    false,
  );
});

test("preserves browser modified clicks and non-primary pointer navigation", () => {
  for (const modifier of ["ctrlKey", "metaKey", "shiftKey", "altKey"]) {
    assert.equal(
      shouldBlockLink({ currentUrl, href: "/another-page", [modifier]: true }),
      false,
      modifier,
    );
  }
  assert.equal(
    shouldBlockLink({ currentUrl, href: "/another-page", button: 1 }),
    false,
  );
});

test("does not block external-protocol links or malformed destinations", () => {
  assert.equal(
    shouldBlockLink({ currentUrl, href: "mailto:focus@example.com" }),
    false,
  );
  assert.equal(
    shouldBlockLink({ currentUrl, href: "http://[malformed" }),
    false,
  );
});

test("blocks only current-context form submissions that navigate to another web document", () => {
  assert.equal(
    shouldBlockForm({ currentUrl, action: "/submit", target: "_self" }),
    true,
  );
  assert.equal(
    shouldBlockForm({ currentUrl, action: "/submit", target: "_blank" }),
    false,
  );
  assert.equal(
    shouldBlockForm({
      currentUrl,
      action: "/submit",
      submitterTarget: "_blank",
    }),
    false,
  );
  assert.equal(
    shouldBlockForm({
      currentUrl,
      action: "/submit",
      target: "_blank",
      submitterTarget: "_self",
    }),
    true,
  );
  assert.equal(shouldBlockForm({ currentUrl, action: "#section" }), false);
});

test("uses submitter formaction when deciding whether a form leaves the protected document", () => {
  assert.equal(
    shouldBlockForm({
      currentUrl,
      action: "/same-page",
      submitterAction: "/leave",
    }),
    true,
  );
  assert.equal(
    shouldBlockForm({
      currentUrl,
      action: "/leave",
      submitterAction: "/article?mode=read",
    }),
    false,
  );
});
