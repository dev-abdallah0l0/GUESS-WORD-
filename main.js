//setting game name 
let gameName = "Guess The Word ";
document.title=gameName;
document.querySelector("h1").innerHTML=gameName;
document.querySelector("footer").innerHTML=  `The ${gameName} created By Abdallah Elsayed`;

// setting of container 
let NumberOfTrys = 6;
let NumberOfLetters = 6;
let CurrentTry = 1;

function  GenerateInput(){
    const InputContainer = document.querySelector(".inputs");
    for ( let i = 1; i <= NumberOfTrys ; i++){
        const TryDiv=document.createElement("div")
        TryDiv.classList.add(`try-${i}`)
        TryDiv.innerHTML=`<span>Try ${i}</span>`
        InputContainer.appendChild(TryDiv)

    }
}
 window.onload= function (){
     GenerateInput ()
    }