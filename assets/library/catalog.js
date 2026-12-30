(() => {
  const root = document.getElementById("library-catalog");
  if (!root) return;
  const query = root.querySelector("input");
  const category = root.querySelector("select");
  const world = root.querySelector("#library-world");
  const reset = root.querySelector("#library-reset");
  const status = root.querySelector("[role=status]");
  const results = root.querySelector("#library-results");
  const normalize = value => String(value ?? "").normalize("NFKC").toLowerCase();
  const option = (select, value, label) => {
    const item = document.createElement("option");
    item.value = value; item.textContent = label; select.append(item);
  };
  const assets = new URL(".", document.currentScript.src);
  fetch(new URL("catalog.json", assets))
    .then(response => { if (!response.ok) throw Error("catalog"); return response.json(); })
    .then(({books, categories}) => {
      for (const [key,label] of Object.entries(categories)) {
        if (books.some(book => book.category === key)) option(category,key,label);
      }
      for (const obs of [...new Set(books.map(book => book.obs))].sort((a,b)=>a-b)) option(world,String(obs),"OBS-"+obs);
      function render() {
        const terms = normalize(query.value).trim().split(/\s+/).filter(Boolean);
        const selected = new URLSearchParams(location.search).get("book");
        const matches = books.filter(book => (!selected || book.id === selected) && (!category.value || book.category === category.value) &&
          (!world.value || String(book.obs) === world.value) &&
          terms.every(term => normalize([book.title,book.reading,book.speaker,book.subject,book.edition,book.originalTitle,book.institution,book.originalAuthors,book.translator,book.author,book.publisher,book.id,book.iwsbn,"OBS-"+book.obs,categories[book.category]].join(" ")).includes(term)));
        results.replaceChildren();
        status.textContent = "検索結果 " + matches.length + "件 / 全" + books.length + "件";
        if (!matches.length) { const empty = document.createElement("p"); empty.textContent = "該当する資料がありません。"; results.append(empty); }
        if (selected) { const back = document.createElement("a"); back.href = location.pathname; back.textContent = "蔵書一覧へ戻る"; results.append(back); }
        for (const book of matches) {
          const item = document.createElement("section");
          const id = document.createElement("div"); id.className = "library-id"; id.textContent = book.id + " / " + categories[book.category]; item.append(id);
          const title = document.createElement("h3"); const permalink = document.createElement("a");
          permalink.textContent = [book.title, book.edition].filter(Boolean).join("　");
          permalink.href = "?book=" + encodeURIComponent(book.id);
          title.append(permalink); item.append(title);
          if (selected && (book.edition || book.cover)) {
            document.title = permalink.textContent + "｜習松大学附属図書館";
            root.querySelector(".library-controls").hidden = true;
            const record = document.createElement("div");
            record.className = "library-record";
            if (book.cover) {
              const image = document.createElement("img");
              image.src = new URL(book.cover, assets);
              image.alt = permalink.textContent + "の表紙";
              record.append(image);
            }
            const dl = document.createElement("dl");
            for (const [label, value] of [
              ["話し手", book.speaker],
              ["取材対象世界", book.subject], ["内容紹介", book.summary],
              ["原題", book.originalTitle], ["原著側の大学", book.institution],
              [book.translator ? "原著者" : "編者", book.author], ["原綴", book.originalAuthors],
              ["日本語訳", book.translator], [book.translator ? "日本語版出版者" : "出版者", book.publisher],
              ["版・媒体", book.edition && book.edition + "（紙）"], ["IWSBN", book.iwsbn]
            ]) {
              if (!value) continue;
              const dt = document.createElement("dt"), dd = document.createElement("dd");
              dt.textContent = label; dd.textContent = value; dl.append(dt, dd);
            }
            record.append(dl); item.append(record);
            const other = books.find(x => x.id === book.otherEdition);
            if (other) {
              const link = document.createElement("a");
              link.href = "?book=" + encodeURIComponent(other.id);
              link.textContent = other.edition + "の書誌を見る"; item.append(link);
            }
          } else {
          const meta = document.createElement("p");
          meta.textContent = [...(book.speaker ? [book.publisher, book.speaker + "（話し手）"] : [book.publisher || "出版者未登録",book.author || "著者未登録"]),book.iwsbn ? "IWSBN "+book.iwsbn : "IWSBN未登録"].join(" ／ ");
          item.append(meta);
          }
          const access = document.createElement("p"); access.className = "library-access";
          access.textContent = book.holdings || (book.access?.length ? "電子資料・関連資料あり" : "所蔵・電子資料情報確認中");
          for (const entry of book.access || []) {
            if (!/^https:\/\//.test(entry.url)) continue;
            const link = document.createElement("a");
            link.href = entry.url;
            link.textContent = entry.site + "：" + entry.label;
            access.append(" ／ ",link);
          }
          item.append(access); results.append(item);
        }
      }
      if (new URLSearchParams(location.search).has("book")) { query.disabled = true; category.disabled = true; world.disabled = true; reset.disabled = true; }
      reset.addEventListener("click", () => { query.value = ""; category.value = ""; world.value = ""; render(); query.focus(); });
      query.addEventListener("input",render); category.addEventListener("change",render); world.addEventListener("change",render); render();
    }).catch(() => {status.textContent = "蔵書データを取得できませんでした。";});
})();
