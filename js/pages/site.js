/* Site-level pages that do not belong to an Ability category. */
PageRegistry.register("home", () => {
  activateView("portalPage");
  document.title = "KeeCharlotte — Life Portfolio";
});

PageRegistry.register("about", () => {
  activateView("aboutPage");
  document.title = "About me — KeeCharlotte";
});