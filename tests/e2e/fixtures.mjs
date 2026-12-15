import { test as base, expect } from "@playwright/test";

/*
 * Every spec except site-intro.spec.mjs starts as a visitor who has already
 * seen this session's opening intro, so the intro never covers the page under
 * test. site-intro.spec.mjs imports @playwright/test directly to see it.
 */
export async function skipSiteIntro(target) {
  await target.addInitScript(() => {
    window.sessionStorage.setItem("keecharlotte:site-intro-seen", "1");
  });
}

export const test = base.extend({
  context: async ({ context }, use) => {
    await skipSiteIntro(context);
    await use(context);
  },
});

export { expect };
