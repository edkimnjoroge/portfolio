(function () {
  "use strict";

  var languageStorageKey = "edkimnjoroge-language";
  var themeStorageKey = "edkimnjoroge-theme";
  var fallbackLanguage = "en";
  var currentLanguage = fallbackLanguage;
  var currentPortfolioMode = "software";
  var currentTheme = "dark";
  var currentMediaItems = [];
  var currentMediaIndex = 0;
  var currentSearchQuery = "";

  function getPreferredLanguage() {
    var stored = window.localStorage.getItem(languageStorageKey);
    if (stored === "en" || stored === "de") return stored;
    var browserLanguage = (navigator.language || "").toLowerCase();
    return browserLanguage.startsWith("de") ? "de" : fallbackLanguage;
  }

  function setStoredLanguage(language) {
    window.localStorage.setItem(languageStorageKey, language);
  }

  function getPreferredTheme() {
    var stored = window.localStorage.getItem(themeStorageKey);
    return stored === "light" ? "light" : "dark";
  }

  function setStoredTheme(theme) {
    window.localStorage.setItem(themeStorageKey, theme === "light" ? "light" : "dark");
  }

  function applyTheme(theme) {
    currentTheme = theme === "light" ? "light" : "dark";
    document.body.classList.toggle("light", currentTheme === "light");
    document.body.setAttribute("data-theme", currentTheme);
  }

  function getNavControlsContainer() {
    return document.getElementById("site-nav-controls");
  }

  function getLanguageControlsContainer() {
    return document.getElementById("site-header-language") || getNavControlsContainer();
  }

  function escapeHtml(value) {
    return String(value === undefined || value === null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getByPath(source, path) {
    return path.split(".").reduce(function (value, key) {
      return value ? value[key] : undefined;
    }, source);
  }

  function translate(value, language) {
    if (typeof value === "string") return value;
    if (value && typeof value === "object") {
      if (value[language]) return value[language];
      if (value[fallbackLanguage]) return value[fallbackLanguage];
    }
    return "";
  }

  function getPortfolioLabel(key, language) {
    if (!window.portfolioData || !window.portfolioData.labels) return "";
    return translate(window.portfolioData.labels[key], language);
  }

  function getPortfolioModeContent(language) {
    var content = window.siteContent[language] || window.siteContent[fallbackLanguage];
    return currentPortfolioMode === "creative" ? content.creative : content.projects;
  }

  function getFilterLabel(filterKey, language) {
    var filters = (window.portfolioData && window.portfolioData.filters) || [];
    for (var i = 0; i < filters.length; i++) {
      if (filters[i].key === filterKey) return translate(filters[i].label, language);
    }
    return "";
  }

  function findPortfolioItem(slug) {
    var items = (window.portfolioData && window.portfolioData.items) || [];
    for (var i = 0; i < items.length; i++) {
      if (items[i].slug === slug) return items[i];
    }
    return null;
  }

  function getPortfolioModeForItem(item) {
    return item && item.section === "creative" ? "creative" : "software";
  }

  function getCurrentModeIndex(item) {
    var items = getFilteredPortfolioItems();
    for (var i = 0; i < items.length; i++) {
      if (items[i].slug === item.slug) return i + 1;
    }
    return 1;
  }

  function getModalBox() {
    return $(".resumo_fn_modalbox");
  }

  function applyBackgroundImages(root) {
    var scope = root ? $(root) : $(document);
    scope.find("*[data-bg-img]").each(function () {
      var el = this;
      var bg = $(el).attr("data-bg-img");
      if (!bg) return;
      $(el).css({ backgroundImage: "url(" + bg + ")" });
      /* Round 8 skeleton handoff: shimmer placeholder crossfades out
         once the cover actually loads (or errors, so it never sticks). */
      var holder = el.closest ? el.closest(".img_holder") : null;
      if (holder && !holder.classList.contains("img-loaded")) {
        var probe = new Image();
        probe.onload = probe.onerror = function () { holder.classList.add("img-loaded"); };
        probe.src = bg;
        if (probe.complete) holder.classList.add("img-loaded");
      }
    });
  }

  /* ---------- LANGUAGE SWITCHER ---------- */

  function renderLanguageSwitcher(lang) {
    var controls = getLanguageControlsContainer();
    if (!controls) return;

    var switcher = document.getElementById("site-language-switcher");
    if (!switcher) {
      switcher = document.createElement("div");
      switcher.id = "site-language-switcher";
      switcher.className = "site-language-switcher";
      switcher.innerHTML =
        '<button class="lang-btn" data-lang="en" type="button">EN</button>' +
        '<button class="lang-btn" data-lang="de" type="button">DE</button>';
      controls.appendChild(switcher);

      var buttons = switcher.querySelectorAll(".lang-btn");
      for (var i = 0; i < buttons.length; i++) {
        (function (btn) {
          btn.addEventListener("click", function () {
            setStoredLanguage(btn.getAttribute("data-lang"));
            renderPage(btn.getAttribute("data-lang"));
          });
        })(buttons[i]);
      }
    }

    var allBtns = switcher.querySelectorAll(".lang-btn");
    for (var j = 0; j < allBtns.length; j++) {
      if (allBtns[j].getAttribute("data-lang") === lang) {
        allBtns[j].classList.add("active");
      } else {
        allBtns[j].classList.remove("active");
      }
    }
  }

  function renderThemeSwitcher(theme) {
    var controls = getNavControlsContainer();
    if (!controls) return;

    var switcher = document.getElementById("site-theme-switcher");
    if (!switcher) {
      switcher = document.createElement("div");
      switcher.id = "site-theme-switcher";
      switcher.className = "site-theme-switcher";
      switcher.setAttribute("role", "group");
      switcher.setAttribute("aria-label", "Theme switcher");
      switcher.innerHTML =
        '<button class="theme-btn" data-theme="dark" type="button" aria-label="Use dark theme">Dark</button>' +
        '<button class="theme-btn" data-theme="light" type="button" aria-label="Use light theme">Light</button>';
      controls.appendChild(switcher);

      var buttons = switcher.querySelectorAll(".theme-btn");
      for (var i = 0; i < buttons.length; i++) {
        (function (btn) {
          btn.addEventListener("click", function () {
            var nextTheme = btn.getAttribute("data-theme") === "light" ? "light" : "dark";
            setStoredTheme(nextTheme);
            applyTheme(nextTheme);
            renderThemeSwitcher(nextTheme);
          });
        })(buttons[i]);
      }
    }

    var allBtns = switcher.querySelectorAll(".theme-btn");
    for (var j = 0; j < allBtns.length; j++) {
      var isActive = allBtns[j].getAttribute("data-theme") === theme;
      allBtns[j].classList.toggle("active", isActive);
      allBtns[j].setAttribute("aria-pressed", isActive ? "true" : "false");
    }
  }

  /* ---------- TRANSLATE ALL data-i18n ELEMENTS ---------- */

  function translatePage(lang) {
    var content = window.siteContent[lang] || window.siteContent[fallbackLanguage];

    var i18nEls = document.querySelectorAll("[data-i18n]");
    for (var i = 0; i < i18nEls.length; i++) {
      var path = i18nEls[i].getAttribute("data-i18n");
      var text = getByPath(content, path);
      if (typeof text === "string") i18nEls[i].textContent = text;
    }

    var htmlEls = document.querySelectorAll("[data-i18n-html]");
    for (var h = 0; h < htmlEls.length; h++) {
      var hPath = htmlEls[h].getAttribute("data-i18n-html");
      var html = getByPath(content, hPath);
      if (typeof html === "string") htmlEls[h].innerHTML = html;
    }

    // Moving placeholders for contact form
    var placeholders = document.querySelectorAll(".moving_placeholder[data-i18n]");
    for (var p = 0; p < placeholders.length; p++) {
      var pPath = placeholders[p].getAttribute("data-i18n");
      var pText = getByPath(content, pPath);
      if (typeof pText === "string") placeholders[p].textContent = pText;
    }

    document.title = "Edwin Njoroge | " + content.site.pageTitles.home;
  }

  /* ---------- BIOGRAPHY ---------- */

  function renderBiography(lang) {
    var content = window.siteContent[lang] || window.siteContent[fallbackLanguage];

    var aboutLeft = document.querySelector(".resumo_fn_about_info .about_left");
    if (aboutLeft) {
      aboutLeft.innerHTML =
        "<table><tbody>" +
        "<tr><th>Name</th><th>" + content.home.heroName + "</th></tr>" +
        '<tr><th>Email</th><th><a href="mailto:' + content.contact.emailValue + '">' + content.contact.emailValue + "</a></th></tr>" +
        "</tbody></table>";
    }

    var cvLink = document.querySelector(".resumo_fn_cv_btn a");
    if (cvLink) {
      cvLink.setAttribute("href", "assets/cv/Edwin_Njoroge_CV.pdf");
      var textSpan = cvLink.querySelector("span:not(.icon)");
      if (textSpan) textSpan.textContent = content.home.ctas.primary;
    }

    var paragraphsContainer = document.getElementById("about-paragraphs");
    if (paragraphsContainer && content.about && content.about.paragraphs) {
      var html = "";
      for (var i = 0; i < content.about.paragraphs.length; i++) {
        html += '<p class="desc" style="margin-top:' + (i > 0 ? "15px" : "0") + ';">' + content.about.paragraphs[i] + "</p>";
      }
      paragraphsContainer.innerHTML = html;
    }
  }

  /* ---------- EXPERIENCE ---------- */

  function renderExperience(lang) {
    var content = window.siteContent[lang] || window.siteContent[fallbackLanguage];
    var expContainer = document.querySelector("#tab1 .resumo_fn_boxed_list ul");
    if (!expContainer) return;

    var html = "";
    var exp = content.resume.experience;
    for (var i = 0; i < exp.length; i++) {
      var item = exp[i];
      var pointsHtml = "";
      for (var p = 0; p < item.points.length; p++) {
        pointsHtml += '<li style="margin-bottom:5px;font-size:15px;line-height:1.6;">' + item.points[p] + "</li>";
      }
      html +=
        '<li><div class="item"><div class="item_top"><h5>' + item.company + "</h5><span>( " + item.period + " )</span></div>" +
        "<h3>" + item.role + "</h3>" +
        '<ul style="margin-top:10px;padding-left:20px;list-style-type:disc;">' + pointsHtml + "</ul></div></li>";
    }
    expContainer.innerHTML = html;
  }

  /* ---------- EDUCATION ---------- */

  function renderEducation(lang) {
    var content = window.siteContent[lang] || window.siteContent[fallbackLanguage];
    var eduContainer = document.querySelector("#tab2 .resumo_fn_boxed_list ul");
    if (!eduContainer) return;

    var html = "";
    var edu = content.resume.education;
    for (var i = 0; i < edu.length; i++) {
      html +=
        '<li><div class="item"><div class="item_top"><h5>' + edu[i].org + "</h5><span>( " + edu[i].period + " )</span></div>" +
        "<h3>" + edu[i].title + "</h3></div></li>";
    }
    eduContainer.innerHTML = html;
  }

  /* ---------- SKILLS ---------- */

  function renderSkills(lang) {
    var content = window.siteContent[lang] || window.siteContent[fallbackLanguage];
    var skillsContainer = document.getElementById("tab3");
    if (!skillsContainer) return;

    var html = '<div class="resumo_fn_skills_groups" style="display:flex;flex-direction:column;gap:25px;margin-bottom:25px;">';
    var groups = content.resume.skillGroups;
    for (var g = 0; g < groups.length; g++) {
      html += '<div class="skills_group">';
      html += '<h4 style="margin-bottom:12px;font-size:15px;text-transform:uppercase;letter-spacing:1px;color:var(--mc);">' + groups[g].title + "</h4>";
      html += '<div class="skills_chips" style="display:flex;flex-wrap:wrap;gap:8px;">';
      for (var s = 0; s < groups[g].items.length; s++) {
        html += '<span class="skill_chip">' + groups[g].items[s] + "</span>";
      }
      html += "</div></div>";
    }
    html += "</div>";
    html += '<div class="resumo_fn_desc" style="margin-top:20px;border-top:1px solid rgba(255,255,255,0.08);padding-top:20px;"><p>' + content.resume.summary + "</p></div>";
    skillsContainer.innerHTML = html;
  }

  /* ---------- PORTFOLIO HELPERS ---------- */

  function normalizeSearch(value) {
    return String(value || "").toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  }

  function portfolioSearchText(item) {
    var parts = [
      translate(item.title, "en"), translate(item.title, "de"),
      translate(item.stackOrTools, "en"), translate(item.stackOrTools, "de"),
      translate(item.role, "en"), translate(item.role, "de"),
      getFilterLabel(item.categories[0], "en"), getFilterLabel(item.categories[0], "de"),
      item.year
    ];
    return normalizeSearch(parts.join(" "));
  }

  function getFilteredPortfolioItems() {
    var pData = window.portfolioData;
    if (!pData || !pData.items) return [];

    var targetSection = currentPortfolioMode === "creative" ? "creative" : "projects";
    var items = [];
    var query = normalizeSearch(currentSearchQuery);

    for (var i = 0; i < pData.items.length; i++) {
      if (pData.items[i].section !== targetSection) continue;
      if (query && portfolioSearchText(pData.items[i]).indexOf(query) === -1) continue;
      items.push(pData.items[i]);
    }

    return items;
  }

  function updatePortfolioHeading(lang) {
    var titleNode = document.getElementById("portfolio-section-title");
    if (!titleNode) return;

    var modeContent = getPortfolioModeContent(lang);
    if (modeContent && modeContent.title) {
      titleNode.textContent = modeContent.title;
    }
  }

  function buildPortfolioCard(item, index, lang) {
    var categoryLabel = getFilterLabel(item.categories[0], lang);
    var title = translate(item.title, lang);
    var mediaCount = item.gallery && item.gallery.length ? item.gallery.length : 0;
    var itemClass = "item modal_item";
    if (item.previewType === "video") itemClass += " modal_item--video";

    return (
      '<div class="' + itemClass + '" data-index="' + index + '">' +
        '<div class="img_holder">' +
          '<img src="img/thumb/square.jpg" alt="' + escapeHtml(title) + '">' +
          '<span class="img-skeleton" aria-hidden="true"></span>' +
          '<div class="abs_img" data-bg-img="' + escapeHtml(item.coverImage) + '"></div>' +
          (item.previewType === "video" ? '<span class="portfolio_card_play" aria-hidden="true"></span>' : "") +
          (mediaCount ? '<span class="portfolio_card_count">' + escapeHtml(mediaCount + " " + getPortfolioLabel(mediaCount === 1 ? "mediaCountOne" : "mediaCount", lang)) + "</span>" : "") +
        "</div>" +
        '<div class="title_holder">' +
          "<p>" + escapeHtml(categoryLabel) + "</p>" +
          '<h3><a href="#" class="portfolio-title-link" data-index="' + index + '" title="' + escapeHtml(title) + '" aria-label="' + escapeHtml(title) + '">' + escapeHtml(title) + "</a></h3>" +
        "</div>" +
        '<div class="fn__hidden">' + buildPortfolioModal(item, lang) + "</div>" +
      "</div>"
    );
  }

  function buildPortfolioMeta(item, lang) {
    var labels = {
      role: getPortfolioLabel("role", lang),
      stackOrTools: getPortfolioLabel("stackOrTools", lang),
      outcome: getPortfolioLabel("outcome", lang),
      year: getPortfolioLabel("year", lang)
    };

    return (
      '<div class="portfolio_modal_meta">' +
        '<div class="portfolio_modal_meta_item">' +
          '<span class="portfolio_modal_meta_label">' + escapeHtml(labels.role) + "</span>" +
          '<span class="portfolio_modal_meta_value">' + escapeHtml(translate(item.role, lang)) + "</span>" +
        "</div>" +
        '<div class="portfolio_modal_meta_item">' +
          '<span class="portfolio_modal_meta_label">' + escapeHtml(labels.stackOrTools) + "</span>" +
          '<span class="portfolio_modal_meta_value">' + escapeHtml(translate(item.stackOrTools, lang)) + "</span>" +
        "</div>" +
        '<div class="portfolio_modal_meta_item">' +
          '<span class="portfolio_modal_meta_label">' + escapeHtml(labels.outcome) + "</span>" +
          '<span class="portfolio_modal_meta_value">' + escapeHtml(translate(item.outcome, lang)) + "</span>" +
        "</div>" +
        '<div class="portfolio_modal_meta_item">' +
          '<span class="portfolio_modal_meta_label">' + escapeHtml(labels.year) + "</span>" +
          '<span class="portfolio_modal_meta_value">' + escapeHtml(item.year) + "</span>" +
        "</div>" +
      "</div>"
    );
  }

  function buildGalleryMedia(entry, lang) {
    var type = entry.type || "image";
    var caption = translate(entry.caption, lang);
    var alt = translate(entry.alt, lang) || caption;
    var watchLabel = getPortfolioLabel("watch", lang);
    var downloadLabel = getPortfolioLabel("download", lang);

    if (type === "video") {
      return (
        '<video controls preload="metadata"' + (entry.poster ? ' poster="' + escapeHtml(entry.poster) + '"' : "") + ">" +
          '<source src="' + escapeHtml(entry.src) + '" type="video/mp4">' +
          escapeHtml(caption) +
        "</video>"
      );
    }

    if (type === "embed") {
      return (
        '<button class="portfolio_gallery_external" type="button">' +
          (entry.poster ? '<img src="' + escapeHtml(entry.poster) + '" alt="' + escapeHtml(alt) + '">' : '<span class="portfolio_gallery_external_text">' + escapeHtml(watchLabel) + "</span>") +
          '<span class="portfolio_gallery_play" aria-hidden="true"></span>' +
        "</button>"
      );
    }

    if (type === "file") {
      return (
        '<a class="portfolio_gallery_file" href="' + escapeHtml(entry.src) + '" target="_blank" rel="noreferrer">' +
          '<span class="portfolio_gallery_file_icon" aria-hidden="true"></span>' +
          '<span>' + escapeHtml(downloadLabel) + "</span>" +
        "</a>"
      );
    }

    return (
      '<button class="portfolio_gallery_image_button" type="button">' +
        '<img src="' + escapeHtml(entry.src) + '" alt="' + escapeHtml(alt) + '" loading="lazy" decoding="async" onload="this.classList.add(\'is-loaded\')" onerror="this.classList.add(\'is-loaded\')">' +
      "</button>"
    );
  }

  function isViewableMedia(entry) {
    var type = entry && (entry.type || "image");
    return type === "image" || type === "video" || type === "embed";
  }

  function getViewableMediaItems(item) {
    var gallery = (item && item.gallery) || [];
    var media = [];
    for (var i = 0; i < gallery.length; i++) {
      if (isViewableMedia(gallery[i])) media.push(gallery[i]);
    }
    return media;
  }

  function getViewableIndex(item, galleryIndex) {
    var gallery = (item && item.gallery) || [];
    var index = 0;
    for (var i = 0; i < gallery.length; i++) {
      if (!isViewableMedia(gallery[i])) continue;
      if (i === galleryIndex) return index;
      index++;
    }
    return 0;
  }

  function buildPortfolioGallery(item, lang) {
    if (!item.gallery || !item.gallery.length) return "";

    var html = '<div class="portfolio_modal_section">';
    html += '<h4 class="portfolio_section_heading">' + escapeHtml(getPortfolioLabel("gallery", lang)) + "</h4>";
    html += '<div class="portfolio_gallery_grid">';

    for (var i = 0; i < item.gallery.length; i++) {
      var image = item.gallery[i];
      var mediaType = image.type || "image";
      var canOpen = mediaType === "image" || mediaType === "embed";
      html +=
        '<figure class="portfolio_gallery_item portfolio_gallery_item--' + escapeHtml(mediaType) + '"' + (canOpen ? ' data-gallery-open="' + i + '"' : "") + ">" +
          '<div class="portfolio_gallery_media">' +
            buildGalleryMedia(image, lang) +
          "</div>" +
          '<figcaption class="portfolio_gallery_caption">' + escapeHtml(translate(image.caption, lang)) + "</figcaption>" +
        "</figure>";
    }

    html += "</div></div>";
    return html;
  }

  function buildPortfolioLinks(item, lang) {
    if (!item.links || !item.links.length) return "";

    var html = '<div class="portfolio_modal_section">';
    html += '<h4 class="portfolio_section_heading">' + escapeHtml(getPortfolioLabel("links", lang)) + "</h4>";
    html += '<div class="portfolio_links_list">';

    for (var i = 0; i < item.links.length; i++) {
      var link = item.links[i];
      if (!link || !link.url) continue;

      html +=
        '<a class="portfolio_link_chip" href="' + escapeHtml(link.url) + '" target="_blank" rel="noreferrer">' +
          escapeHtml(translate(link.label, lang)) +
        "</a>";
    }

    html += "</div></div>";
    return html;
  }

  function buildRelatedWork(item, lang) {
    if (!item.relatedItems || !item.relatedItems.length) return "";

    var cards = "";
    for (var i = 0; i < item.relatedItems.length; i++) {
      var related = findPortfolioItem(item.relatedItems[i]);
      if (!related) continue;

      cards +=
        '<button class="portfolio_related_item" type="button" data-related-slug="' + escapeHtml(related.slug) + '">' +
          '<span class="portfolio_related_thumb" data-bg-img="' + escapeHtml(related.coverImage) + '"></span>' +
          "<p>" + escapeHtml(getFilterLabel(related.categories[0], lang)) + "</p>" +
          "<h4>" + escapeHtml(translate(related.title, lang)) + "</h4>" +
        "</button>";
    }

    if (!cards) return "";

    return (
      '<div class="portfolio_modal_section">' +
        '<h4 class="portfolio_section_heading">' + escapeHtml(getPortfolioLabel("related", lang)) + "</h4>" +
        '<div class="portfolio_related_grid">' + cards + "</div>" +
      "</div>"
    );
  }

  function buildPortfolioModal(item, lang) {
    var categoryLabel = getFilterLabel(item.categories[0], lang);
    var title = translate(item.title, lang);
    var summary = translate(item.summary, lang);
    var descriptions = (item.fullDescription && (item.fullDescription[lang] || item.fullDescription[fallbackLanguage])) || [];
    var descriptionHtml = "";

    for (var i = 0; i < descriptions.length; i++) {
      descriptionHtml += '<p class="fn__desc">' + escapeHtml(descriptions[i]) + "</p>";
    }

    return (
      '<div class="portfolio_modal_root" data-portfolio-slug="' + escapeHtml(item.slug) + '">' +
        '<p class="fn__cat">' + escapeHtml(categoryLabel + " . " + item.year) + "</p>" +
        '<h3 class="fn__title">' + escapeHtml(title) + "</h3>" +
        '<div class="img_holder">' +
          '<img src="img/thumb/square.jpg" alt="' + escapeHtml(title) + '">' +
          '<span class="img-skeleton" aria-hidden="true"></span>' +
          '<div class="abs_img" data-bg-img="' + escapeHtml(item.coverImage) + '"></div>' +
        "</div>" +
        '<div class="portfolio_modal_intro"><p>' + escapeHtml(summary) + "</p></div>" +
        descriptionHtml +
        buildPortfolioMeta(item, lang) +
        buildPortfolioLinks(item, lang) +
        buildPortfolioGallery(item, lang) +
        buildRelatedWork(item, lang) +
      "</div>"
    );
  }

  function openPortfolioModalItem(item) {
    if (!item) return;

    var targetMode = getPortfolioModeForItem(item);
    var inFiltered = getFilteredPortfolioItems().some(function (entry) { return entry.slug === item.slug; });
    if (!inFiltered && currentSearchQuery) {
      currentSearchQuery = "";
      renderPortfolioSearch(currentLanguage);
      rebuildPortfolioCarousel(currentLanguage);
    }
    if (currentPortfolioMode !== targetMode) {
      currentPortfolioMode = targetMode;
      updatePortfolioHeading(currentLanguage);
      rebuildPortfolioCarousel(currentLanguage);
    }

    var modalBox = getModalBox();
    var prevNext = modalBox.find(".fn__nav");
    var index = getCurrentModeIndex(item);

    prevNext.attr("data-index", index);
    prevNext.attr("data-from", "portfolio");

    $("body").addClass("modal");
    modalBox.addClass("opened");
    modalBox.find(".modal_in").html(buildPortfolioModal(item, currentLanguage));
    modalBox.find(".modal_content").stop().animate({ scrollTop: 0 }, 200);
    closeMediaViewer();
    applyBackgroundImages(modalBox);
  }

  function getCurrentModalItem() {
    var slug = $(".resumo_fn_modalbox .portfolio_modal_root").attr("data-portfolio-slug");
    return slug ? findPortfolioItem(slug) : null;
  }

  function toEmbedUrl(url) {
    var youtube = String(url).match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([A-Za-z0-9_-]+)/);
    if (youtube && youtube[1]) return "https://www.youtube.com/embed/" + youtube[1];

    var vimeo = String(url).match(/vimeo\.com\/([0-9]+)/);
    if (vimeo && vimeo[1]) return "https://player.vimeo.com/video/" + vimeo[1];

    return url;
  }

  function ensureMediaViewer() {
    var modalBox = getModalBox();
    var viewer = modalBox.find(".portfolio_media_viewer");
    if (viewer.length) return viewer;

    modalBox.find(".box_inner").append(
      '<div class="portfolio_media_viewer" hidden>' +
        '<button class="portfolio_media_viewer__close" type="button" data-media-close aria-label="' + escapeHtml(getPortfolioLabel("close", currentLanguage)) + '"></button>' +
        '<button class="portfolio_media_viewer__nav portfolio_media_viewer__nav--prev" type="button" data-media-prev>' + escapeHtml(getPortfolioLabel("previous", currentLanguage)) + "</button>" +
        '<div class="portfolio_media_viewer__frame">' +
          '<div class="portfolio_media_viewer__media"></div>' +
          '<p class="portfolio_media_viewer__caption"></p>' +
        "</div>" +
        '<button class="portfolio_media_viewer__nav portfolio_media_viewer__nav--next" type="button" data-media-next>' + escapeHtml(getPortfolioLabel("next", currentLanguage)) + "</button>" +
      "</div>"
    );

    return modalBox.find(".portfolio_media_viewer");
  }

  function renderMediaViewer() {
    var viewer = ensureMediaViewer();
    var mediaNode = viewer.find(".portfolio_media_viewer__media");
    var captionNode = viewer.find(".portfolio_media_viewer__caption");
    var entry = currentMediaItems[currentMediaIndex];
    if (!entry) return;

    var type = entry.type || "image";
    var caption = translate(entry.caption, currentLanguage);
    var alt = translate(entry.alt, currentLanguage) || caption;
    var mediaHtml = "";

    if (type === "video") {
      mediaHtml =
        '<video controls autoplay preload="metadata"' + (entry.poster ? ' poster="' + escapeHtml(entry.poster) + '"' : "") + ">" +
          '<source src="' + escapeHtml(entry.src) + '" type="video/mp4">' +
          escapeHtml(caption) +
        "</video>";
    } else if (type === "embed") {
      mediaHtml =
        '<iframe src="' + escapeHtml(toEmbedUrl(entry.src)) + '" title="' + escapeHtml(alt) + '" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>';
    } else {
      mediaHtml = '<img src="' + escapeHtml(entry.src) + '" alt="' + escapeHtml(alt) + '">';
    }

    mediaNode.html(mediaHtml);
    captionNode.text(caption);
    viewer.find("[data-media-prev], [data-media-next]").toggle(currentMediaItems.length > 1);
  }

  function openMediaViewer(item, mediaIndex) {
    currentMediaItems = getViewableMediaItems(item);
    if (!currentMediaItems.length) return;

    currentMediaIndex = Math.max(0, Math.min(mediaIndex, currentMediaItems.length - 1));
    renderMediaViewer();
    ensureMediaViewer().prop("hidden", false).addClass("is-open");
    getModalBox().addClass("media-viewer-open");
  }

  function closeMediaViewer() {
    var modalBox = getModalBox();
    var viewer = modalBox.find(".portfolio_media_viewer");
    if (!viewer.length) return;

    viewer.prop("hidden", true).removeClass("is-open");
    viewer.find(".portfolio_media_viewer__media").html("");
    modalBox.removeClass("media-viewer-open");
  }

  function moveMediaViewer(direction) {
    if (!currentMediaItems.length) return;
    currentMediaIndex = (currentMediaIndex + direction + currentMediaItems.length) % currentMediaItems.length;
    renderMediaViewer();
  }

  /* ---------- PORTFOLIO CAROUSEL REBUILD ---------- */

  function rebuildPortfolioCarousel(lang) {
    /* Round 5: Owl Carousel replaced with a CSS scroll-snap row.
       Owl (autoplay:true, loop:true, margin:16, stagePadding:0, items 1/2/3)
       kept showing a partial peek card: loop clones + stage width cached
       before the body.scrolled 56%->68% column transition meant the stage
       never matched the visible content width, and autoplay caused misclicks.
       Scroll-snap grid columns are sized from the live container width, so
       exactly 1/2/3 full cards are visible at rest, always. No autoplay. */
    var items = getFilteredPortfolioItems();
    var track = document.getElementById("portfolio-carousel");
    if (!track) return;
    /* Round 6: no auto-motion ever. Defensively destroy any Owl instance
       a stale cached script may have attached to the track. */
    if (window.jQuery && jQuery(track).data("owl.carousel")) {
      jQuery(track).trigger("stop.owl.autoplay");
      jQuery(track).trigger("destroy.owl.carousel");
    }
    track.classList.remove("owl-carousel", "owl-loaded", "owl-drag");
    track.setAttribute("data-count", String(items.length));
    var html = "";
    for (var i = 0; i < items.length; i++) html += buildPortfolioCard(items[i], i + 1, lang);
    if (!items.length) {
      html = '<div class="portfolio-empty" role="status">' +
        (lang === "de" ? "Keine Projekte gefunden. Suche anpassen oder zurücksetzen."
                       : "No projects found. Adjust or clear your search.") + "</div>";
    }
    track.innerHTML = html;
    track.scrollLeft = 0;
    applyBackgroundImages(track);

    var parent = track.closest("#portfolio");
    var prev = parent.querySelector(".my__nav .prev");
    var next = parent.querySelector(".my__nav .next");
    var dotsHost = parent.querySelector(".portfolio-dots");
    var de = lang === "de";
    track.setAttribute("aria-label", de ? "Projekte" : "Projects");
    if (dotsHost) dotsHost.setAttribute("aria-label", de ? "Projektseiten" : "Project pages");
    if (prev) prev.setAttribute("aria-label", de ? "Vorherige Projekte" : "Previous projects");
    if (next) next.setAttribute("aria-label", de ? "Nächste Projekte" : "Next projects");
    function pageStep() { return track.clientWidth + 16; } /* width + gap */
    function perPage() {
      var w = window.innerWidth;
      return w < 700 ? 1 : (w < 1400 ? 2 : 3);
    }
    function pageCount() { return Math.max(1, Math.ceil(items.length / perPage())); }
    function currentPage() {
      return Math.min(pageCount() - 1, Math.round(track.scrollLeft / pageStep()));
    }
    function goTo(page) {
      var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      track.scrollTo({ left: page * pageStep(), behavior: reduced ? "auto" : "smooth" });
    }
    function renderDots() {
      if (!dotsHost) return;
      var n = pageCount(), cur = currentPage(), d = "";
      for (var j = 0; j < n; j++) {
        d += '<button type="button" class="portfolio-dot' + (j === cur ? " active" : "") +
          '" data-page="' + j + '" aria-label="' + (de ? "Projekte Seite " : "Projects page ") + (j + 1) + (de ? " von " : " of ") + n + '"></button>';
      }
      dotsHost.innerHTML = n > 1 ? d : "";
      dotsHost.querySelectorAll(".portfolio-dot").forEach(function (btn) {
        btn.addEventListener("click", function () { goTo(Number(btn.getAttribute("data-page"))); });
      });
    }
    if (prev) prev.onclick = function () { goTo(Math.max(0, currentPage() - 1)); return false; };
    if (next) next.onclick = function () { goTo(Math.min(pageCount() - 1, currentPage() + 1)); return false; };
    [prev, next].forEach(function (arrow) {
      if (!arrow) return;
      var disabled = items.length <= perPage();
      arrow.classList.toggle("is-disabled", disabled);
      arrow.setAttribute("aria-disabled", disabled ? "true" : "false");
    });
    track.onscroll = function () {
      window.clearTimeout(track._dotTimer);
      track._dotTimer = window.setTimeout(renderDots, 80);
    };
    window.clearTimeout(window._portfolioResizeTimer);
    window.onresize = function () {
      window.clearTimeout(window._portfolioResizeTimer);
      window._portfolioResizeTimer = window.setTimeout(renderDots, 150);
    };
    renderDots();
    bindModalTriggers();
  }

  /* ---------- MODAL TRIGGERS ---------- */

  function bindModalTriggers() {
    var modalBox = $(".resumo_fn_modalbox");
    var prevNext = modalBox.find(".fn__nav");

    // Title link opens the same modal as the card image (Round 6 QA:
    // href="#" was jumping to top). Delegated, so EN/DE re-renders keep it.
    $("#portfolio-carousel").off("click.portfolioTitle keydown.portfolioTitle")
      .on("click.portfolioTitle", ".portfolio-title-link", function (event) {
        event.preventDefault();
        event.stopPropagation();
        var index = Number($(this).attr("data-index")) || 1;
        openPortfolioModalItem(getFilteredPortfolioItems()[index - 1]);
        return false;
      })
      .on("keydown.portfolioTitle", ".portfolio-title-link", function (event) {
        if (event.key === " " || event.key === "Spacebar") {
          event.preventDefault();
          $(this).trigger("click");
        }
      });

    // Rebind click on dynamic modal_items (portfolio only)
    $("#portfolio-carousel .modal_item").off("click").on("click", function () {
      var index = Number($(this).attr("data-index")) || 1;
      var items = getFilteredPortfolioItems();
      openPortfolioModalItem(items[index - 1]);

      return false;
    });

    modalBox.off("click.portfolioRelated").on("click.portfolioRelated", "[data-related-slug]", function () {
      openPortfolioModalItem(findPortfolioItem($(this).attr("data-related-slug")));
      return false;
    });

    modalBox.off("click.portfolioGallery").on("click.portfolioGallery", "[data-gallery-open]", function (event) {
      if ($(event.target).closest(".portfolio_gallery_file").length) return true;
      var item = getCurrentModalItem();
      if (!item) return false;
      var galleryIndex = Number($(this).attr("data-gallery-open")) || 0;
      openMediaViewer(item, getViewableIndex(item, galleryIndex));
      return false;
    });

    modalBox.off("click.portfolioMediaViewer").on("click.portfolioMediaViewer", "[data-media-close]", function () {
      closeMediaViewer();
      return false;
    }).on("click.portfolioMediaViewer", "[data-media-prev]", function () {
      moveMediaViewer(-1);
      return false;
    }).on("click.portfolioMediaViewer", "[data-media-next]", function () {
      moveMediaViewer(1);
      return false;
    });

    modalBox.find(".closer,.extra_closer").off("click.portfolioMediaClose").on("click.portfolioMediaClose", function () {
      closeMediaViewer();
    });

    $(document).off("keydown.portfolioMediaViewer").on("keydown.portfolioMediaViewer", function (event) {
      var viewer = getModalBox().find(".portfolio_media_viewer");
      var isOpen = viewer.length && !viewer.prop("hidden");
      if (!isOpen) return;

      if (event.key === "Escape") {
        closeMediaViewer();
        event.preventDefault();
      } else if (event.key === "ArrowLeft") {
        moveMediaViewer(-1);
        event.preventDefault();
      } else if (event.key === "ArrowRight") {
        moveMediaViewer(1);
        event.preventDefault();
      }
    });
  }

  /* ---------- PORTFOLIO MODE LINKS ---------- */

  function bindPortfolioModeLinks() {
    $('a[data-portfolio-mode]').off("click.portfolioMode").on("click.portfolioMode", function (event) {
      if (event) event.preventDefault();

      var sectionSelector = $(this).attr("href");
      var section = sectionSelector ? $(sectionSelector) : $();
      var mode = $(this).attr("data-portfolio-mode");

      setPortfolioMode(mode);
      $('a[data-portfolio-mode]').removeClass("active");
      $(this).addClass("active");

      if (section.length) {
        $("html, body").stop().animate({
          scrollTop: section.offset().top
        }, 1000);
      }

      $('#nav ul li').css({ transitionDelay: '0ms' });
      $('.resumo_fn_wrapper').removeClass('nav-opened nav-hover-close');
      $('.resumo_fn_navigation .nav_footer').removeClass('ready');

      return false;
    });
  }

  function setPortfolioMode(mode) {
    var nextMode = mode === "creative" ? "creative" : "software";
    currentPortfolioMode = nextMode;
    updatePortfolioHeading(currentLanguage);
    rebuildPortfolioCarousel(currentLanguage);
  }

  /* ---------- RENDER PAGE ---------- */

  function renderPortfolioSearch(lang) {
    var wrap = document.getElementById("portfolio-search-wrap");
    var input = document.getElementById("portfolio-search-input");
    var toggle = document.getElementById("portfolio-search-toggle");
    var clear = document.getElementById("portfolio-search-clear");
    if (!wrap || !input) return;
    var de = lang === "de";
    input.placeholder = de ? "Projekte, Stack, Kategorie suchen" : "Search projects, stack, category";
    input.setAttribute("aria-label", de ? "Projekte suchen" : "Search projects");
    if (toggle) toggle.setAttribute("aria-label", de ? "Projekte suchen" : "Search projects");
    if (clear) clear.setAttribute("aria-label", de ? "Suche zurücksetzen" : "Clear search");
    if (input.value !== currentSearchQuery) input.value = currentSearchQuery;
    wrap.classList.toggle("has-query", !!currentSearchQuery);
    if (currentSearchQuery) wrap.classList.add("is-expanded");
    if (!input._searchBound) {
      input._searchBound = true;
      var debounce = null;
      input.addEventListener("input", function () {
        window.clearTimeout(debounce);
        debounce = window.setTimeout(function () {
          currentSearchQuery = input.value;
          wrap.classList.toggle("has-query", !!currentSearchQuery);
          rebuildPortfolioCarousel(currentLanguage);
        }, 120);
      });
    }
    if (clear && !clear._searchBound) {
      clear._searchBound = true;
      clear.addEventListener("click", function () {
        currentSearchQuery = "";
        input.value = "";
        wrap.classList.remove("has-query");
        rebuildPortfolioCarousel(currentLanguage);
        input.focus();
      });
    }
  }

  function renderPage(lang) {
    currentLanguage = lang || fallbackLanguage;
    renderLanguageSwitcher(lang);
    renderThemeSwitcher(currentTheme);
    translatePage(lang);
    renderBiography(lang);
    renderExperience(lang);
    renderEducation(lang);
    renderSkills(lang);
    updatePortfolioHeading(currentLanguage);
    renderPortfolioSearch(currentLanguage);
    rebuildPortfolioCarousel(currentLanguage);
    bindPortfolioModeLinks();
  }

  /* ---------- BOOT ---------- */

  // Wait for init.js to finish its DOM-ready work, then override with our dynamic data.
  // We use a short setTimeout to guarantee init.js's $(document).ready() has completed.
  $(document).ready(function () {
    setTimeout(function () {
      applyTheme(getPreferredTheme());
      renderPage(getPreferredLanguage());
    }, 100);
  });

  window.renderAppPage = renderPage;
  window.getPreferredLanguage = getPreferredLanguage;
  window.setPortfolioMode = setPortfolioMode;
  window.getPreferredTheme = getPreferredTheme;
})();
