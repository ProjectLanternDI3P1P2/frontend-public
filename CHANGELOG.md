# Changelog

## [0.10.0](https://github.com/ProjectLanternDI3P1P2/frontend-public/compare/v0.9.0...v0.10.0) (2026-12-26)


### Added

* **account:** split hero statistics and achievements ([255f0e4](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/255f0e4f4a526b7bf49d999e9f0becffe960b1d0))
* **achievements:** animate the unlocked card glow ([0c96e69](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/0c96e69f668c8de6b8de56474a1d406e945a4f84))
* **achievements:** move golden rays around unlocked cards ([b08e1cb](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/b08e1cb947236247e0f968af563821d3e9137be9))
* **ui:** add a signed-in account menu to the header ([f50d483](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/f50d483c5f6b0089d60a7b481ee8e72ad211b914))
* **ui:** align the public site with the game shell ([4c84cde](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/4c84cde9f2d859f3916e44a649f8fa2c260175ce))


### Fixed

* **account:** clarify locked achievements and missing statistics ([41e1aab](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/41e1aabc87ec5c2d8c3b40ade360fc2133b1a72b))
* **account:** keep achievement lighting static and hide unmeasured hero stats ([7ff2113](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/7ff2113c705745359778e097b0e7992220d30c0d))
* **account:** keep public dates and achievements in English ([b5508bd](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/b5508bdf24666765fcd212558cef55440f808814))
* **account:** localize run labels and compact achievement details ([138f0a3](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/138f0a394e3dbef9c1cd6a0cf8dfc34f709ae3d8))
* **account:** restore legacy achievement bookmarks after hydration ([c4de27f](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/c4de27f5d367b9e5c97d1d0264462b5ce83f06b3))
* **auth:** align sign-in screens and redirect protected tabs on logout ([d9e58c6](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/d9e58c6eaca6b1b61536fba8522f257649231a86))
* **auth:** preserve protected routes through sign-in ([208360c](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/208360ca2bf1cbb73f56443024af0d92f520576b))
* **auth:** restore new Keycloak sessions in open tabs ([2b457d7](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/2b457d705ba2fcda05490cb378c5e3b726975981))
* **auth:** restore the shared Keycloak session on navigation ([62b4e99](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/62b4e9935904d5e28fa0da6a8d28ee85416f1456))
* **auth:** return to the public home after signing out ([6dc03a3](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/6dc03a305a7bb476abac25665ce49e0174a2c205))
* **auth:** sign out open tabs when the Keycloak session ends ([300aebe](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/300aebeb1d34c97b34aae10b95a5dd7599de64c7))
* **frontend-public:** remove remaining middle-dot separators ([5ddd338](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/5ddd338355f7cb7c25bffb802ad06eca69fdbcaa))
* **leaderboard:** hide unavailable details and coverage summary ([0c37519](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/0c375197c31001ac12fca2b55597db25e44aa901))
* **leaderboard:** remove middle dots from hero detail titles ([9c47c14](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/9c47c1476e60bda4b28d168378f10edb61015709))
* **profile:** remove middle dots from hero card headings ([8763706](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/8763706b9e136a6c1a29ba7cbb10f67564de5cd3))


### Changed

* **statistics:** use catalogue keys for explorer navigation ([10004a7](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/10004a7bc6ae02d06cbb068d16ac7cf2a5bd3de5))

## [0.9.0](https://github.com/ProjectLanternDI3P1P2/frontend-public/compare/v0.8.0...v0.9.0) (2026-12-25)


### Added

* **leaderboard:** browse 312 statistics and 36 achievements by hero ([209415e](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/209415e933ee85f8067ff8ab04f9a3e62138d4f4))
* **leaderboard:** browse 312 statistics and separate hero and account achievements ([93de0ae](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/93de0ae7da5b0487096aad9daf359ead64803eca))
* **leaderboard:** publier les statistiques et les journaux de succès ([ec1b976](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/ec1b9763681f5453f04d93b1e2bdcb6cd0218bf5))
* **leaderboard:** separate ranking periods and refresh private achievements ([f949bcf](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/f949bcf0dee6a3efd203458341e1f317927b85e8))
* **leaderboard:** show personal hero and account achievements separately ([39aa5ec](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/39aa5ecc7803b96594ae6d7749a52d9de42f2ea7))


