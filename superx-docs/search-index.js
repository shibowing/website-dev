---
sitemap: false
layout: none
permalink: /superx-docs/search-index.js
---
{% assign docs = site.pages | where: "layout", "superx_docs" %}window.SXD_INDEX=[{% for d in docs %}{% if d.summary %}{% assign f = d.url | split: "/" | last %}{% assign c = d.content | newline_to_br | replace: "<br />", " " | replace: "<sensor>", "sensor" | strip_html | strip_newlines | replace: "|", " " | replace: "`", "" | replace: "#", "" | replace: "*", "" %}{u:{{ f | jsonify }},t:{{ d.title | jsonify }},b:{{ d.summary | append: " " | append: c | jsonify }}},{% endif %}{% endfor %}];
