import { useEffect, useRef, useState } from "react";
import { getTree } from "./api.js";
import { encodeLetters, MORSE_CODE } from "./morseTable.js";
import TreeView from "./components/TreeView.jsx";
import "./App.css";

const EDGE_MS = 320;
const AFTER_EDGE_MS = 120;
const BETWEEN_LETTERS_MS = 450;
const BETWEEN_WORDS_MS = 600;
const END_PAUSE_MS = 700;

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

export default function App() {
  const [tree, setTree] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [mode, setMode] = useState("encode"); // "encode" | "decode"
  const [inputValue, setInputValue] = useState("SOS");
  const [outputValue, setOutputValue] = useState("");
  const [tracePrefix, setTracePrefix] = useState("");
  const [hotEdge, setHotEdge] = useState(null);
  const [playing, setPlaying] = useState(false);
  const [skipHint, setSkipHint] = useState("");
  const animGen = useRef(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const t = await getTree();
        if (!cancelled) setTree(t);
      } catch (e) {
        if (!cancelled) setLoadError(e.message);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function runAnimation(morseWords, finalOutput) {
    const gen = ++animGen.current;
    setPlaying(true);
    setOutputValue("");
    setTracePrefix("");
    setHotEdge(null);

    if (!morseWords.length || !morseWords[0].length) {
      setPlaying(false);
      return;
    }

    for (let wi = 0; wi < morseWords.length; wi++) {
      if (animGen.current !== gen) return;
      const word = morseWords[wi];
      for (let li = 0; li < word.length; li++) {
        if (animGen.current !== gen) return;
        const code = word[li];
        if (!code) continue;

        let trace = "";
        setTracePrefix("");
        setHotEdge(null);
        await sleep(80);
        if (animGen.current !== gen) return;

        for (let si = 0; si < code.length; si++) {
          if (animGen.current !== gen) return;
          const sym = code[si];
          setHotEdge({ from: trace, ch: sym });
          await sleep(EDGE_MS);
          if (animGen.current !== gen) return;
          trace += sym;
          setTracePrefix(trace);
          setHotEdge(null);
          await sleep(AFTER_EDGE_MS);
        }
        if (animGen.current !== gen) return;
        await sleep(BETWEEN_LETTERS_MS);
      }
      if (animGen.current !== gen) return;
      if (wi < morseWords.length - 1) await sleep(BETWEEN_WORDS_MS);
    }

    if (animGen.current !== gen) return;
    setOutputValue(finalOutput);
    await sleep(END_PAUSE_MS);
    if (animGen.current !== gen) return;
    setTracePrefix("");
    setHotEdge(null);
    setPlaying(false);
  }

  function onProcess(e) {
    e.preventDefault();
    if (!inputValue.trim()) return;

    if (mode === "encode") {
      const { morse: m, skipped } = encodeLetters(inputValue);
      if (skipped.length) {
        setSkipHint(`Skipped characters: ${[...new Set(skipped)].join(", ")}`);
      } else {
        setSkipHint("");
      }
      
      if (!m.trim()) {
        setOutputValue("");
        setTracePrefix("");
        setHotEdge(null);
        return;
      }

      const words = inputValue.toUpperCase().trim().split(/\s+/).filter(Boolean);
      const morseWords = words.map(w => {
        const codes = [];
        for (let i = 0; i < w.length; i++) {
          if (MORSE_CODE[w[i]]) codes.push(MORSE_CODE[w[i]]);
        }
        return codes;
      });

      runAnimation(morseWords, m);
    } else {
      // Decode Mode
      setSkipHint("");
      const raw = inputValue.trim();
      // Split by 3 or more spaces for words
      const words = raw.split(/\s{3,}/);
      const morseWords = words.map(w => w.split(/\s+/).filter(Boolean));

      let decodedText = "";
      let hasErrors = false;

      for (let i = 0; i < morseWords.length; i++) {
        const w = morseWords[i];
        for (const code of w) {
          let curr = tree;
          let valid = true;
          for (const sym of code) {
            if (sym === '.') curr = curr?.left;
            else if (sym === '-') curr = curr?.right;
            else valid = false;
          }
          if (valid && curr && curr.value) {
            decodedText += curr.value;
          } else {
            decodedText += "?";
            hasErrors = true;
          }
        }
        if (i < morseWords.length - 1) decodedText += " ";
      }

      if (hasErrors) {
        setSkipHint("Some Morse codes were invalid or not found in the tree.");
      }

      runAnimation(morseWords, decodedText);
    }
  }

  const handleModeSwitch = (newMode) => {
    setMode(newMode);
    setInputValue("");
    setOutputValue("");
    setSkipHint("");
    setTracePrefix("");
    setHotEdge(null);
    animGen.current += 1; // Cancel any running animation
    setPlaying(false);
  };

  return (
    <div className="app-container">
      <header className="header">
        <div className="header-content">
          <h1>Morse Code Tree</h1>
          <p>Interactive Binary Tree Visualization</p>
        </div>
      </header>

      <main className="main-content">
        <form className="input-section" onSubmit={onProcess}>
          
          <div className="mode-toggle">
            <button 
              type="button" 
              className={`toggle-btn ${mode === 'encode' ? 'active' : ''}`}
              onClick={() => handleModeSwitch('encode')}
              disabled={playing}
            >
              Text → Morse
            </button>
            <button 
              type="button" 
              className={`toggle-btn ${mode === 'decode' ? 'active' : ''}`}
              onClick={() => handleModeSwitch('decode')}
              disabled={playing}
            >
              Morse → Text
            </button>
          </div>

          <div className="input-wrapper">
            <input
              className="text-input"
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              disabled={playing}
              autoComplete="off"
              spellCheck={false}
              placeholder={mode === 'encode' ? "Enter text (e.g. SOS)" : "Enter Morse (e.g. ... --- ...)"}
            />
            <button className="encode-btn" type="submit" disabled={playing || !inputValue.trim()}>
              {playing ? (
                <span className="btn-content">
                  <span className="spinner"></span> Animating...
                </span>
              ) : (
                mode === 'encode' ? "Encode" : "Decode"
              )}
            </button>
          </div>

          <div className={`output-section ${outputValue && !playing ? 'visible' : ''}`}>
            {outputValue && !playing && (
              <div className="morse-output">
                <span className="output-label">{mode === 'encode' ? 'MORSE CODE' : 'DECODED TEXT'}</span>
                <code className="output-code">{outputValue}</code>
              </div>
            )}
            {skipHint && <p className="warning-text">{skipHint}</p>}
          </div>
        </form>

        <section className="tree-section">
          <div className="tree-container">
            {loadError ? (
              <div className="error-box">
                <p>Could not load the tree.</p>
                <p>Start the API from the <code>backend</code> folder: <code>uvicorn main:app --reload</code></p>
              </div>
            ) : tree ? (
              <div className="tree-scroll-area">
                <div className="tree-scale-wrapper">
                  <TreeView node={tree} tracePrefix={tracePrefix} hotEdge={hotEdge} />
                </div>
              </div>
            ) : (
              <div className="loading-box">
                <div className="spinner large"></div>
                <p>Loading tree...</p>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}