import React, { useEffect, useMemo, useRef, useState } from "react";
import confetti from "canvas-confetti";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { RotateCcw, Star, Trophy, Sparkles } from "lucide-react";

const LETTERS = ["A", "B", "C", "D"];

function shuffle(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function playTone(type = "correct") {
  if (typeof window === "undefined") return;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;
  const ctx = new AudioContextClass();
  const now = ctx.currentTime;
  const notes = type === "correct" ? [523.25, 659.25, 783.99] : [330, 280, 220];

  notes.forEach((freq, index) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type === "correct" ? "triangle" : "sawtooth";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, now + index * 0.12);
    gain.gain.exponentialRampToValueAtTime(0.12, now + index * 0.12 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + index * 0.12 + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + index * 0.12);
    osc.stop(now + index * 0.12 + 0.16);
  });
}

const GRAMMAR_BANK = {
  properCommon: [
    { prompt: "Which word is a proper noun?", options: ["city", "Emma", "school", "park"], answer: 1, emoji: "👧", type: "proper/common nouns" },
    { prompt: "Which word is a common noun?", options: ["Monday", "Jamaica", "teacher", "Noah"], answer: 2, emoji: "🧑‍🏫", type: "proper/common nouns" },
    { prompt: "Which sentence uses capitals correctly?", options: ["my aunt lives in Brazil.", "My aunt lives in brazil.", "My aunt lives in Brazil.", "my Aunt lives in Brazil."], answer: 2, emoji: "🌎", type: "capital letters" },
    { prompt: "Which word should begin with a capital letter?", options: ["banana", "river", "friday", "shoe"], answer: 2, emoji: "📅", type: "capital letters" },
    { prompt: "Which word is a proper noun?", options: ["girl", "beach", "Trinidad", "game"], answer: 2, emoji: "🏝️", type: "proper/common nouns" },
  ],
  pronouns: [
    { prompt: "Which word is a pronoun?", options: ["they", "rabbit", "green", "hop"], answer: 0, emoji: "👫", type: "pronouns" },
    { prompt: "Choose the best pronoun: Ava has a kite. ___ is red.", options: ["He", "It", "We", "They"], answer: 1, emoji: "🪁", type: "pronouns" },
    { prompt: "Which word can replace 'Liam and I' in a sentence?", options: ["she", "we", "it", "him"], answer: 1, emoji: "🙋", type: "pronouns" },
    { prompt: "Choose the correct pronoun: The boys are running. ___ are fast.", options: ["He", "She", "They", "It"], answer: 2, emoji: "🏃‍♂️🏃‍♂️", type: "pronouns" },
  ],
  verbs: [
    { prompt: "Which word is a verb?", options: ["table", "sing", "yellow", "sandwich"], answer: 1, emoji: "🎤", type: "verbs" },
    { prompt: "Which word shows an action?", options: ["skip", "pencil", "soft", "garden"], answer: 0, emoji: "🦘", type: "verbs" },
    { prompt: "Choose the verb in this sentence: The baby sleeps.", options: ["The", "baby", "sleeps", "none"], answer: 2, emoji: "👶", type: "verbs" },
    { prompt: "Which word is a verb?", options: ["laugh", "tiger", "purple", "window"], answer: 0, emoji: "😂", type: "verbs" },
  ],
  adjectives: [
    { prompt: "Which word is an adjective?", options: ["happy", "run", "desk", "under"], answer: 0, emoji: "😊", type: "adjectives" },
    { prompt: "Which word best completes the sentence? The ___ puppy barked.", options: ["blue", "jump", "under", "she"], answer: 0, emoji: "🐶", type: "adjectives" },
    { prompt: "Which word describes the noun? The tiny ant crawled away.", options: ["tiny", "ant", "crawled", "away"], answer: 0, emoji: "🐜", type: "adjectives" },
    { prompt: "Which word is an adjective?", options: ["bright", "clap", "sister", "over"], answer: 0, emoji: "☀️", type: "adjectives" },
  ],
  prepositions: [
    { prompt: "Which word is a preposition?", options: ["under", "climb", "sweet", "child"], answer: 0, emoji: "⬇️", type: "prepositions" },
    { prompt: "Choose the correct word: The cat is ___ the chair.", options: ["between", "sing", "fluffy", "he"], answer: 0, emoji: "🐱", type: "prepositions" },
    { prompt: "Which word tells where the ball is? The ball rolled into the box.", options: ["ball", "rolled", "into", "box"], answer: 2, emoji: "⚽", type: "prepositions" },
  ],
  punctuation: [
    { prompt: "Which sentence needs a question mark?", options: ["I like mangoes", "Where is my pencil", "The bird is singing", "We went home"], answer: 1, emoji: "❓", type: "question marks" },
    { prompt: "Which sentence uses the correct punctuation?", options: ["Can you help me.", "Can you help me?", "Can you help me,", "Can you help me!"], answer: 1, emoji: "🙋‍♀️", type: "question marks" },
    { prompt: "Which sentence needs a full stop?", options: ["Please sit down", "What is your name", "Where are my shoes", "Can we play now"], answer: 0, emoji: "🛑", type: "full stops" },
    { prompt: "Which sentence is correct?", options: ["the sun is hot.", "The sun is hot", "The sun is hot.", "the sun is hot"], answer: 2, emoji: "🌞", type: "capital letters & full stops" },
    { prompt: "Which sentence is correct?", options: ["Do you like cake?", "do you like cake?", "Do you like cake.", "do you like cake."], answer: 0, emoji: "🍰", type: "capital letters & question marks" },
  ],
};

