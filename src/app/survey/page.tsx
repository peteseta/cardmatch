"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import "./question.css";
import "../fonts.css"
import { CircleDashed, CircleCheck, ArrowLeft } from "lucide-react";
import type { QuestionnaireAnswers } from "@/lib/types";

// ============================================================================
// QUESTIONNAIRE CONFIGURATION
// ============================================================================
// Define questions as a TypeScript const for type safety and extensibility.
// Each question maps to a field in QuestionnaireAnswers.

/** Valid answer value types based on QuestionnaireAnswers */
type GoalValue = QuestionnaireAnswers['goal'];
type FeeToleranceValue = QuestionnaireAnswers['feeTolerance'];
type RewardTypeValue = QuestionnaireAnswers['rewardType'];
type GroceryStoreValue = QuestionnaireAnswers['groceryStore'];
type PerkValue = QuestionnaireAnswers['mustHavePerks'][number];
type LoyaltyValue = QuestionnaireAnswers['loyaltyPrograms'][number];

/** Question option with value, display label, and description */
interface QuestionOption<T extends string> {
  value: T;
  label: string;
  description: string;
}

/** Base question structure */
interface BaseQuestion {
  id: string;
  question: string;
}

/** Single-select question */
interface SingleSelectQuestion<T extends string> extends BaseQuestion {
  type: 'single';
  answerKey: keyof QuestionnaireAnswers;
  options: QuestionOption<T>[];
}

/** Multi-select question */
interface MultiSelectQuestion<T extends string> extends BaseQuestion {
  type: 'multi';
  answerKey: keyof QuestionnaireAnswers;
  options: QuestionOption<T>[];
}

/** Union type for all question types */
type Question = 
  | SingleSelectQuestion<GoalValue>
  | SingleSelectQuestion<FeeToleranceValue>
  | SingleSelectQuestion<RewardTypeValue>
  | SingleSelectQuestion<GroceryStoreValue>
  | MultiSelectQuestion<PerkValue>
  | MultiSelectQuestion<LoyaltyValue>;

/**
 * Survey questions matching the design document questionnaire spec.
 * 
 * Order matches the user flow:
 * 1. Goal - Branch users by primary need
 * 2. Fee Tolerance - Filter cards by annual fee
 * 3. Reward Type - Cashback vs points preference
 * 4. Grocery Store - Network acceptance (Amex warning)
 * 5. Must-Have Perks - Multi-select for preference scoring
 * 6. Loyalty Programs - Multi-select for loyalty bonus
 */
const SURVEY_QUESTIONS: Question[] = [
  {
    id: 'goal',
    type: 'single',
    answerKey: 'goal',
    question: "What's your main goal for a new card?",
    options: [
      { value: 'rewards', label: 'Earn Rewards', description: 'Get cash back or travel points' },
      { value: 'interest', label: 'Save on Interest', description: 'I carry a balance and want lower rates' },
      { value: 'build', label: 'Build Credit', description: 'I have little or no credit history' },
      { value: 'newcomer', label: 'New to Canada', description: 'I have arrived within the last 5 years' },
    ],
  },
  {
    id: 'feeTolerance',
    type: 'single',
    answerKey: 'feeTolerance',
    question: 'How do you feel about annual fees?',
    options: [
      { value: 'none', label: 'No fee', description: 'I strictly want a free card' },
      { value: 'worthIt', label: 'Worth it if valuable', description: "I'll pay if rewards exceed the cost" },
      { value: 'premium', label: 'Premium perks', description: 'I want VIP lounges and travel benefits' },
    ],
  },
  {
    id: 'rewardType',
    type: 'single',
    answerKey: 'rewardType',
    question: 'How would you prefer to be rewarded?',
    options: [
      { value: 'cashback', label: 'Cash Back', description: 'Simple statement credits or deposits' },
      { value: 'travel', label: 'Travel Points', description: 'Flights, hotels, vacation packages' },
      { value: 'flexible', label: 'Flexible', description: 'Use for travel OR cash/merchandise' },
    ],
  },
  {
    id: 'groceryStore',
    type: 'single',
    answerKey: 'groceryStore',
    question: 'Where do you do most of your grocery shopping?',
    options: [
      { value: 'discount', label: 'Discount/Warehouse', description: 'Costco, Walmart, No Frills' },
      { value: 'standard', label: 'Standard Grocers', description: 'Loblaws, Metro, Sobeys, Safeway' },
      { value: 'mixed', label: 'Mixed / Other', description: 'Other or a mix of stores' },
    ],
  },
  {
    id: 'mustHavePerks',
    type: 'multi',
    answerKey: 'mustHavePerks',
    question: 'Besides rewards, which features are must-haves?',
    options: [
      { value: 'loungeAccess', label: 'Airport Lounge Access', description: '' },
      { value: 'noForeignFees', label: 'No Foreign Transaction Fees', description: '' },
      { value: 'mobileInsurance', label: 'Mobile Device Insurance', description: '' },
      { value: 'travelInsurance', label: 'Travel Medical Insurance', description: '' },
      { value: 'roadside', label: 'Roadside Assistance', description: '' },
    ],
  },
  {
    id: 'loyaltyPrograms',
    type: 'multi',
    answerKey: 'loyaltyPrograms',
    question: 'Do you already collect any of these loyalty points?',
    options: [
      { value: 'aeroplan', label: 'Aeroplan', description: '' },
      { value: 'pcOptimum', label: 'PC Optimum', description: '' },
      { value: 'scenePlus', label: 'Scene+', description: '' },
      { value: 'airMiles', label: 'Air Miles', description: '' },
    ],
  },
] as const;

