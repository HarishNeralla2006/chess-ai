# ♟ Chess AI

### Interactive Chess Engine with Minimax & Alpha-Beta Pruning

Chess AI is an interactive browser-based chess engine designed to demonstrate how classical game-playing AI works.

The project combines a playable chess game with an **AI search engine**, **board evaluation system**, **Alpha-Beta pruning visualization**, and an **educational mode** that exposes the AI's decision-making process.

Instead of simply showing the AI's move, the application lets you see **how the move was calculated**.

---

## 🧠 What Makes This Project Different?

Most chess games hide the AI's decision-making process.

This project makes it visible.

When the AI calculates a move, it builds a search tree containing:

* Candidate moves
* Evaluated positions
* Alpha values
* Beta values
* Explored nodes
* Pruned nodes
* Best-move paths
* Search depth
* Calculation time

The search tree is then rendered interactively so the user can visually understand how **Minimax and Alpha-Beta Pruning** work.

```text
                    Current Position
                           │
             ┌─────────────┼─────────────┐
             │             │             │
           Move A        Move B        Move C
             │             │             │
        ┌────┴────┐   ┌────┴────┐        ✂
        │         │   │         │      Pruned
       A1        A2  B1        B2
        │         │   │         │
        ▼         ▼   ▼         ▼
      Score     Score Score    Score
                    │
                    ▼
              Best Move
```

---

## ✨ Features

### ♟ Fully Interactive Chessboard

Play chess directly in the browser with an interactive board.

The application handles:

* Piece movement
* Legal move validation
* Captures
* Check
* Checkmate
* Stalemate
* Castling
* En passant
* Pawn promotion
* Move history
* Captured pieces
* Game status

The game controller connects player interaction, move validation, AI calculation, and UI updates into a complete game loop.

---

### 🤖 Minimax AI

The computer opponent uses the **Minimax algorithm** to search possible future positions.

The engine alternates between:

```text
Maximizing Player
       ↓
Minimizing Player
       ↓
Maximizing Player
       ↓
Minimizing Player
       ↓
...
```

The AI searches the game tree to select the move that produces the strongest evaluated position.

---

### ✂️ Alpha-Beta Pruning

To reduce unnecessary computation, the engine implements **Alpha-Beta pruning**.

Instead of evaluating every possible branch:

```text
                    Root
             /       |       \
            A        B        C
          / | \    / | \    / | \
         ... ...  ... ...  ... ...
```

branches that cannot influence the final decision are cut off.

```text
                    Root
                 /    |    \
                A     B     C
               / \   / \
              ✓  ✓  ✓   ✂
                         │
                       Pruned
```

The engine tracks the number of explored and pruned nodes during every AI calculation.

---

### 📊 Search Statistics

After every AI move, the application displays performance information including:

* Search depth
* Nodes explored
* Nodes pruned
* Pruning efficiency
* Calculation time

Example:

```text
AI PERFORMANCE

Depth              3
Nodes Explored     12,482
Nodes Pruned        8,731
Efficiency             41.1%
Calculation Time      184 ms
```

The statistics are calculated directly from the AI search process.

---

### 🌲 Search Tree Visualization

The AI's search tree is rendered on an interactive canvas.

The visualization distinguishes between:

* **Explored nodes**
* **Pruned nodes**
* **Best-move paths**
* **Evaluation scores**

The tree can also be:

* Zoomed
* Panned
* Resized
* Automatically fitted to the available space

This makes the underlying search algorithm much easier to understand visually.

---

### 🧠 AI Thinking Mode

Enable **Show AI Thinking** to turn the application into an educational visualization tool.

The education panel exposes information such as:

```text
Search started
      ↓
Candidate move
      ↓
Position evaluation
      ↓
Alpha / Beta update
      ↓
Branch pruning
      ↓
Next candidate
      ↓
Best move
```

The engine records an educational search log alongside its normal calculation.

---

### 🎚️ Adjustable AI Difficulty

The search depth can be changed directly from the interface.

Available depth:

```text
1 ─── 2 ─── 3 ─── 4 ─── 5
```

Increasing depth allows the AI to look further ahead, while lower depths provide faster calculations.

The default search depth is **3**.

---

## ♟️ Board Evaluation

The engine evaluates chess positions using two major components:

### Material Evaluation

Pieces are assigned centipawn values:

| Piece  |  Value |
| ------ | -----: |
| Pawn   |    100 |
| Knight |    320 |
| Bishop |    330 |
| Rook   |    500 |
| Queen  |    900 |
| King   | 20,000 |

### Positional Evaluation

The engine also uses **piece-square tables** to reward useful piece placement.

These tables provide positional bonuses for concepts such as:

* Center control
* Piece development
* Pawn positioning
* King safety
* Piece activity

The final evaluation combines material and positional scores. Positive values represent an advantage for White, while negative values represent an advantage for Black.

---

## ⚡ Move Ordering

The AI orders candidate moves before searching them.

Captures and promotions are prioritized because good move ordering increases the effectiveness of Alpha-Beta pruning.

Captures use a **Most Valuable Victim / Least Valuable Attacker (MVV-LVA)** style priority.

```text
Candidate Moves
      │
      ▼
Prioritize Captures
      │
      ▼
Prioritize Promotions
      │
      ▼
Search Ordered Moves
      │
      ▼
More Effective Pruning
```

This optimization is implemented directly in the AI engine.

---

## 🏗️ Architecture

The project is organized into independent JavaScript modules.

