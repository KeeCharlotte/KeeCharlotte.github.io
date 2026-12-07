import { PageRegistry } from "../../js/page-registry.js";
import { activateView } from "../../shared/dom.js";

PageRegistry.register("about", () => {
  activateView("aboutPage");
  document.title = "About me — KeeCharlotte";
});

PageRegistry.registerTemplate("about", "features/about/index.html");