/** Default questionnaire answers */
const DEFAULT_ANSWERS: QuestionnaireAnswers = {
  goal: 'NOSELECTION',
  feeTolerance: 'NOSELECTION',
  rewardType: 'NOSELECTION',
  groceryStore: 'NOSELECTION',
  mustHavePerks: [],
  loyaltyPrograms: [],
};

// ============================================================================
// SURVEY PAGE COMPONENT
// ============================================================================

export default function Page() {
  const router = useRouter();
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<QuestionnaireAnswers>(DEFAULT_ANSWERS);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [multiSelected, setMultiSelected] = useState<Set<string>>(new Set());

  const currentQuestion = SURVEY_QUESTIONS[questionIndex];
  const isMultiSelect = currentQuestion.type === 'multi';
  const isLastQuestion = questionIndex === SURVEY_QUESTIONS.length - 1;


  // Sync selectedOption/multiSelected with current answers when navigating
  useEffect(() => {
    const key = currentQuestion.answerKey;
    const currentValue = answers[key];
    
    if (isMultiSelect) {
      const values = currentValue as string[];
      setMultiSelected(new Set(values));
      setSelectedOption(null);
    } else {
      const options = (currentQuestion as SingleSelectQuestion<string>).options;
      if (currentValue != 'NOSELECTION') {
        const index = options.findIndex(opt => opt.value === currentValue);
        setSelectedOption(index != null ? index : null);
      } else {
        setSelectedOption(null)
      }
      //const index = options.findIndex(opt => opt.value === currentValue);
      //console.log(index)
      //setSelectedOption(index != null ? index : null);
      //setSelectedOption(null)
      //console.log(selectedOption)
      setMultiSelected(new Set());
    }
  }, [questionIndex, currentQuestion, answers, isMultiSelect]);

  /** Handle single-select option click */
  const handleSingleSelect = (optionIndex: number, value: string) => {
    setSelectedOption(optionIndex);
    const key = currentQuestion.answerKey;
    setAnswers(prev => ({
      ...prev,
      [key]: value,
    }));
    // // Auto-advance after a short delay
    // setTimeout(() => {
    //   if (isLastQuestion) {
    //     // Save and navigate to results
    //     const finalAnswers = { ...answers, [key]: value };
    //     sessionStorage.setItem('surveyAnswers', JSON.stringify(finalAnswers));
    //     router.push('/results');
    //   } else {
    //     //setSelectedOption(null);
    //     setQuestionIndex(prev => prev + 1);
    //   }
    // }, 400);
  };

  /** Handle multi-select option toggle */
  const handleMultiToggle = (value: string) => {
    setMultiSelected(prev => {
      const newSet = new Set(prev);
      if (newSet.has(value)) {
        newSet.delete(value);
      } else {
        newSet.add(value);
      }
      return newSet;
    });
  };

  /** Handle clicking "Continue" on multi-select questions */
  const handleMultiContinue = () => {
    if (multiSelected.size === 0) {
        return
    }

    const key = currentQuestion.answerKey as 'mustHavePerks' | 'loyaltyPrograms';
    const newAnswers = {
      ...answers,
      [key]: Array.from(multiSelected),
    };
    setAnswers(newAnswers);

    if (isLastQuestion) {
      sessionStorage.setItem('surveyAnswers', JSON.stringify(newAnswers));
      router.push('/results');
    } else {
      setQuestionIndex(prev => prev + 1);
    }
  };

  const handleNormalContinue = () => {
    if (selectedOption == null) {
        return
    }
    setQuestionIndex(prev => prev + 1);
  }

  return (
    <div className="mainpage-survey">
      <style>
        {`@import url('https://fonts.googleapis.com/css2?family=DM+Mono:ital,wght@0,300;0,400;0,500;1,300;1,400;1,500&family=Funnel+Display:wght@300..800&family=Funnel+Sans:ital,wght@0,300..800;1,300..800&family=Outfit:wght@100..900&display=swap');`}
      </style>

      {/* Header bubble */}
      <div className="mainpage-bubble-survey">
        <h1 className="mainpage-title-survey funnel-display-400">
          card<span className="mainpage-title-match-survey funnel-display-700">match</span>.ca
        </h1>
        <h3 className="mainpage-tagline-survey dm-mono-medium">
          Find the credit card that&apos;s right for you.
        </h3>
      </div>

      {/* Questions - show/hide based on current index */}
      {SURVEY_QUESTIONS.map((question, idx) => (
        <div
          key={`${idx}-${question.question}`}
          className={`mainpage-survey-bubble ${idx === questionIndex ? "current-question" : ""}`}
        >
          <h1 className="survey-question-title funnel-display-800">{question.question}</h1>
          <h3 className="survey-question-subtitle funnel-display-400">{question.type === 'single' ? "Select one option." : "Select multiple options."}</h3>

          {question.options.map((option, i) => {
            const isSelected = isMultiSelect && idx === questionIndex
              ? multiSelected.has(option.value)
              : selectedOption === i && idx === questionIndex;

            return (
              <div
                key={`${i}-${option.value}`}
                className={`survey-question-option-div ${isSelected ? "selected-option" : ""}`}
                onClick={() => {
                  if (idx !== questionIndex) return;
                  if (question.type === 'multi') {
                    handleMultiToggle(option.value);
                  } else {
                    handleSingleSelect(i, option.value);
                  }
                }}
              >
                {isSelected ? <CircleCheck size={40}/> : <CircleDashed size={40}/>}
                <span className="survey-question-option dm-mono-heavy">
                  {option.label}
                  {option.description && (
                    <span className="survey-question-label dm-mono-medium"> {option.description}</span>
                  )}
                </span>
              </div>
            );
          })}


          {/* Continue button for multi-select questions */}
          
            <div className="survey-button-container">
            <button onClick={() => {
                if (questionIndex > 0) {
                    setQuestionIndex(questionIndex-1)
                }
            }}
            className={`survey-button-previous dm-mono-medium ${questionIndex === 0 ? "hidden-previous" : ""}`}><ArrowLeft  size={32}/>Previous question</button>
            
            
            {idx === questionIndex && (
                <div className="survey-continue-container ">
                <button
                    className={`survey-continue-button dm-mono-heavy ${multiSelected.size === 0 && selectedOption === null ? "survey-continue-disabled" : ""}`}
                    onClick={question.type === 'single' ? handleNormalContinue : handleMultiContinue}
                >
                    {isLastQuestion ? 'See Results' : 'Continue'}
                </button>
                </div>
            )}
            
            </div>
          </div>
      ))}
        
    </div>
  );
}
