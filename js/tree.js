/**
 * tree.js — Move Tree Visualization (Canvas)
 * 
 * Renders the AI's search tree on a canvas element:
 * - Green nodes = explored
 * - Red nodes = pruned (cut-off)
 * - Gold border = best move path
 * - Node labels show move notation and evaluation score
 * - Supports zoom and pan for large trees
 */

Chess.Tree = (() => {
    'use strict';

    let canvas, ctx;
    let treeData = null;
    let transform = { x: 0, y: 0, scale: 1 };
    let isDragging = false;
    let dragStart = { x: 0, y: 0 };

    // --- Layout constants ---
    const NODE_RADIUS = 18;
    const LEVEL_HEIGHT = 80;
    const MIN_NODE_SPACING = 44;

    /**
     * Initialize the tree visualization.
     */
    function init(canvasElement) {
        canvas = canvasElement;
        ctx = canvas.getContext('2d');

        // Mouse events for pan & zoom
        canvas.addEventListener('wheel', onWheel, { passive: false });
        canvas.addEventListener('mousedown', onMouseDown);
        canvas.addEventListener('mousemove', onMouseMove);
        canvas.addEventListener('mouseup', onMouseUp);
        canvas.addEventListener('mouseleave', onMouseUp);

        resizeCanvas();
        window.addEventListener('resize', resizeCanvas);
    }

    /**
     * Resize canvas to fit container.
     */
    function resizeCanvas() {
        if (!canvas) return;
        const rect = canvas.parentElement.getBoundingClientRect();
        canvas.width = rect.width;
        canvas.height = rect.height;
        render();
    }

    /**
     * Set tree data and render.
     */
    function setTree(data) {
        treeData = data;
        if (data) {
            // Reset view to center on tree
            transform = { x: canvas.width / 2, y: 40, scale: 1 };
            // Auto-fit
            const treeWidth = calculateTreeWidth(data);
            if (treeWidth > canvas.width) {
                transform.scale = Math.max(0.2, (canvas.width - 40) / treeWidth);
            }
        }
        render();
    }

    /**
     * Clear the tree display.
     */
    function clear() {
        treeData = null;
        if (ctx) {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            drawEmptyMessage();
        }
    }

    /**
     * Calculate the width needed for a tree.
     */
    function calculateTreeWidth(node) {
        if (!node || !node.children || node.children.length === 0) {
            return MIN_NODE_SPACING;
        }
        let totalWidth = 0;
        for (const child of node.children) {
            totalWidth += calculateTreeWidth(child);
        }
        return Math.max(MIN_NODE_SPACING, totalWidth);
    }

    /**
     * Layout tree positions using a recursive approach.
     */
    function layoutTree(node, x, y, availableWidth) {
        if (!node) return;

        node._x = x;
        node._y = y;

        if (!node.children || node.children.length === 0) return;

        const childCount = node.children.length;
        const childWidths = node.children.map(c => calculateTreeWidth(c));
        const totalChildWidth = childWidths.reduce((a, b) => a + b, 0);
        const scale = availableWidth / Math.max(totalChildWidth, 1);

        let startX = x - availableWidth / 2;
        for (let i = 0; i < childCount; i++) {
            const w = childWidths[i] * scale;
            const cx = startX + w / 2;
            layoutTree(node.children[i], cx, y + LEVEL_HEIGHT, w);
            startX += w;
        }
    }

    /**
     * Main render function.
     */
    function render() {
        if (!ctx || !canvas) return;

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        if (!treeData) {
            drawEmptyMessage();
            return;
        }

        // Layout
        const totalWidth = calculateTreeWidth(treeData);
        layoutTree(treeData, 0, 30, totalWidth);

        // Apply transform
        ctx.save();
        ctx.translate(transform.x, transform.y);
        ctx.scale(transform.scale, transform.scale);

        // Draw edges first
        drawEdges(treeData);
        // Then nodes on top
        drawNodes(treeData);

        ctx.restore();

        // Draw legend
        drawLegend();
    }

    /**
     * Draw edges between nodes recursively.
     */
    function drawEdges(node) {
        if (!node.children) return;

        for (const child of node.children) {
            ctx.beginPath();
            ctx.moveTo(node._x, node._y + NODE_RADIUS);
            ctx.lineTo(child._x, child._y - NODE_RADIUS);

            if (child.pruned) {
                ctx.strokeStyle = 'rgba(239, 68, 68, 0.4)';
                ctx.setLineDash([4, 4]);
            } else if (child.isBest) {
                ctx.strokeStyle = '#fbbf24';
                ctx.setLineDash([]);
            } else {
                ctx.strokeStyle = 'rgba(148, 163, 184, 0.5)';
                ctx.setLineDash([]);
            }
            ctx.lineWidth = child.isBest ? 2.5 : 1.5;
            ctx.stroke();
            ctx.setLineDash([]);

            drawEdges(child);
        }
    }

    /**
     * Draw nodes recursively.
     */
    function drawNodes(node) {
        const x = node._x;
        const y = node._y;

        // Node circle
        ctx.beginPath();
        ctx.arc(x, y, NODE_RADIUS, 0, Math.PI * 2);

        if (node.pruned) {
            // Pruned = red
            ctx.fillStyle = 'rgba(239, 68, 68, 0.15)';
            ctx.strokeStyle = '#ef4444';
        } else if (node.isBest) {
            // Best path = gold
            ctx.fillStyle = 'rgba(251, 191, 36, 0.2)';
            ctx.strokeStyle = '#fbbf24';
        } else {
            // Explored = green
            ctx.fillStyle = 'rgba(34, 197, 94, 0.15)';
            ctx.strokeStyle = '#22c55e';
        }

        ctx.lineWidth = node.isBest ? 3 : 2;
        ctx.fill();
        ctx.stroke();

        // Pruned X marker
        if (node.pruned) {
            ctx.beginPath();
            ctx.moveTo(x - 6, y - 6);
            ctx.lineTo(x + 6, y + 6);
            ctx.moveTo(x + 6, y - 6);
            ctx.lineTo(x - 6, y + 6);
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 2;
            ctx.stroke();
        }

        // Move label (above node)
        if (node.move && node.move !== 'Root') {
            ctx.fillStyle = '#e2e8f0';
            ctx.font = '10px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            ctx.fillText(node.move, x, y - NODE_RADIUS - 4);
        }

        // Score label (inside node)
        if (node.score !== null && node.score !== undefined) {
            ctx.fillStyle = node.pruned ? '#ef4444' : '#f1f5f9';
            ctx.font = 'bold 9px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(Math.round(node.score), x, y);
        }

        // Recurse
        if (node.children) {
            for (const child of node.children) {
                drawNodes(child);
            }
        }
    }

    /**
     * Draw legend in corner.
     */
    function drawLegend() {
        const x = 12, y = canvas.height - 70;
        ctx.font = '11px Inter, sans-serif';

        const items = [
            { color: '#22c55e', label: 'Explored' },
            { color: '#ef4444', label: 'Pruned' },
            { color: '#fbbf24', label: 'Best Path' }
        ];

        items.forEach((item, i) => {
            const iy = y + i * 20;
            ctx.beginPath();
            ctx.arc(x + 6, iy + 2, 6, 0, Math.PI * 2);
            ctx.fillStyle = item.color;
            ctx.globalAlpha = 0.3;
            ctx.fill();
            ctx.globalAlpha = 1;
            ctx.strokeStyle = item.color;
            ctx.lineWidth = 1.5;
            ctx.stroke();

            ctx.fillStyle = '#94a3b8';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillText(item.label, x + 18, iy + 2);
        });
    }

    /**
     * Draw message when no tree is available.
     */
    function drawEmptyMessage() {
        if (!ctx) return;
        ctx.fillStyle = '#475569';
        ctx.font = '14px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Make a move to see the AI search tree', canvas.width / 2, canvas.height / 2);
    }

    // --- Pan & Zoom handlers ---

    function onWheel(e) {
        e.preventDefault();
        const delta = e.deltaY > 0 ? 0.9 : 1.1;
        const newScale = Math.max(0.1, Math.min(3, transform.scale * delta));
        transform.scale = newScale;
        render();
    }

    function onMouseDown(e) {
        isDragging = true;
        dragStart = { x: e.clientX - transform.x, y: e.clientY - transform.y };
        canvas.style.cursor = 'grabbing';
    }

    function onMouseMove(e) {
        if (!isDragging) return;
        transform.x = e.clientX - dragStart.x;
        transform.y = e.clientY - dragStart.y;
        render();
    }

    function onMouseUp() {
        isDragging = false;
        if (canvas) canvas.style.cursor = 'grab';
    }

    return {
        init,
        setTree,
        clear,
        resizeCanvas
    };
})();