const MATH_BANK = [
  { prompt: "7 + 5 = ?", options: ["10", "11", "12", "13"], answer: 2, emoji: "➕", type: "addition" },
  { prompt: "9 + 8 = ?", options: ["15", "16", "17", "18"], answer: 2, emoji: "➕", type: "addition" },
  { prompt: "6 + 6 = ?", options: ["10", "11", "12", "13"], answer: 2, emoji: "➕", type: "addition" },
  { prompt: "10 + 5 = ?", options: ["13", "14", "15", "16"], answer: 2, emoji: "➕", type: "addition" },
  { prompt: "15 - 6 = ?", options: ["7", "8", "9", "10"], answer: 2, emoji: "➖", type: "subtraction" },
  { prompt: "20 - 9 = ?", options: ["10", "11", "12", "13"], answer: 1, emoji: "➖", type: "subtraction" },
  { prompt: "14 - 5 = ?", options: ["7", "8", "9", "10"], answer: 2, emoji: "➖", type: "subtraction" },
  { prompt: "18 - 7 = ?", options: ["9", "10", "11", "12"], answer: 2, emoji: "➖", type: "subtraction" },
  { prompt: "If you have 8 mangoes and get 4 more, how many now?", options: ["10", "11", "12", "13"], answer: 2, emoji: "🥭", type: "word problem" },
  { prompt: "Sara has 6 pencils and gets 3 more. How many pencils now?", options: ["7", "8", "9", "10"], answer: 2, emoji: "✏️", type: "word problem" },
  { prompt: "Tom had 12 sweets. He ate 5. How many are left?", options: ["6", "7", "8", "9"], answer: 1, emoji: "🍬", type: "word problem" },
  { prompt: "A cube looks like which object?", options: ["ball ⚽", "dice 🎲", "can 🥤", "cone 🍦"], answer: 1, emoji: "🧊", type: "shapes" },
  { prompt: "Which shape is round like a ball?", options: ["cube 🧊", "sphere ⚽", "cone 🍦", "cuboid 📦"], answer: 1, emoji: "⚽", type: "shapes" },
  { prompt: "A soda can is shaped like a cylinder.", options: ["True", "False", "Maybe", "Not sure"], answer: 0, emoji: "🥤", type: "shapes" },
  { prompt: "Which shape looks like an ice-cream cone?", options: ["cube 🧊", "cone 🍦", "sphere ⚽", "cuboid 📦"], answer: 1, emoji: "🍦", type: "shapes" },
  { prompt: "Which is longer?", options: ["6 clips 📎📎📎📎📎📎", "8 clips 📎📎📎📎📎📎📎📎", "same length", "not sure"], answer: 1, emoji: "📏", type: "measurement" },
  { prompt: "Which is shorter?", options: ["10 clips 📎📎📎📎📎📎📎📎📎📎", "5 clips 📎📎📎📎📎", "same", "not sure"], answer: 1, emoji: "📏", type: "measurement" },
  { prompt: "A toy costs TT$10. You have TT$12. Can you buy it?", options: ["Yes 👍", "No ❌", "Need TT$5", "Need TT$10"], answer: 0, emoji: "💰", type: "money" },
  { prompt: "A snack costs TT$7. You have TT$5. How much more do you need?", options: ["1 dollar 🪙", "2 dollars 🪙🪙", "3 dollars 🪙🪙🪙", "4 dollars 🪙🪙🪙🪙"], answer: 1, emoji: "🍪", type: "money" },
  { prompt: "Juice costs TT$6. You have TT$10. Do you have enough?", options: ["Yes 👍", "No ❌", "Need TT$2", "Need TT$5"], answer: 0, emoji: "🧃", type: "money" },
  { prompt: "A pencil costs TT$4. You have TT$3. How much more do you need?", options: ["1 dollar 🪙", "2 dollars 🪙🪙", "3 dollars 🪙🪙🪙", "4 dollars 🪙🪙🪙🪙"], answer: 0, emoji: "✏️", type: "money" },
];

