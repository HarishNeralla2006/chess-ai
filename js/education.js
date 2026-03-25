/**
 * education.js — Educational Mode Panel
 * 
 * "Show AI Thinking" toggle that displays:
 * - Real-time alpha/beta values
 * - Nodes being evaluated
 * - Pruning decisions with explanations
 * - Step-by-step search log
 * - Summary statistics
 */

Chess.Education = (() => {
    'use strict';

    let panel = null;
    let logContainer = null;
    let statsContainer = null;
    let isEnabled = false;

    /**
     * Initialize the education panel.
     */
    function init(panelElement) {
        panel = panelElement;
        logContainer = panel.querySelector('#edu-log');
        statsContainer = panel.querySelector('#edu-stats');
    }

    /**
     * Toggle educational mode.
     */
    function setEnabled(enabled) {
        isEnabled = enabled;
        if (panel) {
            panel.classList.toggle('hidden', !enabled);
        }
    }

    /**
     * Check if educational mode is enabled.
     */
    function getEnabled() {
        return isEnabled;
    }

    /**
     * Display the AI search log.
     */
    function showLog(log, stats) {
        if (!isEnabled || !logContainer) return;

        // Clear previous log
        logContainer.innerHTML = '';

        // Add each log entry
        for (const entry of log) {
            const line = document.createElement('div');
            line.className = 'edu-log-line';

            // Color code based on content
            if (entry.includes('✂️')) {
                line.classList.add('log-pruned');
            } else if (entry.includes('✅')) {
                line.classList.add('log-best');
            } else if (entry.includes('🔍') || entry.includes('🏁')) {
                line.classList.add('log-header');
            } else if (entry.includes('📌')) {
                line.classList.add('log-move');
            }

            line.textContent = entry;
            logContainer.appendChild(line);
        }

        // Auto-scroll to bottom
        logContainer.scrollTop = logContainer.scrollHeight;

        // Update stats
        if (statsContainer && stats) {
            showStats(stats);
        }
    }

    /**
     * Display search statistics.
     */
    function showStats(stats) {
        if (!statsContainer) return;

        const total = stats.nodesExplored + stats.nodesPruned;
        const prunePercent = total > 0 ? ((stats.nodesPruned / total) * 100).toFixed(1) : 0;
        const explorePercent = total > 0 ? ((stats.nodesExplored / total) * 100).toFixed(1) : 0;

        statsContainer.innerHTML = `
            <div class="stat-row">
                <span class="stat-label">Search Depth</span>
                <span class="stat-value">${stats.depth}</span>
            </div>
            <div class="stat-row">
                <span class="stat-label">Nodes Explored</span>
                <span class="stat-value stat-explored">${stats.nodesExplored.toLocaleString()}</span>
            </div>
            <div class="stat-row">
                <span class="stat-label">Nodes Pruned</span>
                <span class="stat-value stat-pruned">${stats.nodesPruned.toLocaleString()}</span>
            </div>
            <div class="stat-row">
                <span class="stat-label">Pruning Efficiency</span>
                <span class="stat-value">${prunePercent}%</span>
            </div>
            <div class="stat-row">
                <span class="stat-label">Time Taken</span>
                <span class="stat-value">${stats.elapsed.toFixed(0)}ms</span>
            </div>
            <div class="stat-bar-container">
                <div class="stat-bar" title="Explored: ${explorePercent}%">
                    <div class="stat-bar-explored" style="width: ${explorePercent}%"></div>
                    <div class="stat-bar-pruned" style="width: ${prunePercent}%"></div>
                </div>
                <div class="stat-bar-labels">
                    <span class="stat-bar-label-explored">Explored ${explorePercent}%</span>
                    <span class="stat-bar-label-pruned">Pruned ${prunePercent}%</span>
                </div>
            </div>
        `;
    }

    /**
     * Clear the log and stats.
     */
    function clear() {
        if (logContainer) logContainer.innerHTML = '';
        if (statsContainer) statsContainer.innerHTML = '';
    }

    return {
        init,
        setEnabled,
        getEnabled,
        showLog,
        showStats,
        clear
    };
})();
