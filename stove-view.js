"use strict";

const StoveView = {
  create(current, commit) {
    const $ = id => document.getElementById(id);
    const board = $("stove-board");
    const edges = $("stove-edges");
    const nodes = $("stove-nodes");
    const ink = $("stove-ink");
    const mode = $("stove-mode");
    const { patterns, canStart, edgeId } = Alchemy;
    let drawnPattern, pointer = null, previous, tapMode = false;

    function svg(tag, attrs) {
      const element = document.createElementNS(board.namespaceURI, tag);
      for (const [key, value] of Object.entries(attrs)) element.setAttribute(key, value);
      return element;
    }
    function build(pattern) {
      edges.replaceChildren();
      nodes.replaceChildren();
      for (const [a, b] of pattern.edges) {
        const [[x1, y1], [x2, y2]] = [pattern.points[a], pattern.points[b]];
        edges.append(svg("line", { x1, y1, x2, y2 }));
      }
      pattern.points.forEach(([x, y], i) => {
        const node = svg("g", { transform: `translate(${x} ${y})`, role: "button", "data-node": i });
        const label = svg("text", { y: 5, "text-anchor": "middle" });
        label.textContent = ["一", "二", "三", "四", "五", "六"][i];
        node.append(svg("circle", { r: 22, class: "node-hit" }), svg("circle", { r: 19, class: "node-ring" }), svg("circle", { r: 14, class: "node-core" }), label);
        nodes.append(node);
      });
      drawnPattern = pattern;
    }
    function stop() {
      const id = pointer;
      pointer = null;
      if (id !== null && board.hasPointerCapture(id)) board.releasePointerCapture(id);
      ink.removeAttribute("d");
    }
    function leave() { stop(); tapMode = false; }
    function render(message = "") {
      const { brew, inventory } = current();
      const pattern = patterns[brew?.pattern || "simple"];
      const path = brew?.path || [];
      const count = Math.max(0, path.length - 1);
      const done = count === pattern.edges.length;
      if (drawnPattern !== pattern) build(pattern);
      const visited = path.slice(1).map((to, i) => edgeId(pattern, path[i], to));
      Array.from(edges.children).forEach((line, i) => line.classList.toggle("traced", visited.includes(i)));
      Array.from(nodes.children).forEach((node, i) => {
        const start = !!brew && !path.length && canStart(pattern, i);
        const tip = i === path.at(-1);
        node.classList.toggle("marked", start || tip);
        node.classList.toggle("visited", path.includes(i));
        node.setAttribute("aria-label", `阵眼${i + 1}${start ? "，可起笔" : tip ? "，当前笔尖" : ""}，通往${pattern.edges.filter(edge => edge.includes(i)).map(edge => edge.find(n => n !== i) + 1).join("、")}`);
        node.setAttribute("tabindex", brew && !done ? "0" : "-1");
        node.setAttribute("aria-disabled", String(!brew || done));
      });
      board.classList.toggle("sealed", done);
      $("stove-view").toggleAttribute("data-lit", !!brew);
      $("stove-supplies").textContent = `引气草 ×${inventory.herb || 0}　回气丸 ×${inventory.pill || 0}`;
      $("stove-stage").textContent = brew ? `${pattern.name} · ${count}/${pattern.edges.length} 脉` : "择阵投药";
      $("stove-reading").textContent = !brew ? (inventory.herb ? "选一座丹阵，投一株引气草。药脉越多，一炉能结的丹也越多。" : "引气草已用尽。去废渠药圃采一株，就能再开炉。")
        : done ? "炉盖上的药脉已全部亮起，可以开炉收丹。"
        : (tapMode ? "依次点选相连阵眼" : "从双环阵眼按住描线") + "，每条药脉只走一次。阵眼可以重访。";
      const tip = path.at(-1);
      const blocked = path.length > 0 && !done && !pattern.edges.some((edge, i) => edge.includes(tip) && !visited.includes(i));
      $("stove-result").textContent = message || (blocked ? "这个阵眼已无路可走。重新起笔，试试把这段留到最后。" : "");
      for (const btn of $("stove-view").querySelectorAll("[data-fire]")) {
        const action = btn.dataset.fire;
        const light = action === "light" || action === "lightDouble";
        btn.hidden = light ? !!brew : action === "collect" ? !done : !brew || done;
        btn.disabled = light ? !inventory.herb : action === "reset" && !path.length;
      }
      mode.hidden = !brew || done;
      mode.setAttribute("aria-pressed", String(tapMode));
    }
    function retry(reason) {
      stop();
      commit("reset");
      render(reason);
    }
    function add(node) {
      if (!commit(node)) return false;
      const b = current().brew;
      const p = patterns[b.pattern];
      if (b.path.length === p.edges.length + 1) stop();
      render();
      return true;
    }
    function coords(e) {
      return new DOMPoint(e.clientX, e.clientY).matrixTransform(board.getScreenCTM().inverse());
    }
    function nearby({ x, y }) {
      return drawnPattern.points.findIndex(([nx, ny]) => Math.hypot(x - nx, y - ny) <= 21);
    }
    function startOrResume(i) {
      const path = current().brew?.path;
      if (!path || i < 0 || path.length === drawnPattern.edges.length + 1) return false;
      if (path.length ? path.at(-1) === i : add(i)) return true;
      render("从双环标出的阵眼落笔。");
      return false;
    }
    board.addEventListener("pointerdown", e => {
      if (tapMode || !e.isPrimary || e.button !== 0 || pointer !== null) return;
      const point = coords(e);
      if (!startOrResume(nearby(point))) return;
      e.preventDefault();
      pointer = e.pointerId;
      previous = point;
      board.setPointerCapture(pointer);
    });
    // Sample between browser events so quick strokes still meet intermediate junctions.
    function move(e) {
      if (pointer !== e.pointerId) return;
      const point = coords(e);
      const dx = point.x - previous.x, dy = point.y - previous.y;
      const steps = Math.max(1, Math.min(120, Math.ceil(Math.hypot(dx, dy) / 8)));
      for (let n = 1; n <= steps; n++) {
        const x = previous.x + dx * n / steps, y = previous.y + dy * n / steps;
        const last = current().brew.path.at(-1);
        const [ax, ay] = drawnPattern.points[last];
        const i = nearby({ x, y });
        if (i !== -1 && i !== last) {
          if (!add(i)) { retry("这条药脉无法再走。药还在炉里，可以重新起笔。"); return; }
          if (pointer === null) return;
        } else if (i === -1) {
          const onLine = drawnPattern.edges.some(edge => {
            if (!edge.includes(last)) return false;
            const [bx, by] = drawnPattern.points[edge.find(node => node !== last)];
            const vx = bx - ax, vy = by - ay;
            const t = Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy)));
            return Math.hypot(x - ax - t * vx, y - ay - t * vy) < 24;
          });
          if (!onLine) { retry("笔尖滑出了药脉。沿着刻痕再画一次。"); return; }
        }
      }
      previous = point;
      const [x, y] = drawnPattern.points[current().brew.path.at(-1)];
      ink.setAttribute("d", `M${x} ${y} L${point.x} ${point.y}`);
    }
    document.addEventListener("pointermove", e => {
      if (pointer !== e.pointerId) return;
      if (!e.buttons) { retry("笔断了，药还在。按住阵眼再试一次。"); return; }
      const samples = e.getCoalescedEvents?.() || [];
      for (const sample of samples) move(sample);
      move(e);
    });
    document.addEventListener("pointerup", e => {
      move(e);
      if (pointer === e.pointerId) retry("笔断了，药还在。按住阵眼再试一次。");
    });
    document.addEventListener("pointercancel", e => {
      if (pointer === e.pointerId) retry("描线中断，可以重新起笔。");
    });
    window.addEventListener("blur", stop);
    function select(e) {
      const node = e.target.closest("[data-node]");
      if (!node || !current().brew || pointer !== null || board.classList.contains("sealed")) return;
      const i = Number(node.dataset.node);
      const accepted = current().brew.path.length ? add(i) : startOrResume(i);
      if (!accepted && current().brew.path.length) render("请选择相邻阵眼，并沿尚未点亮的药脉前进。");
      if (accepted && board.classList.contains("sealed")) {
        $("stove-view").querySelector('[data-fire="collect"]').focus({ preventScroll: true });
      }
    }
    board.addEventListener("click", e => { if (tapMode || e.detail === 0) select(e); });
    board.addEventListener("keydown", e => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      if (!e.repeat) select(e);
    });
    mode.addEventListener("click", () => { stop(); tapMode = !tapMode; render(); });
    $("stove-view").addEventListener("click", e => {
      const btn = e.target.closest("[data-fire]");
      if (!btn || !commit(btn.dataset.fire)) return;
      stop();
      const b = current().brew;
      render(b ? "" : current().journal[0].text);
      if (btn.hidden) {
        const target = b ? nodes.querySelector(".marked") : $("stove-view").querySelector("[data-fire]:not([hidden]):not(:disabled)");
        (target || $("stove-back")).focus({ preventScroll: true });
      }
    });
    return { render, leave };
  },
};
