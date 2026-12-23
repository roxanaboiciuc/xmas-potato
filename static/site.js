(() => {
    const tabs = Array.from(document.querySelectorAll("[data-board-tab]"));
    const panels = Array.from(document.querySelectorAll("[data-board-pane]"));
    if (!tabs.length || !panels.length) return;

    function selectBoard(mode) {
        tabs.forEach(tab => {
            const active = tab.dataset.boardTab === mode;
            tab.classList.toggle("active", active);
            tab.setAttribute("aria-selected", String(active));
        });
        panels.forEach(panel => {
            panel.hidden = panel.dataset.boardPane !== mode;
        });
    }

    tabs.forEach(tab => tab.addEventListener("click", () => selectBoard(tab.dataset.boardTab)));
})();
