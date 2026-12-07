import { PageRegistry } from "../../js/page-registry.js";
import { activateView } from "../../shared/dom.js";

PageRegistry.register("home", () => {
  activateView("portalPage");
  document.title = "KeeCharlotte — Life Portfolio";
});

PageRegistry.registerTemplate("home", "features/home/index.html");