### Fixed

* **leaderboard:** keep profile references public and separate career progress ([cfa1d31](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/cfa1d317d96bc0b43d0213854db366213274b606))
* **leaderboard:** load account achievements on the first sign-in ([a9f365d](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/a9f365d222774cb89ebd1d97f0be6dbc5695d989))
* **leaderboard:** load account achievements on the first sign-in ([7159405](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/7159405d46f1377b996ef40bf40ea15ace97b111))
* **leaderboard:** open the requested achievement section after sign-in ([cc1b292](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/cc1b29219aeb0c78189cdfaaecbb994617a626aa))

## [0.8.0](https://github.com/ProjectLanternDI3P1P2/frontend-public/compare/v0.7.1...v0.8.0) (2026-12-24)


### Added

* **leaderboard:** afficher les périodes et les succès personnels ([2653ea3](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/2653ea3f62df753be473f9426f086d8f13c0a255))
* **leaderboard:** describe all published achievement conditions ([6ababa5](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/6ababa50a82e838175c9609750967bc89b82521e))
* **leaderboard:** show group history and statistics coverage (lot A) ([d4c2234](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/d4c22340dea23896e4ec2e36c8792d05d0975748))
* **leaderboard:** show personal achievements and confirmed ranking periods ([fe7ae08](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/fe7ae080d0bf7ffc7c259981201aff556ffcba80))
* **leaderboard:** show score coverage, solo and group counters and party history ([5298109](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/5298109997378635bcef6417cf2e0b841b66d41b))


### Fixed

* clear the open SonarCloud issues ([26fbdd4](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/26fbdd4d0f735c2164fae5f0343846ea6fd0c9e8))
* **leaderboard:** compare rank changes to the previous publication ([04e6757](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/04e675784fbb198b0bb07783c2c86c0160e4223d))
* **leaderboard:** distinguish missing hero creation dates from activity ([1f08651](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/1f086512ec8b383e83bf3df1bb1b8b78d646a847))


### Changed

* **account:** follow the naming convention of caught errors ([5cacafd](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/5cacafdde5fa01e27ae24ae985420803f812d1e3))
* **home:** announce the room messages with a live region ([60f9fea](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/60f9fea0e51961afde3b2c7e2bd458f872114e98))
* **home:** drop the redundant list role of the hero classes ([5381cf8](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/5381cf83ab51bb5497b3417d0e7ed4011dbb2404))
* **home:** extract the frame of the gate from the drawing ([d51f5a2](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/d51f5a2d8f074f9555006132e5adafef17048c13))
* **home:** mark the canvas as presentational instead of hiding it ([bcef31b](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/bcef31b29d2b34eb4aca24df706da8720ade9d13))
* **home:** name the facing row of the hero instead of nesting ternaries ([9c32fdd](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/9c32fddf4609e0c25366208f802e021076c84ec8))
* **home:** name the scale of the room instead of nesting ternaries ([0f45cbf](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/0f45cbf0d621cfcdf43e5e68e4671061e9964814))
* **home:** sort what stands in the room in its own statement ([0b6ffd0](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/0b6ffd0d99ff6854d56d28fd0ad4d6c6aa5ae12c))
* **leaderboard:** drop the redundant list role of the podium ([14325f8](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/14325f88ab6cd2e43246d5d1064a535945d9f979))
* **profile:** build the page title without nested ternaries ([aea8532](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/aea8532fdb713d3462ed25618dae66c8b54d8066))
* **rules:** drop the redundant list role of the stages ([410ba16](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/410ba163c33ff5011ae4bcfd3fe80860f387e98d))