const SHOP_ITEMS = [
  { name: "Juice Box", emoji: "🧃", price: 6 },
  { name: "Cookie", emoji: "🍪", price: 4 },
  { name: "Pencil", emoji: "✏️", price: 3 },
  { name: "Toy Car", emoji: "🚗", price: 8 },
  { name: "Book", emoji: "📘", price: 7 },
  { name: "Ball", emoji: "⚽", price: 5 },
  { name: "Crayons", emoji: "🖍️", price: 9 },
  { name: "Teddy", emoji: "🧸", price: 10 },
];

const SPELLING_LISTS = {
  testWords: ["twenty", "cube", "community", "urban", "where", "some", "about", "rural", "metal", "land"],
  examWords: ["square", "solid", "twelve", "could", "together", "eleven", "above", "bought", "fifteen", "because", "cone", "hugged", "material", "cylinder", "school"],
};

const SPELLING_CLUES = {
  twenty: { emoji: "🔢", hint: "A number after nineteen.", scene: "2️⃣0️⃣" },
  cube: { emoji: "🧊", hint: "A 3D shape like a dice box.", scene: "🎲🧊" },
  community: { emoji: "🏘️", hint: "A group of people living together in one area.", scene: "🏠🏠🏫🌳" },
  urban: { emoji: "🏙️", hint: "This means city-like.", scene: "🏢🚕🚦" },
  where: { emoji: "❓", hint: "A question word about place.", scene: "🗺️❓" },
  some: { emoji: "🍪", hint: "Not all, just a few.", scene: "🍪🍪" },
  about: { emoji: "💬", hint: "On the subject of something.", scene: "🗣️📘" },
  rural: { emoji: "🌾", hint: "This means countryside.", scene: "🌳🐄🚜" },
  metal: { emoji: "🥄", hint: "A strong material used to make spoons and pans.", scene: "🥄🔩" },
  land: { emoji: "🏝️", hint: "Ground, not sea.", scene: "🌍🏞️" },
  square: { emoji: "🟦", hint: "A flat shape with 4 equal sides.", scene: "⬜📐" },
  solid: { emoji: "🧱", hint: "Not liquid and not gas.", scene: "🧊🧱" },
  twelve: { emoji: "🕛", hint: "A number after eleven.", scene: "1️⃣2️⃣" },
  could: { emoji: "🤔", hint: "A word for something possible.", scene: "💭✅" },
  together: { emoji: "🤝", hint: "Side by side, not apart.", scene: "👫🤝" },
  eleven: { emoji: "⚽", hint: "A number after ten.", scene: "1️⃣1️⃣" },
  above: { emoji: "⬆️", hint: "Higher than something.", scene: "☁️⬆️🏠" },
  bought: { emoji: "🛍️", hint: "The past tense of buy.", scene: "🛒➡️🛍️" },
  fifteen: { emoji: "🔢", hint: "A number after fourteen.", scene: "1️⃣5️⃣" },
  because: { emoji: "💡", hint: "A word used to give a reason.", scene: "❓➡️💡" },
  cone: { emoji: "🍦", hint: "A 3D shape like an ice-cream cone.", scene: "🍦📐" },
  hugged: { emoji: "🤗", hint: "Wrapped arms around someone.", scene: "🧒🤗🧒" },
  material: { emoji: "🧵", hint: "What something is made from.", scene: "🪵🧵🔩" },
  cylinder: { emoji: "🥤", hint: "A 3D shape like a can.", scene: "🥫🥤" },
  school: { emoji: "🏫", hint: "A place where children learn.", scene: "🚌🏫📚" },
};

