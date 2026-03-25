/**
 * ai.js — Chess AI Engine (Minimax + Alpha-Beta Pruning)
 * 
 * Core AI search algorithm with:
 * - Minimax with Alpha-Beta Pruning
 * - Move ordering (captures first) for better pruning
 * - Tree data collection for visualization
 * - Performance statistics (nodes explored, pruned, time)
 */

Chess.AI = (() => {
    'use strict';

    const { cloneState, makeMove, coordToAlgebraic } = Chess.Board;
    const { generateMoves } = Chess.Moves;
    const { evaluateBoard } = Chess.Evaluation;
    const { isCheckmate, isStalemate } = Chess.Rules;

    // --- Stats for current search ---
    let stats = {
        nodesExplored: 0,
        nodesPruned: 0,
        startTime: 0,
        elapsed: 0,
        depth: 3
    };

    // --- Tree data for visualization ---
    let treeRoot = null;
    let educationLog = [];

    /**
     * Get the best move for the current player.
     * 
     * @param {Object} state - Current game state
     * @param {number} depth - Search depth (1-5)
     * @param {boolean} collectTree - Whether to collect tree data for visualization
     * @returns {{ move, score, stats, tree, log }}
     */
    function getBestMove(state, depth = 3, collectTree = false) {
        stats = {
            nodesExplored: 0,
            nodesPruned: 0,
            startTime: performance.now(),
            elapsed: 0,
            depth: depth
        };
        educationLog = [];

        const isMaximizing = state.turn === 'w';
        const moves = generateMoves(state);

        if (moves.length === 0) {
            return { move: null, score: 0, stats, tree: null, log: [] };
        }

        // Order moves: captures first for better pruning
        orderMoves(state, moves);

        let bestMove = moves[0];
        let bestScore = isMaximizing ? -Infinity : Infinity;
        let alpha = -Infinity;
        let beta = Infinity;

        // Build tree root for visualization
        treeRoot = collectTree ? {
            move: 'Root',
            score: null,
            alpha: alpha,
            beta: beta,
            depth: 0,
            isMaximizing: isMaximizing,
            children: [],
            pruned: false,
            isBest: false
        } : null;

        logEducation(`🔍 Starting search at depth ${depth} for ${isMaximizing ? 'White' : 'Black'}`);
        logEducation(`   Initial α = -∞, β = +∞`);

        for (let i = 0; i < moves.length; i++) {
            const move = moves[i];
            const moveStr = formatMove(move);
            const childState = cloneState(state);
            makeMove(childState, move);

            // Create tree node for this move
            const treeNode = collectTree ? {
                move: moveStr,
                score: null,
                alpha: alpha,
                beta: beta,
                depth: 1,
                isMaximizing: !isMaximizing,
                children: [],
                pruned: false,
                isBest: false
            } : null;

            if (treeRoot) treeRoot.children.push(treeNode);

            logEducation(`\n📌 Evaluating move ${i + 1}/${moves.length}: ${moveStr}`);

            const score = minimax(
                childState, depth - 1, alpha, beta,
                !isMaximizing, treeNode, 1
            );

            if (treeNode) treeNode.score = score;

            logEducation(`   ← Score: ${score} (α=${fmtVal(alpha)}, β=${fmtVal(beta)})`);

            if (isMaximizing) {
                if (score > bestScore) {
                    bestScore = score;
                    bestMove = move;
                    logEducation(`   ✅ New best move! ${moveStr} with score ${score}`);
                }
                alpha = Math.max(alpha, score);
            } else {
                if (score < bestScore) {
                    bestScore = score;
                    bestMove = move;
                    logEducation(`   ✅ New best move! ${moveStr} with score ${score}`);
                }
                beta = Math.min(beta, score);
            }
        }

        if (treeRoot) {
            treeRoot.score = bestScore;
            // Mark best path
            for (const child of treeRoot.children) {
                if (child.score === bestScore) {
                    child.isBest = true;
                    break;
                }
            }
        }

        stats.elapsed = performance.now() - stats.startTime;
        logEducation(`\n🏁 Search complete in ${stats.elapsed.toFixed(0)}ms`);
        logEducation(`   Nodes explored: ${stats.nodesExplored}, Pruned: ${stats.nodesPruned}`);
        logEducation(`   Best move: ${formatMove(bestMove)} (score: ${bestScore})`);

        return {
            move: bestMove,
            score: bestScore,
            stats: { ...stats },
            tree: treeRoot,
            log: [...educationLog]
        };
    }

    /**
     * Minimax with Alpha-Beta Pruning.
     * 
     * @param {Object} state - Current game state
     * @param {number} depth - Remaining search depth
     * @param {number} alpha - Best value for maximizing player
     * @param {number} beta - Best value for minimizing player
     * @param {boolean} isMaximizing - Whether current player is maximizing
     * @param {Object|null} parentNode - Parent tree node for visualization
     * @param {number} currentDepth - Current depth in tree (for display)
     * @returns {number} Evaluation score
     */
    function minimax(state, depth, alpha, beta, isMaximizing, parentNode, currentDepth) {
        stats.nodesExplored++;

        // Terminal condition: leaf node
        if (depth === 0) {
            const score = evaluateBoard(state);
            return score;
        }

        const moves = generateMoves(state);

        // No legal moves: checkmate or stalemate
        if (moves.length === 0) {
            if (isCheckmate(state)) {
                // Checkmate: worst score for the checkmated player
                // Add depth bonus so AI prefers faster checkmates
                return isMaximizing ? -20000 + currentDepth : 20000 - currentDepth;
            }
            return 0; // Stalemate = draw
        }

        // Order moves for better pruning
        orderMoves(state, moves);

        const indent = '   '.repeat(currentDepth);

        if (isMaximizing) {
            let maxEval = -Infinity;

            for (let i = 0; i < moves.length; i++) {
                const move = moves[i];
                const moveStr = formatMove(move);
                const childState = cloneState(state);
                makeMove(childState, move);

                // Create tree node
                const treeNode = parentNode ? {
                    move: moveStr,
                    score: null,
                    alpha: alpha,
                    beta: beta,
                    depth: currentDepth + 1,
                    isMaximizing: false,
                    children: [],
                    pruned: false,
                    isBest: false
                } : null;

                if (parentNode) parentNode.children.push(treeNode);

                const evalScore = minimax(
                    childState, depth - 1, alpha, beta,
                    false, treeNode, currentDepth + 1
                );

                if (treeNode) treeNode.score = evalScore;
                maxEval = Math.max(maxEval, evalScore);
                alpha = Math.max(alpha, evalScore);

                // Alpha-Beta Pruning: prune when beta <= alpha
                if (beta <= alpha) {
                    stats.nodesPruned++;
                    logEducation(`${indent}✂️  Pruned at ${moveStr} (β=${fmtVal(beta)} ≤ α=${fmtVal(alpha)})`);

                    // Mark remaining moves as pruned in tree
                    if (parentNode) {
                        for (let j = i + 1; j < moves.length; j++) {
                            parentNode.children.push({
                                move: formatMove(moves[j]),
                                score: null,
                                alpha: alpha,
                                beta: beta,
                                depth: currentDepth + 1,
                                isMaximizing: false,
                                children: [],
                                pruned: true,
                                isBest: false
                            });
                        }
                    }
                    break;
                }
            }
            return maxEval;
        } else {
            let minEval = Infinity;

            for (let i = 0; i < moves.length; i++) {
                const move = moves[i];
                const moveStr = formatMove(move);
                const childState = cloneState(state);
                makeMove(childState, move);

                const treeNode = parentNode ? {
                    move: moveStr,
                    score: null,
                    alpha: alpha,
                    beta: beta,
                    depth: currentDepth + 1,
                    isMaximizing: true,
                    children: [],
                    pruned: false,
                    isBest: false
                } : null;

                if (parentNode) parentNode.children.push(treeNode);

                const evalScore = minimax(
                    childState, depth - 1, alpha, beta,
                    true, treeNode, currentDepth + 1
                );

                if (treeNode) treeNode.score = evalScore;
                minEval = Math.min(minEval, evalScore);
                beta = Math.min(beta, evalScore);

                // Alpha-Beta Pruning
                if (beta <= alpha) {
                    stats.nodesPruned++;
                    logEducation(`${indent}✂️  Pruned at ${moveStr} (β=${fmtVal(beta)} ≤ α=${fmtVal(alpha)})`);

                    if (parentNode) {
                        for (let j = i + 1; j < moves.length; j++) {
                            parentNode.children.push({
                                move: formatMove(moves[j]),
                                score: null,
                                alpha: alpha,
                                beta: beta,
                                depth: currentDepth + 1,
                                isMaximizing: true,
                                children: [],
                                pruned: true,
                                isBest: false
                            });
                        }
                    }
                    break;
                }
            }
            return minEval;
        }
    }

    /**
     * Order moves to improve pruning efficiency.
     * Captures and promotions are searched first.
     */
    function orderMoves(state, moves) {
        moves.sort((a, b) => {
            const scoreA = moveOrderScore(state, a);
            const scoreB = moveOrderScore(state, b);
            return scoreB - scoreA;
        });
    }

    /**
     * Assign a priority score to a move for ordering.
     */
    function moveOrderScore(state, move) {
        let score = 0;
        const target = state.board[move.to[0]][move.to[1]];

        // Captures: MVV-LVA (Most Valuable Victim - Least Valuable Attacker)
        if (target) {
            const victimValue = Chess.Evaluation.PIECE_VALUES[target[1]] || 0;
            const attackerValue = Chess.Evaluation.PIECE_VALUES[
                state.board[move.from[0]][move.from[1]]?.[1]
            ] || 0;
            score += 10000 + victimValue - attackerValue / 100;
        }

        // Promotions
        if (move.promotion) {
            score += move.promotion === 'Q' ? 9000 : 5000;
        }

        return score;
    }

    /**
     * Format a move for display.
     */
    function formatMove(move) {
        if (!move) return '??';
        const from = coordToAlgebraic(move.from[0], move.from[1]);
        const to = coordToAlgebraic(move.to[0], move.to[1]);
        let str = `${from}→${to}`;
        if (move.promotion) str += `=${move.promotion}`;
        if (move.castling) str = move.castling === 'K' ? 'O-O' : 'O-O-O';
        return str;
    }

    /**
     * Format a value for display (handle Infinity).
     */
    function fmtVal(v) {
        if (v === Infinity) return '+∞';
        if (v === -Infinity) return '-∞';
        return v.toString();
    }

    /**
     * Add to education log.
     */
    function logEducation(msg) {
        educationLog.push(msg);
    }

    return {
        getBestMove,
        formatMove
    };
})();