## [0.7.1](https://github.com/ProjectLanternDI3P1P2/frontend-public/compare/v0.7.0...v0.7.1) (2026-12-18)


### Fixed

* **player:** modification chemin + secret ([b3c86e7](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/b3c86e75536cd3bc36a961ca7918cc1e00b38f75))

## [0.7.0](https://github.com/ProjectLanternDI3P1P2/frontend-public/compare/v0.6.1...v0.7.0) (2026-12-18)


### Added

* **seo:** list the game in the sitemap and stop disallowing /game/ ([b1dfb3f](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/b1dfb3f53368cf322ba154a8267f7a7953d01a80))
* **seo:** serve robots.txt and sitemap.xml from the public site ([d4bf0a0](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/d4bf0a006a5da39bf67a4dc014865a31e56aad1e))
* **seo:** serve robots.txt and sitemap.xml from the public site ([d0ee737](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/d0ee737d025fff4f0ec63e456d30b568e969f450))


### Fixed

* **profile:** open My profile on first sign-in without a hero ([13d8d9d](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/13d8d9dd75c12760aaa23ed9eddd4f5636e1f46b))
* **profile:** open My profile on first sign-in without a hero ([95adce8](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/95adce80b59dc8bfbe35b99a02f34f06f7df1dc5))


### Changed

* **seo:** serve robots.txt and sitemap.xml as static files ([95e9427](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/95e9427d51d547506a39452e96c7a0ca69fafc1e))

## [0.6.1](https://github.com/ProjectLanternDI3P1P2/frontend-public/compare/v0.6.0...v0.6.1) (2026-12-17)


### Fixed

* Remove syntax directive from Dockerfile ([b6e7f00](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/b6e7f00ea1068a90dc40e3c0912cf454cfc83885))

## [0.6.0](https://github.com/ProjectLanternDI3P1P2/frontend-public/compare/v0.5.0...v0.6.0) (2026-12-17)


### Added

* **leaderboard:** open player profiles and filter full run history ([07115cd](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/07115cd8e6989b4a1bf55a692e57ef94cedad283))
* **leaderboard:** open player profiles and filter full run history ([b5de189](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/b5de1897b44b1cd21101d9247ce3d4e5531a9330))
* **leaderboard:** stand the first three heroes on a podium ([0d5ce7b](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/0d5ce7b8d60bea7d2034e79e583eae00ad4a12e8))
* **leaderboard:** unify public profiles and run history with SSR ([9994536](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/99945365d5b280f49a144a2f81c0a913b073caa4))
* **leaderboard:** unify public profiles and run history with SSR ([cb399e5](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/cb399e5b5f3dd6e5d99f6e50391ca04a9b5e46be))
* redraw the public site and add a leaderboard podium ([8d6237b](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/8d6237b276f9d536d8a26a16f81b4d8d41a7f1b0))
* redraw the public site from the game's own art ([17f5ccd](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/17f5ccda401b28907bf81bfbf5b339342ecaff2e))


### Fixed

* **ui:** keep a single set of progress bar styles ([b389477](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/b3894777a17165c86e90853bd27135c8a975be44))

## [0.5.0](https://github.com/ProjectLanternDI3P1P2/frontend-public/compare/v0.4.0...v0.5.0) (2026-12-16)


### Added

* **leaderboard:** refresh completed games and wins on hero profiles ([0ac298b](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/0ac298b418cdd6c1f41f3235cb66555f0b5b49c7))
* **leaderboard:** refresh completed games and wins on hero profiles ([87f1959](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/87f19594c33063018efc81e8e4c33988579c1e75))
* **leaderboard:** show personal ranks inside and outside the top 50 ([b580569](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/b580569de6f5339e41d21a6e6cc0957428af5675))
* **leaderboard:** show personal ranks inside and outside the top 50 ([bcfeb78](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/bcfeb78e05004b24968953256d08d9701d3b2ccb))
* **leaderboard:** show published scores and sort by catalogue statistics ([f775ea3](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/f775ea3fa7aec313362c03ce48a0e759a458233c))
* **leaderboard:** show published scores and sort by the ranking catalogue ([f55de5b](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/f55de5b00fff83a8ed9dd6323aa3ce0a2f559745))


