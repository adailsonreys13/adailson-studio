export const EDITOR_RUNTIME = String.raw`(function () {
  "use strict";
  if (window.__ADAILSON_STUDIO_RUNTIME__) return;
  window.__ADAILSON_STUDIO_RUNTIME__ = true;

  var params = new URLSearchParams(window.location.search);
  var editing = params.get("adailson-studio-edit") === "1";
  var token = params.get("asToken") || "";
  var channel = "adailson-studio";
  var overrides = [];
  var selected = null;
  var hover = null;
  var styleNode = null;
  var host = window.parent !== window ? window.parent : (window.opener || null);

  function send(type, payload) {
    if (!host || !token) return;
    host.postMessage(Object.assign({ channel: channel, token: token, type: type }, payload || {}), "*");
  }

  function safeSelector(value) {
    if (window.CSS && typeof window.CSS.escape === "function") return window.CSS.escape(value);
    return String(value).replace(/[^a-zA-Z0-9_-]/g, "\\$&");
  }

  function selectorFor(element) {
    if (!element || element.nodeType !== 1) return "";
    if (element.id) return "#" + safeSelector(element.id);
    var path = [];
    var current = element;
    while (current && current.nodeType === 1 && current !== document.body && path.length < 9) {
      var tag = current.tagName.toLowerCase();
      var parent = current.parentElement;
      if (!parent) break;
      var siblings = Array.prototype.filter.call(parent.children, function (item) {
        return item.tagName === current.tagName;
      });
      var index = siblings.indexOf(current) + 1;
      path.unshift(tag + ":nth-of-type(" + index + ")");
      current = parent;
    }
    return "body > " + path.join(" > ");
  }

  function getElement(selector) {
    try { return document.querySelector(selector); } catch (error) { return null; }
  }

  function allowedStyle(style) {
    var allowed = [
      "width", "height", "minWidth", "minHeight", "maxWidth", "maxHeight",
      "marginTop", "marginRight", "marginBottom", "marginLeft",
      "paddingTop", "paddingRight", "paddingBottom", "paddingLeft",
      "fontSize", "fontWeight", "lineHeight", "letterSpacing", "textAlign",
      "color", "backgroundColor", "borderRadius", "borderWidth", "borderColor",
      "display", "flexDirection", "justifyContent", "alignItems", "gap",
      "position", "top", "right", "bottom", "left", "transform",
      "objectFit", "opacity", "translate"
    ];
    var result = {};
    Object.keys(style || {}).forEach(function (key) {
      if (allowed.indexOf(key) !== -1 && typeof style[key] === "string") {
        result[key] = style[key].slice(0, 160);
      }
    });
    return result;
  }

  function safeLink(value) {
    try {
      var parsed = new URL(value, window.location.href);
      return ["http:", "https:", "mailto:", "tel:"].indexOf(parsed.protocol) !== -1 || value.charAt(0) === "#";
    } catch (error) {
      return false;
    }
  }

  function applyItem(item) {
    if (!item || !item.selector) return;
    var element = getElement(item.selector);
    if (!element) return;
    var style = allowedStyle(item.style);
    Object.keys(style).forEach(function (key) { var cssName = key.replace(/[A-Z]/g, function (letter) { return "-" + letter.toLowerCase(); }); element.style.setProperty(cssName, style[key], "important"); });
    if (typeof item.text === "string" && element.children.length === 0 && element.textContent !== item.text) {
      element.textContent = item.text;
    }
    if (typeof item.src === "string" && element.tagName === "IMG" && element.getAttribute("src") !== item.src && safeLink(item.src)) {
      element.setAttribute("src", item.src);
    }
    if (typeof item.alt === "string" && element.tagName === "IMG" && element.getAttribute("alt") !== item.alt) {
      element.setAttribute("alt", item.alt);
    }
    if (typeof item.href === "string" && element.tagName === "A" && element.getAttribute("href") !== item.href && safeLink(item.href)) {
      element.setAttribute("href", item.href);
    }
  }

  function applyAll() {
    overrides.forEach(applyItem);
  }

  function mergeOverride(selector, patch) {
    var found = null;
    overrides.forEach(function (item) {
      if (item.selector === selector) found = item;
    });
    if (!found) {
      found = { selector: selector, style: {} };
      overrides.push(found);
    }
    if (patch.style) {
      found.style = Object.assign({}, found.style || {}, allowedStyle(patch.style));
    }
    ["text", "src", "alt", "href"].forEach(function (key) {
      if (Object.prototype.hasOwnProperty.call(patch, key)) found[key] = patch[key];
    });
    applyItem(found);
  }

  function snapshot(element) {
    var computed = window.getComputedStyle(element);
    var text = element.children.length === 0 ? (element.textContent || "").trim().slice(0, 800) : "";
    return {
      selector: selectorFor(element),
      tag: element.tagName.toLowerCase(),
      text: text,
      canEditText: element.children.length === 0 && text.length > 0,
      src: element.tagName === "IMG" ? element.getAttribute("src") || "" : "",
      alt: element.tagName === "IMG" ? element.getAttribute("alt") || "" : "",
      href: element.tagName === "A" ? element.getAttribute("href") || "" : "",
      styles: {
        color: computed.color,
        backgroundColor: computed.backgroundColor,
        fontSize: computed.fontSize,
        fontWeight: computed.fontWeight,
        textAlign: computed.textAlign,
        width: computed.width,
        height: computed.height,
        marginTop: computed.marginTop,
        marginRight: computed.marginRight,
        marginBottom: computed.marginBottom,
        marginLeft: computed.marginLeft,
        paddingTop: computed.paddingTop,
        paddingRight: computed.paddingRight,
        paddingBottom: computed.paddingBottom,
        paddingLeft: computed.paddingLeft,
        borderRadius: computed.borderRadius,
        transform: computed.transform
      }
    };
  }

  function activateSelection(element) {
    if (!element || element === document.documentElement || element === document.body) return;
    if (selected) selected.classList.remove("adailson-studio-selected");
    selected = element;
    selected.classList.add("adailson-studio-selected");
    send("ELEMENT_SELECTED", { element: snapshot(element) });
  }

  function ensureEditorStyles() {
    if (styleNode) return;
    styleNode = document.createElement("style");
    styleNode.setAttribute("data-adailson-studio", "true");
    styleNode.textContent =
      "html.adailson-studio-editing *{cursor:crosshair!important}" +
      "html.adailson-studio-editing body{outline:2px dashed rgba(151,220,81,.25);outline-offset:-3px}" +
      "html.adailson-studio-editing .adailson-studio-hover{outline:2px dashed #99d957!important;outline-offset:2px}" +
      "html.adailson-studio-editing .adailson-studio-selected{outline:2px solid #8bd43e!important;outline-offset:3px;position:relative;z-index:2147483000}" +
      "html.adailson-studio-editing [data-adailson-studio-ignore],html.adailson-studio-editing [data-adailson-studio-ignore] *{cursor:default!important}";
    document.head.appendChild(styleNode);
    document.documentElement.classList.add("adailson-studio-editing");
  }

  function onClick(event) {
    if (!editing || !event.isTrusted) return;
    var target = event.target && event.target.closest ? event.target.closest("a,button,img,input,textarea,select,video,iframe") || event.target.closest("body *") : event.target;
    if (!target || target.closest("[data-adailson-studio-ignore]")) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.stopImmediatePropagation) event.stopImmediatePropagation();
    activateSelection(target);
  }

  function onMove(event) {
    if (!editing || !event.isTrusted) return;
    var target = event.target && event.target.closest ? event.target.closest("a,button,img,input,textarea,select,video,iframe") || event.target.closest("body *") : event.target;
    if (!target || target.closest("[data-adailson-studio-ignore]")) return;
    if (hover && hover !== selected) hover.classList.remove("adailson-studio-hover");
    hover = target;
    if (hover !== selected) hover.classList.add("adailson-studio-hover");
  }

  function handleMessage(event) {
    var message = event.data;
    if (!message || message.channel !== channel || message.token !== token) return;
    if (message.action === "APPLY" && message.selector) {
      mergeOverride(message.selector, message.patch || {});
    }
    if (message.action === "EXPORT") {
      send("EXPORT_RESULT", { overrides: overrides });
    }
    if (message.action === "CLEAR_SELECTION") {
      if (selected) selected.classList.remove("adailson-studio-selected");
      selected = null;
    }
    if (message.action === "REFRESH_OVERRIDES") {
      loadOverrides();
    }
  }

  function loadOverrides() {
    fetch("/adailson-studio-overrides.json?v=" + Date.now(), { cache: "no-store" })
      .then(function (response) { return response.ok ? response.json() : { items: [] }; })
      .then(function (data) {
        overrides = Array.isArray(data.items) ? data.items : [];
        applyAll();
        if (editing) send("RUNTIME_READY", { count: overrides.length });
      })
      .catch(function () {
        overrides = [];
        if (editing) send("RUNTIME_READY", { count: 0 });
      });
  }

  var observer = new MutationObserver(function () { applyAll(); });
  function start() {
    loadOverrides();
    observer.observe(document.documentElement, { childList: true, subtree: true });
    if (editing && token && host) {
      ensureEditorStyles();
      document.addEventListener("click", onClick, true);
      document.addEventListener("mousemove", onMove, true);
      window.addEventListener("message", handleMessage);
      send("RUNTIME_CONNECTED", { url: window.location.href, title: document.title });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();`;