function buildGrammarQuiz() {
  const selected = [
    ...shuffle(GRAMMAR_BANK.properCommon).slice(0, 4),
    ...shuffle(GRAMMAR_BANK.pronouns).slice(0, 3),
    ...shuffle(GRAMMAR_BANK.verbs).slice(0, 3),
    ...shuffle(GRAMMAR_BANK.adjectives).slice(0, 3),
    ...shuffle(GRAMMAR_BANK.prepositions).slice(0, 3),
    ...shuffle(GRAMMAR_BANK.punctuation).slice(0, 4),
  ];
  return shuffle(selected).map((q, index) => ({ id: index + 1, ...q }));
}

function buildMathQuiz() {
  return shuffle(MATH_BANK).slice(0, 20).map((q, i) => ({ id: i + 1, ...q }));
}

function scoreMessage(score, total) {
  const pct = (score / total) * 100;
  if (pct === 100) return { title: "Legend Star!", text: "You lit up every answer.", stars: 3 };
  if (pct >= 85) return { title: "Super Star!", text: "Fantastic work!", stars: 3 };
  if (pct >= 60) return { title: "Great Effort!", text: "Nice job. Keep going!", stars: 2 };
  return { title: "Keep Going!", text: "Practice makes progress.", stars: 1 };
}