### Fixed

* address all 12 SonarCloud issues in the public frontend ([9d797fd](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/9d797fda0d91311a776b40ed472702d993dcae9e))
* **leaderboard:** improve accessible markup, keyboard scrolling and pagination ([2dd2ddf](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/2dd2ddfd70afc4e58abc13abf267b5a088dee5c0))
* **leaderboard:** label the statistics refresh status ([1551c72](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/1551c728149cc49c825739e733fa7094c6bb44c9))
* **leaderboard:** publish the Cypress result after reading the previous counts ([d42ee2f](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/d42ee2f55de79f174d71e0f993a3c501898f9899))
* **leaderboard:** select the linked class during server rendering ([9e3a4f2](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/9e3a4f2bc3a5fc4d816cb4f50fa5734dbde52a16))
* **leaderboard:** select the linked class during server rendering ([53dcf36](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/53dcf36b2965eaf729c4b8b7e70b0546dde2a22d))
* **leaderboard:** signal ranking updates between pages ([d73d163](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/d73d16362dc5d5e3796464776abf43e3f7c4f664))
* **leaderboard:** signal ranking updates between pages ([6ad6a1b](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/6ad6a1b8b7b5f3254ed77646ef13ac8c37dc8ec0))
* **leaderboard:** use native ordered list values for hero ranks ([7e72cb9](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/7e72cb980109b5b8efadde84ed9e1d83d6255a3e))
* **leaderboard:** use native output for refresh status ([82b7e14](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/82b7e14ef25e11758386e08becc67e78a8d028bb))

## [0.4.0](https://github.com/ProjectLanternDI3P1P2/frontend-public/compare/v0.3.1...v0.4.0) (2026-12-15)


### Added

* **leaderboard:** display the reported dungeon starts count ([0ccc42b](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/0ccc42b3f370f60b4dda98e81e5d78d9fdda3e86))
* **leaderboard:** display the reported dungeon starts count ([88ee20d](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/88ee20dcb507010cd5e7d8b44998691a3aff9518))
* **leaderboard:** show a reported zero lobby count ([c36a6f5](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/c36a6f54219cfb632966209fc4471a3734bbcf6f))
* **leaderboard:** show a reported zero lobby count ([bedab8c](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/bedab8c327a06fe48bf1c948937d554080ec703e))


### Fixed

* **leaderboard:** show reported lobby zeros in demo data ([a88b5a2](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/a88b5a21b301214fe265c35d3815229df0a208ee))

## [0.3.1](https://github.com/ProjectLanternDI3P1P2/frontend-public/compare/v0.3.0...v0.3.1) (2026-12-10)


### Fixed

* **frontend:** resolve gateway configuration in production ([ff4fab1](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/ff4fab10c616c2d2295ab895a86aba16a07e76d5))
* **frontend:** resolve gateway configuration in production ([300e5ac](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/300e5ac245c859663dab4ac762f88feb51466706))

## [0.3.0](https://github.com/ProjectLanternDI3P1P2/frontend-public/compare/v0.2.0...v0.3.0) (2026-12-10)


### Added

* **auth:** sign in on the public site with Keycloak ([870ec92](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/870ec928ad0631cba72d0c417010d91deaa4be11))
* **leaderboard:** explain update delay above the table ([373135e](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/373135e99885d105e814a2bbdf1856964a5e6fe3))
* **leaderboard:** make ranking controls available without sign-in ([f97e205](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/f97e20556cbb005b2ae61dd72ddbde6b263bd42b))
* **leaderboard:** move hero statistics to a dedicated page ([a4511ad](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/a4511adea7929dc6a8487656876a50bbc4f676e9))
* **leaderboard:** show metrics for the selected sort ([e1f7cb1](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/e1f7cb1b408587649ac7a457c14eb992ffc576e6))
* **leaderboard:** show the rank comparison period ([04dc130](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/04dc13092923cb2d127f90468a6d693ee9d4208a))
* **leaderboard:** unify public ranking and personal statistics ([bcdc328](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/bcdc32821b2c60eade68de133d66c19be3e9cda5))
* unifier le classement sur le site public ([9007550](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/90075503e9ec5d7c7399562ba7191219afb2e490))


