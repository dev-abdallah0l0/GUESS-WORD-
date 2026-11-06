const gameName = "Guess The Word";
document.title = gameName;
document.querySelector("h1").textContent = gameName;
document.querySelector("footer").textContent = `The ${gameName} created by Abdallah Elsayed`;

const numberOfTries = 6;
const numberOfLetters = 6;
let currentTry = 1;
let gameOver = false;

const words = ["Create", "Update", "Delete", "Master", "Branch", "Mainly", "Elzero", "School"];
const wordToGuess = words[Math.floor(Math.random() * words.length)].toLowerCase();
const inputContainer = document.querySelector(".inputs");
const guessButton = document.querySelector(".check");
const messageElement = document.querySelector(".message");
let numberofhints = 2;

// management of hints

document.querySelector(".hints span ").innerHTML= numberofhints;
const GetHintButton = document.querySelector(".hints");
GetHintButton.addEventListener( "click", managementofhints )


function generateInputs() {
    for (let tryNumber = 1; tryNumber <= numberOfTries; tryNumber++) {
        const tryDiv = document.createElement("div");
        tryDiv.classList.add(`try-${tryNumber}`);
        if (tryNumber !== 1) tryDiv.classList.add("disabled-input");

        const label = document.createElement("span");
        label.textContent = `Try ${tryNumber}`;
        tryDiv.appendChild(label);

        for (let letterNumber = 1; letterNumber <= numberOfLetters; letterNumber++) {
            const input = document.createElement("input");
            input.type = "text";
            input.id = `guess${tryNumber}-letter${letterNumber}`;
            input.maxLength = 1;
            input.autocomplete = "off";
            input.setAttribute("aria-label", `Try ${tryNumber}, letter ${letterNumber}`);
            input.disabled = tryNumber !== 1;
            tryDiv.appendChild(input);
        }

        inputContainer.appendChild(tryDiv);
    }

    inputContainer.addEventListener("input", (event) => {
        const input = event.target;
        if (!input.matches("input")) return;

        // Use the event's input target; a bare `event` is not defined in every browser.
        input.value = input.value.replace(/[^a-z]/gi, "").toUpperCase();
        if (input.value && input.nextElementSibling?.matches("input:not(:disabled)")) {
            input.nextElementSibling.focus();
        }
    });

    inputContainer.addEventListener("keydown", (event) => {
        const input = event.target;
        if (!input.matches("input")) return;

        const rowInputs = Array.from(input.parentElement.querySelectorAll("input:not(:disabled)"));
        const index = rowInputs.indexOf(input);

        // Navigate within this try only; the old right-arrow check compared a number to its own length.
        if (event.key === "ArrowRight" && index < rowInputs.length - 1) {
            event.preventDefault();
            rowInputs[index + 1].focus();
        } else if (event.key === "ArrowLeft" && index > 0) {
            event.preventDefault();
            rowInputs[index - 1].focus();
        } else if (event.key === "Backspace" && !input.value && index > 0) {
            rowInputs[index - 1].focus();
        } else if (event.key === "Enter") {
            checkGuess();
        }
    });

    document.querySelector("#guess1-letter1").focus();
}

function checkGuess() {
    if (gameOver) return;

    const row = document.querySelector(`.try-${currentTry}`);
    const inputs = Array.from(row.querySelectorAll("input"));
    const guess = inputs.map((input) => input.value.toLowerCase()).join("");

    if (guess.length !== numberOfLetters) {
        messageElement.textContent = "Please enter all six letters before checking.";
        return;
    }

    messageElement.textContent = "";
    const remainingLetters = {};

    // Mark exact matches first so repeated letters are not incorrectly marked as present.
    inputs.forEach((input, index) => {
        input.disabled = true;
        if (guess[index] === wordToGuess[index]) {
            input.classList.add("success");
        } else {
            const letter = wordToGuess[index];
            remainingLetters[letter] = (remainingLetters[letter] || 0) + 1;
        }
    });

    inputs.forEach((input, index) => {
        if (input.classList.contains("success")) return;

        const letter = guess[index];
        if (remainingLetters[letter] > 0) {
            input.classList.add("truebutnotsuccess");
            remainingLetters[letter]--;
        } else {
            input.classList.add("false");
        }
    });

    if (guess === wordToGuess) {
        messageElement.textContent = "Correct! Congratulations, you guessed the word!";
        finishGame();
        return;
    }

    if (currentTry === numberOfTries) {
        messageElement.textContent = `Game over! The word was ${wordToGuess.toUpperCase()}.`;
        finishGame();
        return;
    }

    currentTry++;
    const nextRow = document.querySelector(`.try-${currentTry}`);
    nextRow.classList.remove("disabled-input");
    const nextInputs = nextRow.querySelectorAll("input");
    nextInputs.forEach((input) => {
        input.disabled = false;
    });
    nextInputs[0].focus();
}

// function of management hints 

function managementofhints (){

      if (numberofhints <= 0 || gameOver) return;

  if (numberofhints > 0){
numberofhints--;
document.querySelector(".hints span").innerHTML= numberofhints;
  }   
  else if (numberofhints === 0 ){
    GetHintButton.disabled= true ;
  }
  const inputenable = document.querySelectorAll("input:not([disabled])");
  const empetyenabled = Array.from(inputenable).filter( input => input.value === "")
  
if (empetyenabled.length === 0) return;

  if (empetyenabled.length >0){
    const randomindex =Math.floor(Math.random() * empetyenabled.length);
    const randominput = empetyenabled[randomindex];
    const indextofill = Array.from(inputenable).indexOf(randominput);
if (indextofill !== -1 ){
    randominput.value = wordToGuess[indextofill].toUpperCase();
}
  }
  
}


function finishGame() {
    gameOver = true;
    guessButton.disabled = true;
}

guessButton.addEventListener("click", checkGuess);
window.addEventListener("DOMContentLoaded", generateInputs);