export default function InteractiveGrammarQuizApp() {
  const [quizSeed, setQuizSeed] = useState(1);
  const [level, setLevel] = useState("grammar");
  const [character, setCharacter] = useState({ name: "Explorer Alex", emoji: "🧑‍🚀" });
  const [answers, setAnswers] = useState({});
  const [current, setCurrent] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [coins, setCoins] = useState(0);
  const previousAnswerRef = useRef({});

  const [shopRound, setShopRound] = useState(0);
  const [selectedItem, setSelectedItem] = useState(SHOP_ITEMS[0]);
  const [wallet, setWallet] = useState([]);
  const [basket, setBasket] = useState([]);
  const [shopMessage, setShopMessage] = useState("Drag TT coins or notes into the basket to pay.");
  const [shopStars, setShopStars] = useState(0);

  const [spellingMode, setSpellingMode] = useState("picture");
  const [spellingInput, setSpellingInput] = useState("");
  const [spellingIndex, setSpellingIndex] = useState(0);
  const [spellingScore, setSpellingScore] = useState(0);
  const [spellingChecked, setSpellingChecked] = useState(false);
  const [spellingResult, setSpellingResult] = useState(null);

  const characters = [
    { name: "Explorer Alex", emoji: "🧑‍🚀" },
    { name: "Captain Maya", emoji: "🦸‍♀️" },
    { name: "Ninja Leo", emoji: "🥷" },
    { name: "Robot Zed", emoji: "🤖" },
    { name: "Scientist Luna", emoji: "👩‍🔬" },
    { name: "Knight Aria", emoji: "🛡️" },
    { name: "Ranger Kai", emoji: "🏹" },
    { name: "Pilot Nova", emoji: "👩‍✈️" },
  ];

  const questions = useMemo(() => (level === "math" ? buildMathQuiz() : buildGrammarQuiz()), [quizSeed, level]);
  const total = questions.length;
  const answeredCount = Object.keys(answers).length;
  const score = questions.reduce((sum, q, i) => sum + (answers[i] === q.answer ? 1 : 0), 0);
  const result = scoreMessage(score, total);
  const question = questions[current];

  const spellingWords = useMemo(() => shuffle([...SPELLING_LISTS.testWords, ...SPELLING_LISTS.examWords]), [quizSeed]);
  const currentSpellingWord = spellingWords[spellingIndex];
  const currentClue = SPELLING_CLUES[currentSpellingWord] || { emoji: "✏️", hint: "Spell the word.", scene: "📚" };

  const makeWallet = (itemPrice) => {
    const exactWallets = {
      3: [1, 1, 1, 5],
      4: [1, 1, 1, 1, 5],
      5: [5, 1, 1, 1],
      6: [5, 1, 1, 1, 10],
      7: [5, 1, 1, 1, 1],
      8: [5, 1, 1, 1, 10],
      9: [5, 1, 1, 1, 1, 10],
      10: [10, 5, 1, 1, 1],
    };
    return shuffle(exactWallets[itemPrice] || [10, 5, 1, 1, 1]);
  };

  useEffect(() => {
    if (!submitted || level === "shop" || level === "spelling") return;
    const pct = score / total;
    if (pct >= 0.6) confetti({ particleCount: 160, spread: 80, origin: { y: 0.6 } });
  }, [submitted, score, total, level]);

  useEffect(() => {
    if (level !== "shop") return;
    const nextItem = shuffle(SHOP_ITEMS)[0];
    setSelectedItem(nextItem);
    setWallet(makeWallet(nextItem.price));
    setBasket([]);
    setShopMessage("Drag TT coins or notes into the basket to pay.");
  }, [level, shopRound]);

  const switchLevel = (nextLevel) => {
    setLevel(nextLevel);
    setCurrent(0);
    setSubmitted(false);
    setAnswers({});
    previousAnswerRef.current = {};
  };

  const selectAnswer = (questionIndex, optionIndex) => {
    setAnswers((prev) => {
      const next = { ...prev, [questionIndex]: optionIndex };
      const hadPrevious = previousAnswerRef.current[questionIndex] !== undefined;
      if (!hadPrevious) {
        const isCorrect = optionIndex === questions[questionIndex].answer;
        if (isCorrect) {
          setCoins((c) => c + 10);
          setStreak((s) => {
            const newStreak = s + 1;
            setBestStreak((b) => Math.max(b, newStreak));
            return newStreak;
          });
        } else {
          setStreak(0);
        }
        if (soundOn) playTone(isCorrect ? "correct" : "wrong");
      }
      previousAnswerRef.current = next;
      return next;
    });
  };

  const restartWithNewQuestions = () => {
    setAnswers({});
    setCurrent(0);
    setSubmitted(false);
    setStreak(0);
    setBestStreak(0);
    previousAnswerRef.current = {};
    setQuizSeed((s) => s + 1);
  };

  const handleDragStart = (value, fromBasket, index) => (event) => {
    event.dataTransfer.setData("text/plain", JSON.stringify({ value, fromBasket, index }));
  };

  const handleDropToBasket = (event) => {
    event.preventDefault();
    const data = JSON.parse(event.dataTransfer.getData("text/plain") || "null");
    if (!data || data.fromBasket) return;
    const nextWallet = [...wallet];
    nextWallet.splice(data.index, 1);
    setWallet(nextWallet);
    setBasket((prev) => [...prev, data.value]);
  };

  const handleDropToWallet = (event) => {
    event.preventDefault();
    const data = JSON.parse(event.dataTransfer.getData("text/plain") || "null");
    if (!data || !data.fromBasket) return;
    const nextBasket = [...basket];
    nextBasket.splice(data.index, 1);
    setBasket(nextBasket);
    setWallet((prev) => [...prev, data.value]);
  };

  const basketTotal = basket.reduce((sum, value) => sum + value, 0);

  const checkPurchase = () => {
    if (basketTotal === selectedItem.price) {
      setCoins((c) => c + 15);
      setShopStars((s) => Math.min(3, s + 1));
      setShopMessage(`Great job! You paid TT$${selectedItem.price} exactly.`);
      if (soundOn) playTone("correct");
      confetti({ particleCount: 120, spread: 70, origin: { y: 0.6 } });
    } else if (basketTotal > selectedItem.price) {
      setShopMessage(`Too much money. The item costs TT$${selectedItem.price}, but you gave TT$${basketTotal}.`);
      if (soundOn) playTone("wrong");
    } else {
      setShopMessage(`Not enough yet. The item costs TT$${selectedItem.price}, and you gave TT$${basketTotal}.`);
      if (soundOn) playTone("wrong");
    }
  };

  const resetShopMoney = () => {
    setBasket([]);
    setWallet(makeWallet(selectedItem.price));
    setShopMessage("Drag TT coins or notes into the basket to pay.");
  };

  const resetSpelling = () => {
    setSpellingMode("picture");
    setSpellingInput("");
    setSpellingIndex(0);
    setSpellingScore(0);
    setSpellingChecked(false);
    setSpellingResult(null);
    setQuizSeed((s) => s + 1);
  };

  const checkSpelling = () => {
    if (!currentSpellingWord) return;
    const isCorrect = spellingInput.trim().toLowerCase() === currentSpellingWord.toLowerCase();
    setSpellingChecked(true);
    setSpellingResult(isCorrect);
    if (isCorrect) {
      setSpellingScore((s) => s + 1);
      setCoins((c) => c + 10);
      if (soundOn) playTone("correct");
    } else if (soundOn) {
      playTone("wrong");
    }
  };

  const nextSpellingWord = () => {
    if (spellingIndex < spellingWords.length - 1) {
      setSpellingIndex((i) => i + 1);
      setSpellingInput("");
      setSpellingChecked(false);
      setSpellingResult(null);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-100 via-violet-50 to-amber-100 p-4 md:p-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="text-center space-y-4">
          <div className="flex justify-center gap-6 flex-wrap">
            {characters.map((c) => (
              <button
                key={c.name}
                onClick={() => setCharacter(c)}
                className={`text-3xl p-3 rounded-2xl transition ${character.name === c.name ? "bg-yellow-200" : "bg-white"}`}
              >
                {c.emoji}
              </button>
            ))}
          </div>

          <div className="text-lg font-semibold">Player: {character.emoji} {character.name}</div>

          <div className="flex justify-center gap-4 mb-2 flex-wrap">
            <button onClick={() => switchLevel("grammar")} className="px-4 py-2 rounded-xl bg-blue-200">Grammar</button>
            <button onClick={() => switchLevel("math")} className="px-4 py-2 rounded-xl bg-green-200">Math</button>
            <button onClick={() => switchLevel("shop")} className="px-4 py-2 rounded-xl bg-amber-200">Shop</button>
            <button onClick={() => switchLevel("spelling")} className="px-4 py-2 rounded-xl bg-pink-200">Spelling</button>
          </div>

          <h1 className="text-4xl font-bold">Learning Adventure Game 🎮</h1>

          <div className="flex justify-center gap-6 text-lg font-semibold flex-wrap">
            <div>🪙 Coins: {coins}</div>
            <div>🔥 Streak: {streak}</div>
            <div>⭐ Shop Stars: {shopStars}</div>
          </div>
        </div>

        {level === "spelling" && (
          <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
            <Card className="rounded-3xl border-0 bg-white/85 shadow-xl backdrop-blur">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <Badge className="bg-pink-100 text-pink-800">Spelling Studio</Badge>
                  <div className="text-4xl">📚</div>
                </div>
                <CardTitle className="text-2xl">Spell the word from the picture clue</CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="flex flex-wrap gap-3">
                  <Button variant={spellingMode === "picture" ? "default" : "outline"} onClick={() => setSpellingMode("picture")}>Picture Spelling</Button>
                  <Button variant={spellingMode === "practice" ? "default" : "outline"} onClick={() => setSpellingMode("practice")}>Word Lists</Button>
                  <Button variant="secondary" onClick={resetSpelling}>Shuffle Words</Button>
                </div>

                {spellingMode === "practice" ? (
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="rounded-3xl bg-pink-50 p-5">
                      <div className="mb-3 text-lg font-bold text-slate-800">Spelling Words for Test</div>
                      <div className="space-y-2 text-lg text-slate-700">
                        {SPELLING_LISTS.testWords.map((word, index) => (
                          <div key={word} className="rounded-2xl bg-white px-4 py-2 shadow-sm">{index + 1}. {word}</div>
                        ))}
                      </div>
                    </div>
                    <div className="rounded-3xl bg-violet-50 p-5">
                      <div className="mb-3 text-lg font-bold text-slate-800">Words in the Spelling Exam Paper</div>
                      <div className="space-y-2 text-lg text-slate-700">
                        {SPELLING_LISTS.examWords.map((word, index) => (
                          <div key={word} className="rounded-2xl bg-white px-4 py-2 shadow-sm">{index + 1}. {word}</div>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="rounded-3xl bg-gradient-to-r from-pink-100 to-violet-100 p-5 text-center">
                      <div className="text-sm font-semibold uppercase tracking-wide text-slate-500">Picture Spelling Challenge</div>
                      <div className="mt-2 text-2xl font-bold text-slate-800">Word {spellingIndex + 1} of {spellingWords.length}</div>
                      <div className="mt-2 text-base text-slate-600">Look at the picture clue and type the spelling.</div>
                    </div>
                    <div className="rounded-3xl bg-slate-50 p-6 text-center shadow-sm">
                      <div className="text-sm font-semibold uppercase tracking-wide text-slate-500">Picture Clue</div>
                      <div className="mt-4 text-7xl">{currentClue.emoji}</div>
                      <div className="mt-4 text-4xl">{currentClue.scene}</div>
                      <div className="mt-4 text-base font-medium text-slate-600">{currentClue.hint}</div>
                    </div>
                    <input
                      value={spellingInput}
                      onChange={(e) => setSpellingInput(e.target.value)}
                      placeholder="Type the word here"
                      className="w-full rounded-2xl border-2 border-slate-200 px-4 py-4 text-xl outline-none focus:border-pink-300"
                    />
                    {spellingChecked && (
                      <div className={`rounded-2xl p-4 text-base font-medium ${spellingResult ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>
                        {spellingResult ? `Great job! ${currentSpellingWord} is correct.` : `Not quite. The correct spelling is ${currentSpellingWord}.`}
                      </div>
                    )}
                    <div className="flex flex-wrap gap-3">
                      <Button onClick={checkSpelling} disabled={!spellingInput.trim() || spellingChecked}>Check Spelling</Button>
                      <Button variant="outline" onClick={nextSpellingWord} disabled={!spellingChecked || spellingIndex >= spellingWords.length - 1}>Next Word</Button>
                      <Button variant="secondary" onClick={() => { setSpellingInput(""); setSpellingChecked(false); setSpellingResult(null); }}>Try Again</Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="rounded-3xl bg-white/85 shadow-xl">
              <CardHeader>
                <CardTitle>Spelling Progress</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="rounded-3xl bg-emerald-50 p-4 text-center">
                  <div className="text-sm font-semibold uppercase tracking-wide text-slate-500">Spelling Score</div>
                  <div className="mt-2 text-4xl font-black text-slate-800">{spellingScore}</div>
                </div>
                <div className="rounded-3xl bg-yellow-50 p-4 text-center">
                  <div className="text-sm font-semibold uppercase tracking-wide text-slate-500">Words Practised</div>
                  <div className="mt-2 text-3xl font-bold text-slate-800">{spellingIndex + (spellingChecked ? 1 : 0)} / {spellingWords.length}</div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {level !== "shop" && level !== "spelling" && (
          <div className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
              <Card className="rounded-3xl border-0 bg-white/80 shadow-xl backdrop-blur">
                <CardHeader>
                  <div className="flex justify-between items-center">
                    <Badge className="capitalize">{question.type}</Badge>
                    <div className="text-4xl">{question.emoji}</div>
                  </div>
                  <CardTitle>Question {current + 1} / {total}</CardTitle>
                  <Progress value={(answeredCount / total) * 100} />
                </CardHeader>
                <CardContent className="space-y-5">
                  <div className="text-xl font-semibold bg-slate-50 p-4 rounded-2xl">{question.prompt}</div>
                  <div className="grid gap-3">
                    {question.options.map((option, idx) => {
                      const isSelected = answers[current] === idx;
                      return (
                        <button
                          key={idx}
                          onClick={() => selectAnswer(current, idx)}
                          className={`p-4 rounded-2xl border-2 text-left transition hover:scale-[1.02] ${isSelected ? "bg-violet-100 border-violet-400" : "bg-white"}`}
                        >
                          <span className="font-bold mr-3">{LETTERS[idx]}</span>
                          {option}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex gap-3 flex-wrap">
                    <Button onClick={() => setCurrent((c) => Math.max(0, c - 1))} disabled={current === 0}>Back</Button>
                    <Button onClick={() => setCurrent((c) => Math.min(total - 1, c + 1))}>Next</Button>
                    {!submitted && <Button onClick={() => setSubmitted(true)} disabled={answeredCount < total}>Finish Game</Button>}
                    <Button onClick={restartWithNewQuestions} variant="secondary"><RotateCcw className="mr-2 h-4 w-4" /> New Game</Button>
                  </div>
                </CardContent>
              </Card>

              <Card className="rounded-3xl bg-white/80 shadow-xl">
                <CardHeader>
                  <CardTitle>Adventure Map</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-5 gap-3">
                    {questions.map((q, idx) => {
                      const answered = answers[idx] !== undefined;
                      const active = idx === current;
                      return (
                        <button
                          key={q.id}
                          onClick={() => setCurrent(idx)}
                          className={`h-12 rounded-xl font-bold ${active ? "bg-black text-white" : answered ? "bg-green-200" : "bg-gray-200"}`}
                        >
                          {idx + 1}
                        </button>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            </div>

            {submitted && (
              <Card className="rounded-3xl shadow-xl">
                <CardHeader>
                  <CardTitle className="text-3xl">Game Results 🏆</CardTitle>
                  <p>{result.text}</p>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="text-xl font-semibold">Stars Earned</div>
                  <div className="text-5xl">{Array.from({ length: 3 }).map((_, i) => <span key={i}>{i < result.stars ? "⭐" : "☆"}</span>)}</div>
                  <div className="text-lg">Coins Collected: 🪙 {coins}</div>
                  <div className="text-lg">Correct Answers: {score} / {total}</div>
                  <div className="text-lg">Best Streak: 🔥 {bestStreak}</div>
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {level === "shop" && (
          <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
            <Card className="rounded-3xl border-0 bg-white/85 shadow-xl backdrop-blur">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <Badge className="bg-amber-100 text-amber-800">Trinidad Money Market</Badge>
                  <div className="text-4xl">🛍️</div>
                </div>
                <CardTitle className="text-2xl">Buy the item with TT coins and notes</CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="rounded-3xl bg-gradient-to-r from-amber-100 to-orange-100 p-5 text-center">
                  <div className="text-sm font-semibold uppercase tracking-wide text-slate-500">Shop Item</div>
                  <div className="mt-2 text-5xl">{selectedItem.emoji}</div>
                  <div className="mt-2 text-2xl font-bold text-slate-800">{selectedItem.name}</div>
                  <div className="mt-1 text-lg font-semibold text-emerald-700">Price: TT${selectedItem.price}</div>
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <div onDragOver={(e) => e.preventDefault()} onDrop={handleDropToWallet} className="rounded-3xl border-2 border-dashed border-sky-200 bg-sky-50 p-4">
                    <div className="mb-3 text-lg font-bold text-slate-800">Wallet</div>
                    <div className="flex min-h-[180px] flex-wrap gap-3">
                      {wallet.map((value, idx) => (
                        <div
                          key={`wallet-${value}-${idx}`}
                          draggable
                          onDragStart={handleDragStart(value, false, idx)}
                          className={`cursor-grab rounded-2xl px-4 py-3 text-center font-bold shadow ${value >= 10 ? "bg-violet-200" : value >= 5 ? "bg-emerald-200" : "bg-yellow-200"}`}
                        >
                          <div className="text-2xl">{value >= 10 ? "💵" : "🪙"}</div>
                          <div>TT${value}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div onDragOver={(e) => e.preventDefault()} onDrop={handleDropToBasket} className="rounded-3xl border-2 border-dashed border-amber-300 bg-amber-50 p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <div className="text-lg font-bold text-slate-800">Basket</div>
                      <div className="rounded-full bg-white px-3 py-1 text-sm font-semibold text-slate-700">TT${basketTotal}</div>
                    </div>
                    <div className="flex min-h-[180px] flex-wrap gap-3">
                      {basket.length === 0 && <div className="rounded-2xl bg-white/80 px-4 py-3 text-sm text-slate-500">Drop money here</div>}
                      {basket.map((value, idx) => (
                        <div
                          key={`basket-${value}-${idx}`}
                          draggable
                          onDragStart={handleDragStart(value, true, idx)}
                          className={`cursor-grab rounded-2xl px-4 py-3 text-center font-bold shadow ${value >= 10 ? "bg-violet-200" : value >= 5 ? "bg-emerald-200" : "bg-yellow-200"}`}
                        >
                          <div className="text-2xl">{value >= 10 ? "💵" : "🪙"}</div>
                          <div>TT${value}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4 text-base font-medium text-slate-700">{shopMessage}</div>
                <div className="flex flex-wrap gap-3">
                  <Button onClick={checkPurchase}>Check My Payment</Button>
                  <Button variant="secondary" onClick={resetShopMoney}>Reset Money</Button>
                  <Button variant="outline" onClick={() => setShopRound((r) => r + 1)}>Next Item</Button>
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-3xl bg-white/85 shadow-xl">
              <CardHeader>
                <CardTitle>Market Rewards</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="rounded-3xl bg-emerald-50 p-4 text-center">
                  <div className="text-sm font-semibold uppercase tracking-wide text-slate-500">Stars</div>
                  <div className="mt-2 text-5xl">{Array.from({ length: 3 }).map((_, i) => <span key={i}>{i < shopStars ? "⭐" : "☆"}</span>)}</div>
                </div>
                <div className="rounded-3xl bg-yellow-50 p-4 text-center">
                  <div className="text-sm font-semibold uppercase tracking-wide text-slate-500">Coins Collected</div>
                  <div className="mt-2 text-3xl font-bold">🪙 {coins}</div>
                </div>
                <div className="rounded-3xl bg-sky-50 p-4 text-sm text-slate-700">
                  <div className="mb-2 font-bold">How to play</div>
                  <div>1. Look at the price.</div>
                  <div>2. Drag TT$1, TT$5, or TT$10 into the basket.</div>
                  <div>3. Try to pay the exact amount.</div>
                  <div>4. Drag money back to the wallet if you want to change it.</div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