### Fixed

* **gateway:** use an HTTPS base to resolve relative URLs ([3ce3ff6](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/3ce3ff6d92594ed40dec3619fd8507412d31f4ee))
* **leaderboard:** center ranks inside podium medals ([f529928](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/f52992881c4e406a8d026cd47e2dc3ef4628fac0))
* **leaderboard:** display dates in the browser time zone ([6e4bbea](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/6e4bbea401eb4991ce1f55404996899adba11ff1))
* **leaderboard:** keep results visible during reloads ([329bd13](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/329bd138518ee8f2ac8e02b10e3dea44fb7ee4c8))
* **leaderboard:** make the remaining XP track visible ([48fcf3f](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/48fcf3fc05d0d84494e860228617f9d281790cac))
* **leaderboard:** show 50 heroes per page ([015db73](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/015db7375a44c9838243edebab95e3caff64671e))
* **leaderboard:** show one decimal for win rates ([67b224a](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/67b224a0888cf3c906eed925128c2f5caed6eb76))
* **leaderboard:** use an SVG information icon ([96bbb3e](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/96bbb3eb4c8dbd1dc67b05ef77e6334dae416a28))


### Changed

* **leaderboard:** remove the score facts drawer ([191f3ed](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/191f3ed9c03cf8c75918d8c65e59b20d91f65b24))

## [0.2.0](https://github.com/ProjectLanternDI3P1P2/frontend-public/compare/v0.1.0...v0.2.0) (2026-11-27)


### Added

* **telemetry:** relay browser events to container logs ([3f4a849](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/3f4a8493de3036a548ad724bfdd434984835b2fe))
* **telemetry:** relay browser events to JSON container logs ([400450b](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/400450bf8bcb4a1d30ea4269ba8ecb3684be9cd6))
* **ui:** add medieval fantasy component library ([28e12cf](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/28e12cf1bcdf21cbd3faafc3cde0932468468d40))


### Fixed

* **cd:** use the shared workflow that signs before any pull ([3949336](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/3949336d2f56e5f9e9eeec9b90b0634e082b57f7))
* **cd:** use the shared workflow that signs before any pull ([4cf6f45](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/4cf6f4523c551dc66c4be6d9620dce293700afbc))
* **ci:** pin corrected Harbor verification workflow ([14d57e3](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/14d57e38e7d5c84acc05cdb22ecb2f9bf2ce9ea1))
* **ci:** pin corrected Harbor workflow ([9fc8380](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/9fc838036d92acf3e23bfc297c1c03a35b382558))
* **ci:** pin reusable workflow revision ([ada1326](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/ada132639954f8d8f4f109b5bb47b052a6398ef9))
* **ci:** prebuild frontend image before Harbor push ([8a991f9](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/8a991f91379341662c64f9715193d2207cc2ae99))
* **ci:** prebuild image outside restricted network ([f7968d7](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/f7968d7c8c23a83a47a4a37432b357ec8faf3427))
* **security:** patch frontend image and dependencies ([8dd625d](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/8dd625d1b2f537f1b93587bee32956fe590dc79f))
* **security:** patch frontend image and dependencies ([203a6f3](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/203a6f301825e6233487fa1dc02200ab9cdffc1b))
* **security:** resolve frontend SonarCloud findings ([9756ac7](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/9756ac7da867b29715c6e8fa476271343ab0c2cf))
* **security:** resolve frontend SonarCloud findings ([c04887f](https://github.com/ProjectLanternDI3P1P2/frontend-public/commit/c04887f113fc7b6c70374f288116d3f7495adee0))
