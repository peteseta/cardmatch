"use client";

import { useState } from "react";
import { useRouter, useParams } from "next/navigation";
import "./question.css";
import "../fonts.css"
import questions from "@data/questions.json";
import { CircleDashed, CircleCheck } from "lucide-react";


export default function Page() {

    const allQuestions = questions.questions;
    const [questionIndex, setQuestionIndex] = useState(0);
    const [selectedOption, setSelectedOption] = useState<Number | null>(null);

    const setAnswer = () => {

    }

    console.log(allQuestions);

    return (
    <div className="mainpage-survey">
        <style>
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:ital,wght@0,300;0,400;0,500;1,300;1,400;1,500&family=Funnel+Display:wght@300..800&family=Funnel+Sans:ital,wght@0,300..800;1,300..800&family=Outfit:wght@100..900&display=swap');
        </style>
        <div className="mainpage-bubble-survey">
            <h1 className="mainpage-title-survey funnel-display-400">card<span className="mainpage-title-match-survey funnel-display-700">match</span>.ca</h1>
            <h3 className="mainpage-tagline-survey dm-mono-medium">Find the credit card that's right for you.</h3>
        </div>
        
        {allQuestions.map((question, idx) => (
            <div
            key={`${idx}-${question.question}`}
            className={`mainpage-survey-bubble
                ${allQuestions.indexOf(question) == questionIndex ? "current-question" : ""}`}>

                <h1 className="survey-question-title dm-mono-heavy">{question.question}</h1>
                {question.labels.map((label, i) => (
                    <div key={`${i}-${label}`} className={`survey-question-option-div ${question.labels.indexOf(label) == selectedOption ? "selected-option" : ""} `}
                    onClick={() => {setSelectedOption(question.labels.indexOf(label))}}>
                        {question.labels.indexOf(label) == selectedOption ? <CircleCheck/> : <CircleDashed/>}
                        <span className="survey-question-option dm-mono-heavy">{question.options[question.labels.indexOf(label)]}
                            <span className="survey-question-label dm-mono-medium"> {label}</span></span>
                    </div>
                ))}

            </div>
        ))}
        


    </div>
    )
}