```text
                    Chess AI
                       │
              ┌────────┴────────┐
              │                 │
           Game App          UI Layer
              │                 │
              ▼                 ▼
         AI Engine          Chessboard
              │
       ┌──────┼───────┐
       │      │       │
    Minimax  Eval   Moves
       │      │       │
       └──────┼───────┘
              │
              ▼
        Alpha-Beta Search
              │
       ┌──────┴───────┐
       ▼              ▼
 Search Tree      Education Log
       │              │
       ▼              ▼
   Canvas View     AI Thinking
```

---

## 📁 Project Structure

```text
chess-ai/
│
├── css/
│   └── styles.css
│
├── js/
│   ├── ai.js
│   ├── app.js
│   ├── board.js
│   ├── education.js
│   ├── evaluation.js
│   ├── moves.js
│   ├── rules.js
│   ├── tree.js
│   └── ui.js
│
├── chess_screenshot.png
├── chess_screenshot_light.png
├── chess_tree_optimized.png
├── index.html
└── .gitignore
```

The HTML entry point loads the modules in dependency order, beginning with board state and move logic and ending with the main application controller.

---

## 🔬 AI Pipeline

The AI calculation follows this general process:

```text
Current Board
     │
     ▼
Generate Legal Moves
     │
     ▼
Order Candidate Moves
     │
     ▼
Start Minimax
     │
     ├───────────────┐
     ▼               ▼
Maximizing       Minimizing
     │               │
     └───────┬───────┘
             ▼
      Alpha-Beta Check
             │
       ┌─────┴─────┐
       │           │
       ▼           ▼
    Continue      Prune
       │           │
       └─────┬─────┘
             ▼
       Evaluate Position
             │
             ▼
       Select Best Move
             │
             ▼
        Update Board
             │
             ▼
      Visualize Search
```

This pipeline is implemented in the AI module and connected to the game controller through `Chess.AI.getBestMove()`.

---

## 🎓 Educational Value

This project can be used to understand several important concepts in Artificial Intelligence and Algorithms:

### Game Theory

* Two-player zero-sum games
* Adversarial search
* Optimal decision making

### Artificial Intelligence

* Minimax
* Alpha-Beta pruning
* Heuristic evaluation
* Search-space reduction

### Algorithm Optimization

* Move ordering
* Branch pruning
* Search-depth trade-offs
* Performance measurement

### Data Visualization

* Tree structures
* Recursive layouts
* Interactive canvas rendering
* Search-path visualization

---

## 🛠️ Technologies

The project intentionally uses lightweight browser technologies:

* **HTML5**
* **CSS3**
* **JavaScript**
* **HTML Canvas**

No framework or external chess engine is required.

The application's modules are loaded directly from the HTML entry point.

---

## 🚀 Running the Project

Clone the repository:

```bash
git clone https://github.com/HarishNeralla2006/chess-ai.git
cd chess-ai
```

Because the project is built with vanilla HTML, CSS, and JavaScript, it can be opened directly in a browser.

For the best development experience, serve the project through a local HTTP server.

Example:

```bash
python -m http.server 8000
```

Then open:

```text
http://localhost:8000
```

---

## 🎮 How to Use

### 1. Start a Game

Open the application and start playing against the AI.

### 2. Make a Move

Select a chess piece and make a legal move.

### 3. Watch the AI

The AI calculates its response using Minimax with Alpha-Beta pruning.

### 4. Inspect the Statistics

After the AI moves, inspect:

* Search depth
* Nodes explored
* Nodes pruned
* Efficiency
* Calculation time

### 5. Explore the Search Tree

Use the tree visualization to see how the AI explored the position.

### 6. Enable AI Thinking

Turn on **Show AI Thinking** to inspect the educational search log.

### 7. Change Difficulty

Use the depth slider to experiment with different search depths.

---

## 📚 Algorithms Used

### Minimax

Minimax searches future game states assuming both players make optimal decisions.

### Alpha-Beta Pruning

Alpha-Beta pruning eliminates branches that cannot affect the final decision.

### Heuristic Evaluation

Board positions are evaluated using:

```text
Material Value
      +
Piece-Square Position
      =
Board Evaluation
```

### Move Ordering

Captures and promotions are searched earlier to improve pruning efficiency.

---

## ⚙️ Performance

Search performance depends heavily on the selected depth and the complexity of the current position.

The application measures:

```text
Nodes Explored
Nodes Pruned
Elapsed Time
Pruning Efficiency
```

This makes the project useful not only as a chess game, but also as a practical demonstration of how search optimizations affect computational performance.

---

## 🔮 Future Improvements

Potential extensions include:

* [ ] Iterative deepening
* [ ] Transposition tables
* [ ] Zobrist hashing
* [ ] Quiescence search
* [ ] Killer-move heuristic
* [ ] History heuristic
* [ ] Opening book
* [ ] Endgame tablebases
* [ ] Principal variation display
* [ ] Move notation improvements
* [ ] Game save/load
* [ ] PGN export
* [ ] Player-vs-player mode
* [ ] AI-vs-AI mode
* [ ] Stronger evaluation functions
* [ ] Mobile optimization
* [ ] Web Workers for non-blocking AI search

---

## 🎯 Project Goal

The goal of Chess AI is not simply to create a computer that plays chess.

It is to make the **algorithm behind the computer player visible**.

```text
                 PLAY CHESS
                     │
                     ▼
                AI MAKES MOVE
                     │
                     ▼
              SEE THE SEARCH
                     │
          ┌──────────┴──────────┐
          ▼                     ▼
      Search Tree          AI Thinking
          │                     │
          └──────────┬──────────┘
                     ▼
              UNDERSTAND AI
```

The project turns an otherwise invisible algorithm into something that can be explored, measured, and understood.

---

## 👨‍💻 Author

**Harish Neralla**

Computer Science & Engineering

GitHub:
https://github.com/HarishNeralla2006

---

## ⭐ Chess AI

> **Play the game. See the search. Understand the algorithm.**
