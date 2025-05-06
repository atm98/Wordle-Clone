import { useEffect, useState } from "react";
import "./styles.css";

const WORD_LENGTH = 5;
const MAX_ATTEMPT = 6;
const GAME_STATUSES = { NONE: "", WON: "WON", LOST: "LOST" };

export default function App() {
  const [currentAttempt, setCurrentAttempt] = useState(0);
  const [guessGrid, setGuessGrid] = useState(
    Array(MAX_ATTEMPT)
      .fill(null)
      .map(() => Array.from({ length: WORD_LENGTH }, () => ["", 0]))
  );
  const [gameStatus, setGameStatus] = useState(GAME_STATUSES.NONE);
  const [word, setWord] = useState("");
  const [wordMap, setWordMap] = useState(new Map());
  const [validWords, setValidWords] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [startGame, setStartGame] = useState(false);
  const [gameScore, setGameScore] = useState(0);

  useEffect(() => {
    const fetchWords = async () => {
      try {
        const response = await fetch(
          "https://api.datamuse.com/words?max=1000&sp=?????"
        );
        const words = await response.json();
        const selectedWord =
          words[Math.floor(Math.random() * words.length)].word.toUpperCase();

        setWord(selectedWord);
        setValidWords(words.map((w) => w.word.toUpperCase()));

        const map = new Map();
        [...selectedWord].forEach((char, i) => {
          if (!map.has(char)) map.set(char, []);
          map.get(char).push(i);
        });
        setWordMap(map);
        // console.log(map);
      } catch (err) {
        console.error("Failed to fetch words:", err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchWords();
  }, []);

  useEffect(() => {
    setTimeout(() => {
      if (gameStatus === GAME_STATUSES.WON)
        alert("GAME WON!!!!" + "\n" + "Score: " + gameScore);
      if (gameStatus === GAME_STATUSES.LOST)
        alert("GAME LOST!!!!" + "\n" + "Score: " + gameScore);
    }, 2000);
  }, [gameStatus]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (gameStatus !== GAME_STATUSES.NONE || word === "" || isLoading) return;

      const row = [...guessGrid[currentAttempt]];
      const filledIndex = row.findIndex(([char]) => char === "");
      const lastFilled = filledIndex === -1 ? WORD_LENGTH - 1 : filledIndex - 1;

      if (e.key === "Backspace" && lastFilled >= 0) {
        row[lastFilled] = ["", 0];
        updateGrid(row);
      } else if (e.key === "Enter" && lastFilled === WORD_LENGTH - 1) {
        const guessedWord = row.map(([c]) => c).join("");
        if (!validWords.includes(guessedWord)) {
          alert("Word not in list");
          return;
        }
        validateGuess(row);
      } else if (/^[a-zA-Z]$/.test(e.key)) {
        if (filledIndex >= 0 && filledIndex < WORD_LENGTH) {
          row[filledIndex] = [e.key.toUpperCase(), 0];
          updateGrid(row);
        }
      }
    };

    const updateGrid = (newRow) => {
      setGuessGrid((prev) =>
        prev.map((r, i) => (i === currentAttempt ? newRow : r))
      );
    };

    const validateGuess = (row) => {
      let matchCount = 0;
      let unMatchCount = 0;
      let misMatchCount = 0;

      const newRow = row.map(([char], i) => {
        if (!wordMap.has(char)) {
          unMatchCount++;
          return [char, 3]; // Not Matched
        }
        if (wordMap.get(char).includes(i)) {
          matchCount++;
          return [char, 2]; // Matched
        }
        misMatchCount++;
        return [char, 1]; // unMatched
      });

      updateGrid(newRow);
      let rowScore =
        (unMatchCount * 2 + misMatchCount * 1 + matchCount * 0) *
        (currentAttempt + 1);
      console.log(rowScore);
      setGameScore((prev) => prev + rowScore);
      if (matchCount === WORD_LENGTH) return setGameStatus(GAME_STATUSES.WON);
      if (currentAttempt === MAX_ATTEMPT - 1) {
        setGameStatus(GAME_STATUSES.LOST);
      } else {
        setCurrentAttempt((a) => a + 1);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    guessGrid,
    currentAttempt,
    gameStatus,
    word,
    wordMap,
    validWords,
    isLoading,
  ]);

  return (
    <div className="App">
      {word}
      <div className="Title">WORDLE CLONE</div>
      {startGame ? (
        <GameBoard guessGrid={guessGrid} score={gameScore} />
      ) : isLoading ? (
        <div className="LoadingMessage">Loading... Please wait</div>
      ) : (
        <div className="StartMessage">
          Game is ready! Start playing!
          <div className="ButtonContainer">
            <button
              className="GameStartButton"
              onClick={() => setStartGame(true)}
            >
              START GAME
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function GameBoard({ guessGrid, score }) {
  return (
    <div className="Board">
      {guessGrid.map((row, i) => (
        <GuessRow key={i} guessRowArr={row} />
      ))}
      <div>Current Score: {score}</div>
    </div>
  );
}

function GuessRow({ guessRowArr }) {
  return (
    <div className="Row">
      {guessRowArr.map((value, i) => (
        <Box key={i} index={i} value={value} />
      ))}
    </div>
  );
}

function Box({ index, value }) {
  const [char, status] = value;
  const statusClass = ["", "MisMatched", "Matched", "UnMatched"][status] || "";
  return (
    <div
      className={`Box ${statusClass}`}
      style={{ animationDelay: `${index * 0.2}s` }}
    >
      {char}
    </div>
  );
}
